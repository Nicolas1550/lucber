import {json,readBody,reserve,validOrigin} from '@/lib/chat-server';
import {auditWebsite,publicWebsite} from '@/lib/audit-server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=30;
export async function POST(request:Request){
 if(!validOrigin(request)||request.headers.get('sec-fetch-site')==='cross-site')return json({error:'Solicitud no permitida.'},403);
 const b=await readBody(request),url=publicWebsite(b?.domain);
 if(!url)return json({error:'Ingresá un dominio público válido, sin credenciales ni puertos.'},400);
 try{
  if(!await reserve(request,'audit'))return json({error:'Alcanzaste el límite de auditorías de hoy.'},429);
  const report=await auditWebsite(url);return json(report);
 }catch{return json({error:'No pudimos analizar la página pública. Puede estar temporalmente caída, bloquear la auditoría o no responder en HTML.'},503);}
}
