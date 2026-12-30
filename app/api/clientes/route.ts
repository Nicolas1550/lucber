import {portalIdentity,clientData} from '@/lib/portal-server';
import {database} from '@/lib/metrics-server';
import {json,readBody,validOrigin} from '@/lib/chat-server';
import {cleanText,isId} from '@/lib/portal-shared';
export const dynamic='force-dynamic';
export async function GET(){
 const identity=await portalIdentity();if(!identity)return json({error:'Iniciá sesión.'},401);
 try{const data=await clientData(identity.email);if(!data.projects.length)return json({error:'Todavía no hay proyectos habilitados para tu correo.'},403);return json(data);}
 catch{return json({error:'El portal no está disponible ahora.'},503);}
}
export async function PATCH(request:Request){
 if(!validOrigin(request)||request.headers.get('sec-fetch-site')==='cross-site')return json({error:'Solicitud no permitida.'},403);
 const identity=await portalIdentity();if(!identity)return json({error:'Iniciá sesión.'},401);
 const body=await readBody(request);const note=cleanText(body?.note??'',1000);
 if(!isId(body?.id)||!['approved','changes'].includes(String(body?.state))||note===null||typeof body?.version!=='string'||body.version.length>64||!Number.isFinite(Date.parse(body.version))||(body?.state==='changes'&&note.length<3))return json({error:'Revisá la decisión y el comentario.'},400);
 try{
  const sql=database();
  const result=await sql`UPDATE public.lucber_client_items i SET state=${String(body.state)},client_note=${note},reviewed_at=now(),updated_at=now() FROM public.lucber_client_projects p WHERE i.id=${body.id}::bigint AND p.id=i.project_id AND p.client_email=${identity.email} AND p.active AND i.visible AND i.kind IN ('content','design') AND i.state='pending' AND i.updated_at=${body.version}::timestamptz RETURNING i.id::text`;
  if(!result.length)return json({error:'El elemento no está disponible para revisión.'},409);
  return json({ok:true});
 }catch{return json({error:'No pudimos guardar la respuesta.'},503);}
}
