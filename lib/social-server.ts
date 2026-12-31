import {socialPlatforms,metricsKeys,emptyMetrics, type SocialAccount,type SocialData,type SocialMetrics,type SocialPost,type SocialPlatform,type SocialComment,type Provider,type LiveProvider} from './social-shared';
import {database} from './metrics-server';

// Server-only access. No provider credentials, raw payloads, or write endpoints are exposed.
type Obj=Record<string,unknown>;
const obj=(v:unknown):Obj=>v&&typeof v==='object'&&!Array.isArray(v)?v as Obj:{};
const arr=(v:unknown):Obj[]=>Array.isArray(v)?v.map(obj):[];
const str=(v:unknown,max=4000)=>typeof v==='string'?v.slice(0,max):'';
const id=(v:unknown)=>typeof v==='string'?v: str(obj(v)._id||obj(v).id);
const num=(v:unknown):number|null=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:typeof v==='string'&&/^\d+(\.\d+)?$/.test(v)&&Number.isFinite(Number(v))?Number(v):null;
const iso=(v:unknown)=>{if(typeof v!=='string'||!v)return '';const normalized=/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?$/.test(v)?v+'Z':v;const d=new Date(normalized);return Number.isFinite(+d)?d.toISOString():'';};
const cleanUrl=(v:unknown):string|null=>{try{const u=new URL(str(v,8192));return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null;}};
function metrics(v:unknown):SocialMetrics{
 const raw=obj(v),out=emptyMetrics(),missing=obj(raw.missing);
 for(const k of metricsKeys){if(missing[k]||Array.isArray(raw.missing)&&raw.missing.includes(k))continue;out[k]=num(raw[k]??(k==='views'?raw.video_views:undefined)??(k==='likes'?raw.like_count:undefined)??(k==='comments'?raw.comment_count:undefined)??(k==='shares'?raw.share_count:undefined));}
 return out;
}
const fbPage=()=>process.env.UPLOAD_POST_FACEBOOK_PAGE_ID||'104537015143426';
const profile=()=>process.env.UPLOAD_POST_PROFILE||'default';
const zAccountId=(p:SocialPlatform)=>process.env['ZERNIO_'+p.toUpperCase()+'_ACCOUNT_ID']||'';
function key(p:LiveProvider){return p==='zernio'?process.env.ZERNIO_API_KEY:process.env.UPLOAD_POST_API_KEY;}
class ProviderError extends Error{constructor(public status:number){super('Provider request failed');}}
const cache=new Map<string,{expiry:number,promise:Promise<Obj>}>();
async function get(provider:LiveProvider,path:string,query:Record<string,string|number>={},ttl=180000):Promise<Obj>{
 const token=key(provider);if(!token)throw new ProviderError(0);
 const base=provider==='zernio'?'https://zernio.com/api':'https://api.upload-post.com/api';
 const url=base+path+'?'+new URLSearchParams(Object.entries(query).map(([k,v])=>[k,String(v)])).toString();
 const existing=cache.get(url); if(existing&&existing.expiry>Date.now())return existing.promise;
 if(cache.size>=160)for(const k of Array.from(cache.keys()).slice(0,40))cache.delete(k);
 const promise=(async()=>{const response=await fetch(url,{headers:{Authorization:(provider==='zernio'?'Bearer ':'Apikey ')+token,Accept:'application/json'},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});if(!response.ok)throw new ProviderError(response.status);const result=obj(await response.json());if(result.success===false||result.error===true)throw new ProviderError(503);return result;})();
 cache.set(url,{expiry:Date.now()+ttl,promise});try{return await promise;}catch(e){cache.delete(url);throw e;}
}
const errorMessage=(e:unknown)=>e instanceof ProviderError&&e.status===402?'El proveedor requiere un plan o permiso adicional.':e instanceof ProviderError&&(e.status===401||e.status===403)?'Revisá la clave y permisos del proveedor.':e instanceof ProviderError&&e.status===429?'Límite temporal del proveedor. Intentá más tarde.':'No pudimos consultar el proveedor en este momento.';
function makeAccount(p:SocialPlatform,days:number):SocialAccount{return {platform:p,provider:p==='facebook'?'upload':'zernio',name:p==='facebook'?'Lucber Digital':p==='tiktok'?'@niko_lkl':'@lucberdigital',status:'pending',message:'Conexión del servidor pendiente.',days,metrics:emptyMetrics(),series:[],seriesMetric:null,asOf:null};}
function dates(days:number){const end=new Date(),start=new Date(end);start.setUTCDate(start.getUTCDate()-days+1);return {fromDate:start.toISOString().slice(0,10),toDate:end.toISOString().slice(0,10)};}
function dateSeries(rows:Obj[],metric:string){return rows.flatMap(r=>{const d=str(r.date,10),value=num(r[metric]);return /^\d{4}-\d\d-\d\d$/.test(d)&&value!==null?[{date:d,value}]:[];}).sort((a,b)=>a.date.localeCompare(b.date));}
function validPlatform(v:unknown):v is SocialPlatform{return socialPlatforms.includes(v as SocialPlatform);}
function specificAccount(platform:SocialPlatform,rows:Obj[]):Obj|undefined{
 const matches=rows.filter(a=>a.platform===platform&&a.isActive!==false&&a.status!=='disconnected');
 const expected=zAccountId(platform);if(expected)return matches.find(a=>id(a._id||a.id)===expected);
 // Never use unrelated accounts. Prefer exact Lucber handle, not just the first connected account.
 const expectedHandle=platform==='tiktok'?'niko_lkl':'lucberdigital';
 const named=matches.filter(a=>str(a.username||a.handle).replace(/^@/,'').toLowerCase()===expectedHandle);
 return named.length===1?named[0]:undefined;
}
function zPost(row:Obj,p:SocialPlatform,accountId:string):SocialPost|null{
 const postId=id(row._id||row.postId||row.id);const date=iso(row.publishedAt||row.scheduledFor||row.createdAt);
 if(!postId||!date)return null;
 const media=arr(row.mediaItems||row.media)[0]||{};
 return {id:'z:'+p+':'+postId,provider:'zernio',platform:p,caption:str(row.content||row.caption||row.text||row.title)||'Publicación sin texto',date,status:'published',url:cleanUrl(row.platformPostUrl||row.postUrl||row.url),thumbnail:cleanUrl(row.thumbnailUrl||row.thumbnail||media.thumbnail||media.thumbnailUrl||(media.type==='image'?media.url:null)),metrics:row.syncStatus==='pending'||row.syncStatus==='unavailable'?emptyMetrics():metrics(row.analytics||row.metrics),accountId,commentsId:id(row.platformPostId)||postId};
}
function fbPost(row:Obj):SocialPost|null{
 const postId=id(row.id),date=iso(row.timestamp||row.created_time);
 if(!postId.startsWith(fbPage()+'_')||!date)return null;
 return {id:'u:facebook:'+postId,provider:'upload',platform:'facebook',caption:str(row.caption||row.message)||'Publicación sin texto',date,status:'published',url:cleanUrl(row.permalink||row.post_url),thumbnail:cleanUrl(row.thumbnail_url||(row.media_type==='IMAGE'?row.media_url:null)),metrics:emptyMetrics(),commentsId:postId};
}
async function zAnalytics(account:SocialAccount,source:Obj,days:number):Promise<SocialPost[]>{
 const accountId=id(source._id||source.id),profileId=id(source.profileId);
 account.name=str(source.username||source.displayName)||account.name;account.status='connected';account.message='Cuenta vinculada.';
 const query={...dates(days),platform:account.platform,...(profileId?{profileId}:{}),limit:50,accountId};
 // A profile + platform defines dashboard totals; do not use all-profile totals.
 const [dashboard,posts]=await Promise.allSettled([
 profileId?get('zernio','/v1/analytics/dashboard',{...dates(days),profileId,platform:account.platform,topPosts:0,recentPosts:0}):Promise.reject(new ProviderError(403)),
 get('zernio','/v1/analytics',query)
 ]);
 if(dashboard.status==='fulfilled'){
  const d=dashboard.value;account.asOf=iso(d.dataAsOf)||null;if(account.asOf)account.metrics=metrics(d.totals);else account.message='Conectada. Esperando primera sincronización de estadísticas.';const followers=obj(d.followers);const row=arr(followers.byAccount).find(x=>id(x.accountId)===accountId);
  account.metrics.followers=account.asOf?num(row?.current??followers.current):null;
  const rows=arr(d.daily);account.seriesMetric=rows.some(x=>num(x.views)!==null&&Number(x.views)>0)?'views':'impressions';account.series=account.asOf?dateSeries(rows,account.seriesMetric):[];
 }else account.message=errorMessage(dashboard.reason);
 if(posts.status==='rejected'){account.message+=(dashboard.status==='fulfilled'?' ':' · ')+'Publicaciones no disponibles.';return [];}
 const body=posts.value;
 const raw=arr(body.posts||obj(body.data).posts||body.data);if(!Array.isArray(body.posts)&&!Array.isArray(obj(body.data).posts)&&!Array.isArray(body.data)){account.message+=' Publicaciones no disponibles.';return [];}
 // API can return per-platform rows or a cross-post envelope. Only surface the selected account.
 return raw.flatMap(row=>{
  const targets=arr(row.platformAnalytics||row.platforms);
  if(targets.length)return targets.flatMap(t=>id(t.accountId)===accountId&&t.platform===account.platform&&t.status!=='failed'?[zPost({...row,...t, _id:row._id||row.id,analytics:t.analytics||t.metrics},account.platform,accountId)]:[]).filter((x):x is SocialPost=>!!x);
  if(row.platform!==account.platform||row.accountId&&id(row.accountId)!==accountId)return [];
  const post=zPost(row,account.platform,accountId);return post?[post]:[];
 });
}
async function uploadAnalytics(account:SocialAccount,days:number):Promise<SocialPost[]>{
 const [analytics,media]=await Promise.allSettled([get('upload','/analytics/'+encodeURIComponent(profile()),{platforms:'facebook',page_id:fbPage(),days}),get('upload','/uploadposts/media',{user:profile(),platform:'facebook',limit:40})]);
 if(analytics.status==='fulfilled'){
  const d=obj(analytics.value.facebook);
  if(Object.keys(d).length&&!d.error){account.status='connected';account.message='Página vinculada.';account.metrics=metrics(d);account.seriesMetric='impressions';account.series=dateSeries(arr(d.impressions_timeseries),'value');account.asOf=iso(d.as_of)||null;}
  else {account.status='error';account.message='Estadísticas no disponibles para esta página.';}
 }else {account.status='error';account.message=errorMessage(analytics.reason);}
 if(media.status==='rejected'){account.message+=' Publicaciones no disponibles.';return [];}
 if(account.status!=='connected'&&Array.isArray(media.value.media)){account.status='connected';}
 const posts=arr(media.value.media||media.value.data).map(fbPost).filter((x):x is SocialPost=>!!x);
 // Live per-post reads are bounded; fetch the newest eight in two batches.
 for(let i=0;i<Math.min(posts.length,8);i+=4)await Promise.all(posts.slice(i,i+4).map(async p=>{try{const r=await get('upload','/uploadposts/post-analytics',{platform:'facebook',platform_post_id:p.commentsId!,user:profile()});const fields=obj(obj(r.platforms).facebook||obj(r.results).facebook||r.facebook||r);p.metrics=metrics({...obj(fields.post_metrics||r.post_metrics||fields.metrics),missing:fields.missing});}catch{}}));
 return posts;
}
function zQueue(rows:Obj[],accounts:Map<string,SocialPlatform>):SocialPost[]{
 return rows.flatMap(row=>arr(row.platforms).flatMap((t):SocialPost[]=>{
  const p=accounts.get(id(t.accountId));if(!p||p!==t.platform)return [];
  const status=str(t.status||row.status);
  if(status==='published'||status==='cancelled'||status==='canceled')return [];
  const date=iso(t.scheduledFor||row.scheduledFor||row.createdAt),postId=id(row._id||row.id);if(!date||!postId)return [];
  return [{id:'z:q:'+p+':'+postId,provider:'zernio',platform:p,caption:str(t.customContent||row.content||row.title)||'Publicación sin texto',date,status:status==='failed'?'failed':status==='draft'?'draft':status==='publishing'||status==='processing'?'processing':'scheduled',url:null,thumbnail:cleanUrl(row.thumbnailUrl||row.thumbnail||arr(row.mediaItems||row.media)[0]?.thumbnailUrl||arr(row.mediaItems||row.media)[0]?.thumbnail),metrics:emptyMetrics()}];
 }));
}
function uploadQueue(rows:Obj[]):SocialPost[]{
 return rows.flatMap(row=>{
  if(row.profile_username!==profile())return [];
  const date=iso(row.original_scheduled_str||row.scheduled_date),jobId=id(row.job_id||row.id);if(!date||!jobId)return [];
  const published=Array.isArray(row.published_platforms)?row.published_platforms:[],fields=obj(row.fields);
  return (Array.isArray(row.platforms)?row.platforms:[]).flatMap((p):SocialPost[]=>{
   if(!validPlatform(p)||published.includes(p)||p==='facebook'&&str(fields.facebook_page_id||row.facebook_page_id)!==fbPage())return [];
   const status=str(row.status);if(['cancelled','canceled','published','completed'].includes(status))return [];
   return [{id:'u:q:'+p+':'+jobId,provider:'upload',platform:p,caption:str(row.title||row.caption||obj(obj(row.platform_content)[p]).title)||'Publicación sin texto',date,status:status==='failed'?'failed':status==='processing'||status==='uploading'?'processing':'scheduled',url:null,thumbnail:cleanUrl(row.thumbnail_url||row.cover_preview_url),metrics:emptyMetrics()}];
  });
 });
}
// Buffer's plan also limits API calls, so coalesce concurrent reads and cache the queue briefly.
const bufferOrg=()=>process.env.BUFFER_ORGANIZATION_ID||'6b334435025733160ef251e4';
const bufferChannels=()=>new Map<string,SocialPlatform>([[process.env.BUFFER_FACEBOOK_CHANNEL_ID||'6b334539ff36e1dda2228ab9','facebook'],[process.env.BUFFER_INSTAGRAM_CHANNEL_ID||'6b334516ff36e1dda2228588','instagram']]);
let bufferCache:{expires:number,promise:Promise<SocialPost[]>}|undefined;
const BUFFER_QUERY_BASE=`query LucberQueue($input: PostsInput!, $after: String) {
 posts(input: $input, first: 100, after: $after) {
  edges { node { id text dueAt status channelId } }
  pageInfo { hasNextPage endCursor }
 }
}`;
// Nested post assets are read-only. Fall back to the original query if asset access is unavailable.
const BUFFER_QUERY_MEDIA=BUFFER_QUERY_BASE.replace('id text dueAt status channelId','id text dueAt status channelId assets { ... on VideoAsset { thumbnail } ... on ImageAsset { source } }');
async function bufferQueue():Promise<SocialPost[]>{
 const token=process.env.BUFFER_API_KEY;if(!token)throw new ProviderError(0);
 if(bufferCache&&bufferCache.expires>Date.now())return bufferCache.promise;
 const promise=(async()=>{
  const channels=bufferChannels(),out:SocialPost[]=[];let after:string|null=null,withMedia=true;
  for(let page=0;page<10;page++){
   const fetchPage=(query:string)=>fetch('https://api.buffer.com',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({query,variables:{input:{organizationId:bufferOrg(),filter:{channelIds:[...channels.keys()],status:['scheduled','sending','error']}},after}}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)});
   let response=await fetchPage(withMedia?BUFFER_QUERY_MEDIA:BUFFER_QUERY_BASE);
   if(!response.ok)throw new ProviderError(response.status);
   let result=obj(await response.json());
   if(withMedia&&Array.isArray(result.errors)&&result.errors.length){withMedia=false;response=await fetchPage(BUFFER_QUERY_BASE);if(!response.ok)throw new ProviderError(response.status);result=obj(await response.json());}
   if(Array.isArray(result.errors)&&result.errors.length)throw new ProviderError(503);
   const data=obj(obj(result.data).posts),info=obj(data.pageInfo);
   if(!Array.isArray(data.edges)||typeof info.hasNextPage!=='boolean')throw new ProviderError(503);
   for(const edge of arr(data.edges)){
    const row=obj(edge.node),platform=channels.get(id(row.channelId)),date=iso(row.dueAt),postId=id(row.id),status=str(row.status);
    if(!platform||!date||!postId||!['scheduled','sending','error'].includes(status))continue;
    // Older rejected posts are not scheduled content; keep recent failures visible only.
    if(status==='error'&&date<new Date(Date.now()-30*86400000).toISOString())continue;
    out.push({id:'b:q:'+platform+':'+postId,provider:'buffer',platform,caption:str(row.text)||'Publicación sin texto',date,status:status==='error'?'failed':status==='sending'?'processing':'scheduled',url:null,thumbnail:arr(row.assets).map(a=>cleanUrl(a.thumbnail||a.source)).find(Boolean)||null,metrics:emptyMetrics()});
   }
   if(!info.hasNextPage)return out;
   const cursor=str(info.endCursor);if(!cursor||cursor===after)throw new ProviderError(503);after=cursor;
  }
  throw new ProviderError(503);
 })();
 bufferCache={expires:Date.now()+600000,promise};
 try{return await promise}catch(e){bufferCache=undefined;throw e;}
}
async function metricoolCalendar():Promise<{posts:SocialPost[],asOf:string|null}>{
 const sql=database();
 const rows=await sql`SELECT month::text,captured_at::text,posts FROM public.lucber_social_calendar_imports WHERE provider='metricool' AND month>=date_trunc('month',now()-interval '90 days')::date ORDER BY month LIMIT 18`;
 let asOf:string|null=null;const posts:SocialPost[]=[];
 for(const row of rows){
  const at=iso(row.captured_at);if(at&&(!asOf||at>asOf))asOf=at;
  for(const p of arr(row.posts)){
   const platform=p.platform,date=iso(p.date),postId=id(p.id);
   if((platform!=='facebook'&&platform!=='instagram')||!date||!postId)continue;
   posts.push({id:'m:q:'+platform+':'+postId,provider:'metricool',platform,caption:str(p.caption)||'Publicación sin texto',date,status:date<new Date().toISOString()?'unconfirmed':'imported',url:null,thumbnail:cleanUrl(p.thumbnail),mediaUrl:typeof p.mediaUrl==='string'&&/^https:\/\/static\.metricool\.com\/planner\/[^?#]+\.mp4(?:\?|$)/.test(p.mediaUrl)?cleanUrl(p.mediaUrl):null,metrics:emptyMetrics()});
  }
 }
 return {posts,asOf};
}
// Native future posts are not exposed by the published-video API. This is a dated, read-only snapshot.
async function nativeCalendar():Promise<{posts:SocialPost[],asOf:string|null}>{
 const rows=await database()`SELECT captured_at::text,posts FROM public.lucber_social_native_imports WHERE platform='tiktok' AND month>=date_trunc('month',now()-interval '90 days')::date ORDER BY month LIMIT 18`;
 let asOf:string|null=null;const posts:SocialPost[]=[];
 for(const row of rows){
  const at=iso(row.captured_at);if(at&&(!asOf||at>asOf))asOf=at;
  for(const p of arr(row.posts)){
   const postId=str(p.id,32),date=iso(p.date),url=cleanUrl(p.url);
   if(!/^\d{10,30}$/.test(postId)||!date||url!=='https://www.tiktok.com/@niko_lkl/video/'+postId)continue;
   const thumb=cleanUrl(p.thumbnail);
   posts.push({id:'native:tiktok:'+postId,provider:'native-tiktok',platform:'tiktok',caption:str(p.caption)||'Video sin texto',date,status:date<new Date().toISOString()?'unconfirmed':'imported',url,thumbnail:thumb&&new URL(thumb).hostname==='image-sg.tiktok.com'?thumb:null,metrics:emptyMetrics()});
  }
 }
 return {posts,asOf};
}
export async function socialData(days:number):Promise<SocialData>{
 const accounts=socialPlatforms.map(p=>makeAccount(p,days)),posts:SocialPost[]=[],calendar:SocialPost[]=[],notices:string[]=[],queues:SocialData['queues']=[];
 const zAccounts=new Map<string,SocialPlatform>();
 const jobs:Promise<unknown>[]=[];
 if(key('zernio'))jobs.push((async()=>{try{const r=await get('zernio','/v1/accounts');const rows=arr(r.accounts||r.data);
  const active=accounts.filter(a=>a.provider==='zernio');
  await Promise.all(active.map(async a=>{const s=specificAccount(a.platform,rows);if(!s){a.message='Vinculá la cuenta de Lucber o configurá su ID.';return;}zAccounts.set(id(s._id||s.id),a.platform);try{posts.push(...await zAnalytics(a,s,days));}catch(e){a.status='error';a.message=errorMessage(e);}}));
  try{const r=await get('zernio','/v1/posts',{status:'scheduled',limit:100});if(!Array.isArray(r.posts)&&!Array.isArray(r.data))throw new ProviderError(503);calendar.push(...zQueue(arr(r.posts||r.data),zAccounts));queues.push({provider:'zernio',status:zAccounts.size===2?'ok':'pending',message:zAccounts.size===2?'Cola consultada':'Cola consultada; faltan cuentas por conectar'});}catch(e){queues.push({provider:'zernio',status:'error',message:errorMessage(e)});}
 }catch(e){for(const a of accounts.filter(a=>a.provider==='zernio')){a.status='error';a.message=errorMessage(e);}queues.push({provider:'zernio',status:'error',message:errorMessage(e)});}})());
 else queues.push({provider:'zernio',status:'pending',message:'Clave del servidor pendiente'});
 if(key('upload')){
  jobs.push(uploadAnalytics(accounts.find(a=>a.platform==='facebook')!,days).then(p=>posts.push(...p)));
  jobs.push((async()=>{try{const r=await get('upload','/uploadposts/schedule',{profile_username:profile(),limit:100});if(!Array.isArray(r.scheduled_posts))throw new ProviderError(503);calendar.push(...uploadQueue(arr(r.scheduled_posts)));queues.push({provider:'upload',status:'ok',message:'Cola consultada'});}catch(e){queues.push({provider:'upload',status:'error',message:errorMessage(e)});}})());
 }else queues.push({provider:'upload',status:'pending',message:'Clave del servidor pendiente'});
 if(process.env.BUFFER_API_KEY)jobs.push((async()=>{try{const p=await bufferQueue();calendar.push(...p);queues.push({provider:'buffer',status:'ok',message:'Cola consultada'});}catch(e){queues.push({provider:'buffer',status:'error',message:errorMessage(e)});}})());
 else queues.push({provider:'buffer',status:'pending',message:'Clave del servidor pendiente'});
 jobs.push((async()=>{try{const r=await metricoolCalendar();calendar.push(...r.posts);queues.push({provider:'metricool',status:r.asOf?'snapshot':'pending',message:r.asOf?'Copia importada · actualización manual':'Sin calendario importado',...(r.asOf?{asOf:r.asOf}:{})});}catch{queues.push({provider:'metricool',status:'error',message:'No pudimos leer la copia del calendario.'});}})());
 jobs.push((async()=>{try{const r=await nativeCalendar();calendar.push(...r.posts);queues.push({provider:'native-tiktok',status:r.asOf?'snapshot':'pending',message:r.asOf?'Cola nativa importada · actualización manual':'Sin copia nativa importada',...(r.asOf?{asOf:r.asOf}:{})});}catch{queues.push({provider:'native-tiktok',status:'error',message:'No pudimos leer la copia nativa.'});}})());
 await Promise.allSettled(jobs);
 const from=dates(days).fromDate;
 const published=posts.filter(p=>p.date.slice(0,10)>=from).sort((a,b)=>b.date.localeCompare(a.date));
 if(published.length>0)notices.push('Las métricas de cada publicación son acumuladas desde su publicación, no solo del período seleccionado.');
 if(queues.some(q=>q.status==='pending'||q.status==='error'))notices.push('El calendario puede estar incompleto mientras alguna conexión esté pendiente.');
 if(queues.some(q=>q.status==='snapshot'))notices.push('Metricool y TikTok nativo son copias de la programación, no sincronización en tiempo real. Para incorporar cambios, solicitá una actualización.');
 return {accounts,posts:[...new Map(published.map(p=>[p.id,p])).values()],calendar:[...new Map(calendar.filter(p=>p.provider==='native-tiktok'?!published.some(q=>q.platform===p.platform&&(q.commentsId===p.id.split(':').pop()||q.url?.split('?')[0]===p.url)):p.provider!=='metricool'||!published.some(q=>q.platform===p.platform&&q.caption.trim()===p.caption.trim()&&Math.abs(+new Date(q.date)-+new Date(p.date))<86400000)).map(p=>[p.id,p])).values()].sort((a,b)=>a.date.localeCompare(b.date)),queues:queues.sort((a,b)=>a.provider.localeCompare(b.provider)),notices,loadedAt:new Date().toISOString()};
}
export async function socialComments(provider:Provider,platform:SocialPlatform,postId:string,accountId:string):Promise<SocialComment[]>{
 if(!/^[a-zA-Z0-9_:-]{1,160}$/.test(postId))throw new ProviderError(400);
 let raw:Obj;
 if(provider==='upload'&&platform==='facebook'&&postId.startsWith(fbPage()+'_')){
  raw=await get('upload','/uploadposts/comments',{user:profile(),platform:'facebook',post_id:postId,limit:25},60000);
 }else if(provider==='zernio'&&platform!=='facebook'){
  const accounts=await get('zernio','/v1/accounts');const source=specificAccount(platform,arr(accounts.accounts||accounts.data));
  if(!source||id(source._id||source.id)!==accountId)throw new ProviderError(403);
  raw=await get('zernio','/v1/inbox/comments/'+encodeURIComponent(postId),{accountId,limit:25},60000);
 }else throw new ProviderError(403);
 const rows=Array.isArray(raw.comments)?arr(raw.comments):Array.isArray(raw.data)?arr(raw.data):null;
 if(!rows)throw new ProviderError(503);
 return rows.slice(0,25).map((r,i)=>({id:id(r.id||r._id)||String(i),author:str(r.username||r.authorName||r.fromName||obj(r.from).name||obj(r.author).name||obj(r.author).username,150)||'Usuario',text:str(r.text||r.message||r.content,4000),date:iso(r.createdAt||r.created_time||r.timestamp)||null,likes:num(r.like_count??r.likes??r.likeCount)}));
}
export {errorMessage};
