import {Resolver} from 'node:dns/promises';
import {isIP} from 'node:net';
import {request as httpsRequest} from 'node:https';
import {request as httpRequest} from 'node:http';
import {checkServerIdentity} from 'node:tls';

const bodyLimit=512*1024;
export type AuditCheck={id:string;name:string;ok:boolean;detail:string;advice:string};
export type AuditResult={domain:string;https:boolean;status:number|null;responseMs:number|null;sampleBytes:number;truncated:boolean;source:"direct"|"microlink";checks:AuditCheck[];testedAt:string};
export function publicWebsite(value:unknown):URL|null{
 if(typeof value!=='string'||value.trim().length<3||value.length>300)return null;
 try{
  const raw=value.trim(),url=new URL(/^https?:\/\//i.test(raw)?raw:'https://'+raw);
  const host=url.hostname.toLowerCase();
  if(!['https:','http:'].includes(url.protocol)||url.username||url.password||url.port||isIP(host)||host.startsWith('[')||host.endsWith('.')||!/^([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}$/.test(host)||/\.(?:local|localhost|internal|lan|home|test|invalid|example|onion|arpa)$/.test(host))return null;
  url.hash='';return url;
 }catch{return null;}
}
// Use only public IPv4 addresses, block private, loopback, link-local, CGNAT,
// documentation, benchmarking, multicast, reserved and non-unicast ranges.
export function publicIPv4(ip:string){
 if(isIP(ip)!==4)return false;const [a,b,c]=ip.split('.').map(Number);
 if(a===0||a===10||a===127||a>=224||a===169&&b===254||a===172&&b>=16&&b<=31||a===192&&(b===168||b===0||b===88&&c===99)||a===100&&b>=64&&b<=127||a===198&&(b===18||b===19||b===51&&c===100)||a===203&&b===0&&c===113)return false;
 return true;
}
async function resolvePublic(host:string){const resolver=new Resolver({timeout:1800,tries:1});const addresses=await resolver.resolve4(host);if(!addresses.length||addresses.some(a=>!publicIPv4(a)))throw new UnsafeDestination();return addresses[0];}
class UnsafeDestination extends Error {}
type PageResult={url:URL;status:number|null;body:string;bytes:number;truncated:boolean;responseMs:number|null;location?:string;source:'direct'|'microlink';lang?:string};
async function loadPage(url:URL,remaining:number):Promise<PageResult>{
 const address=await resolvePublic(url.hostname);
 return new Promise((resolve,reject)=>{
  const started=Date.now();let finished=false;let timer:ReturnType<typeof setTimeout>;const tls=url.protocol==='https:';
  const done=(value:PageResult)=>{if(!finished){finished=true;clearTimeout(timer);resolve(value);}};
  const fail=()=>{if(!finished){finished=true;clearTimeout(timer);reject(Error('connection'));}};
  // Connect to the IP validated above, while using the original host for TLS and HTTP.
  // This prevents DNS rebinding. Redirect destinations are revalidated independently.
  const req=(tls?httpsRequest:httpRequest)({hostname:address,port:tls?443:80,method:'GET',path:url.pathname+url.search,headers:{Host:url.hostname,'Accept':'text/html,application/xhtml+xml','Accept-Encoding':'identity','User-Agent':'LucberDigital-Audit/1.0'},...(tls?{servername:url.hostname,checkServerIdentity:(_:string,certificate:Parameters<typeof checkServerIdentity>[1])=>checkServerIdentity(url.hostname,certificate)}:{})},res=>{
   const responseMs=Date.now()-started,status=res.statusCode||0;
   const info:PageResult={url,status,responseMs,body:'',bytes:0,truncated:false,source:'direct'};
   if(status>=300&&status<400&&typeof res.headers.location==='string'){done({...info,location:res.headers.location});res.destroy();return;}
   if(status<200||status>=300||!String(res.headers['content-type']||'').toLowerCase().includes('html')||res.headers['content-encoding']&&res.headers['content-encoding']!=='identity'){res.destroy();fail();return;}
   const chunks:Buffer[]=[];let bytes=0;
   const complete=(truncated:boolean)=>done({...info,body:Buffer.concat(chunks).toString('utf8'),bytes,truncated});
   res.on('data',(chunk:Buffer)=>{const left=bodyLimit-bytes;if(chunk.length>left){if(left>0){chunks.push(chunk.subarray(0,left));bytes+=left;}complete(true);res.destroy();return;}chunks.push(chunk);bytes+=chunk.length;});
   res.on('end',()=>complete(false));res.on('error',fail);
  });
  timer=setTimeout(()=>{req.destroy();fail()},Math.max(500,Math.min(6500,remaining)));
  req.on('error',fail);req.end();
 });
}
function attrs(tag:string,name:string){const match=tag.match(new RegExp('(?:^|\\s)'+name+'\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))','i'));return match?match[1]??match[2]??match[3]??'':null;}
function basic(value:string){return value.replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();}
async function directPage(input:URL):Promise<PageResult>{
 const start=Date.now();let url=new URL(input.origin+'/'),page:PageResult|null=null;
 for(let hop=0;hop<4;hop++){
  const remaining=14000-(Date.now()-start);if(remaining<=0)throw Error('timeout');
  page=await loadPage(url,remaining);
  if(!page.location)break;
  const next=publicWebsite(new URL(page.location,url).href);if(!next)throw new UnsafeDestination();url=next;page=null;
 }
 if(!page)throw Error('redirect');return page;
}
async function providerPage(input:URL):Promise<PageResult>{
 // The provider is fixed; only the public origin (never credentials, path,
 // query or request headers) is sent. Its own network handles public fetching.
 const endpoint=new URL('https://api.microlink.io/');
 endpoint.searchParams.set('url',input.origin+'/');
 endpoint.searchParams.set('data',JSON.stringify({html:{selector:'html',attr:'html'}}));
 const response=await fetch(endpoint,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(9500)});
 if(!response.ok||!response.body)throw Error('provider');
 const reader=response.body.getReader(),chunks:Uint8Array[]=[];let bytes=0;
 try{while(true){const {value,done}=await reader.read();if(done)break;bytes+=value.length;if(bytes>2*1024*1024){await reader.cancel();throw Error('provider size');}chunks.push(value);}}
 finally{reader.releaseLock();}
 const parsed=JSON.parse(Buffer.concat(chunks).toString('utf8'));
 const data=parsed?.data,final=publicWebsite(data?.url);
 if(parsed?.status!=='success'||!final||typeof data?.html!=='string'||!data.html.trim())throw Error('provider');
 const full=Buffer.from(data.html),body=full.subarray(0,bodyLimit);
 return {url:final,status:null,responseMs:null,body:body.toString('utf8'),bytes:body.length,truncated:full.length>bodyLimit,source:'microlink',lang:typeof data.lang==='string'?data.lang:''};
}
export async function auditWebsite(input:URL):Promise<AuditResult>{
 let page:PageResult;
 try{page=await directPage(input);}catch(error){if(error instanceof UnsafeDestination)throw error;page=await providerPage(input);}
 const html=page.body.replace(/<!--[\s\S]*?-->/g,'').replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'');
 const head=html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1]||html.slice(0,65000);
 const meta=(name:string)=>[...head.matchAll(/<meta\b[^>]*>/gi)].map(m=>m[0]).find(t=>attrs(t,'name')?.toLowerCase()===name);
 const links=[...head.matchAll(/<link\b[^>]*>/gi)].map(m=>m[0]);
 const title=basic(head.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'');
 const description=attrs(meta('description')||'','content')||'';
 const viewport=attrs(meta('viewport')||'','content')||'';
 const images=[...html.matchAll(/<img\b[^>]*>/gi)].map(m=>m[0]);
 const missingAlt=images.filter(t=>attrs(t,'alt')===null).length;
 const h1=[...html.matchAll(/<h1\b[^>]*>/gi)].length;
 const lang=attrs(html.match(/<html\b[^>]*>/i)?.[0]||'','lang')||page.lang;
 const canon=links.some(t=>attrs(t,'rel')?.split(/\s+/).includes('canonical')&&!!attrs(t,'href'));
 const robots=attrs(meta('robots')||'','content')||'';
 const check=(id:string,name:string,ok:boolean,detail:string,advice:string):AuditCheck=>({id,name,ok,detail,advice});
 const checks=[
  check('https','Conexión HTTPS',page.url.protocol==='https:',page.url.protocol==='https:'?(page.source==='direct'?'Conexión TLS válida al acceder a la página.':'El proveedor informa una URL final HTTPS.'):'La dirección final utiliza HTTP.','Activá un certificado válido y redirigí HTTP a HTTPS.'),
  check('title','Título SEO',title.length>0,title?title.length+' caracteres de título en el HTML.':'No encontramos un título.','Definí un título descriptivo para la página.'),
  check('description','Meta descripción',description.trim().length>0,description?description.length+' caracteres de descripción.':'No encontramos meta descripción.','Agregá una descripción clara para buscadores.'),
  check('viewport','Configuración móvil',/width\s*=\s*device-width/i.test(viewport),viewport?'Etiqueta viewport detectada.':'No encontramos viewport adaptable.','Configurá viewport para el ancho del dispositivo. No sustituye pruebas visuales.'),
  check('h1','Encabezado principal',h1===1,h1+' encabezados H1 en la muestra.','Usá un encabezado principal descriptivo y una jerarquía coherente.'),
  check('alt','Texto alternativo',missingAlt===0,images.length?missingAlt+' de '+images.length+' imágenes sin atributo alt en la muestra.':'No se encontraron imágenes en la muestra.','Agregá alt descriptivo, o alt vacío para imágenes puramente decorativas.'),
  check('lang','Idioma del documento',!!lang,lang?(page.source==='direct'?'El HTML declara idioma.':'Idioma informado por el proveedor.'):'No encontramos un idioma declarado.','Declarar el idioma ayuda a lectores de pantalla.'),
  check('canonical','URL canónica',canon,canon?'Hay una etiqueta canonical.':'No encontramos una URL canónica.','Definí la URL principal para reducir posibles duplicados.'),
  check('robots','Directiva de indexación',!/(?:^|[,\s])noindex(?:$|[,\s])/i.test(robots),/noindex/i.test(robots)?'Se encontró noindex en la meta robots.':'No se detectó noindex en la meta robots.','Revisá si la página debe aparecer en buscadores. No garantiza indexación.')
 ];
 return {domain:page.url.hostname,https:page.url.protocol==='https:',status:page.status,responseMs:page.responseMs,sampleBytes:page.bytes,truncated:page.truncated,source:page.source,checks,testedAt:new Date().toISOString()};
}
