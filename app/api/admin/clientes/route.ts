import {adminSession} from '@/lib/admin-auth';
import {ensureClientAuth} from '@/lib/portal-server';
import {database} from '@/lib/metrics-server';
import {json,readBody,validOrigin} from '@/lib/chat-server';
import {cleanText,normalizedEmail,isId,phases,kinds,states} from '@/lib/portal-shared';
import {validDate} from '@/lib/commercial-shared';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 if(!await adminSession())return json({error:'Iniciá sesión.'},401);
 try{
  const sql=database(),candidate=new URL(request.url).searchParams.get('id'),id=isId(candidate)?candidate:null;
  const [projects,items,target]=await Promise.all([
   sql`SELECT id::text,client_email,business_name,title,service,phase,progress,summary,next_step,active,updated_at FROM public.lucber_client_projects ORDER BY updated_at DESC,id DESC LIMIT 200`,
   sql`SELECT id::text,project_id::text,kind,title,details,channel,due_on::text,state,client_note,reviewed_at,visible,updated_at FROM public.lucber_client_items WHERE project_id IN (SELECT id FROM public.lucber_client_projects ORDER BY updated_at DESC,id DESC LIMIT 200) OR project_id=${id}::bigint ORDER BY due_on NULLS LAST,id DESC`,
   sql`SELECT id::text,client_email,business_name,title,service,phase,progress,summary,next_step,active,updated_at FROM public.lucber_client_projects WHERE id=${id}::bigint`
  ]);
  return json({projects:target.length&&!projects.some(p=>p.id===target[0].id)?[target[0],...projects]:projects,items});
 }catch{return json({error:'No se pudieron cargar los proyectos.'},503);}
}
export async function POST(request:Request){
 if(!validOrigin(request)||request.headers.get('sec-fetch-site')==='cross-site')return json({error:'Solicitud no permitida.'},403);
 if(!await adminSession())return json({error:'Iniciá sesión.'},401);
 const b=await readBody(request);if(!b)return json({error:'Datos inválidos.'},400);
 try{
  const sql=database();
  if(b.action==='project'){
   const email=normalizedEmail(b.client_email),business=cleanText(b.business_name,100,2),title=cleanText(b.title,120,2),service=cleanText(b.service,120,2),summary=cleanText(b.summary??'',2000),next=cleanText(b.next_step??'',500);
   if(!email||!business||!title||!service||summary===null||next===null||typeof b.phase!=='string'||!Object.hasOwn(phases,b.phase)||typeof b.progress!=='number'||!Number.isInteger(b.progress)||b.progress<0||b.progress>100||typeof b.active!=='boolean')return json({error:'Revisá los campos del proyecto.'},400);
   if(b.id!=null&&!isId(b.id))return json({error:'Proyecto inválido.'},400);
   if(b.id){const matching=await sql`SELECT 1 FROM public.lucber_client_projects WHERE id=${String(b.id)}::bigint AND client_email=${email}`;if(!matching.length)return json({error:'Proyecto no encontrado. El correo de acceso no se puede modificar.'},409);}
   if(b.active&&!await ensureClientAuth(email,business))return json({error:'No pudimos habilitar la cuenta del cliente. Volvé a iniciar sesión como administrador y reintentá, o guardá el proyecto sin habilitar el acceso.'},503);
   const rows=b.id?
    await sql`UPDATE public.lucber_client_projects SET business_name=${business},title=${title},service=${service},phase=${b.phase},progress=${b.progress},summary=${summary},next_step=${next},active=${b.active},updated_at=now() WHERE id=${String(b.id)}::bigint AND client_email=${email} RETURNING id::text`:
    await sql`INSERT INTO public.lucber_client_projects(client_email,business_name,title,service,phase,progress,summary,next_step,active) VALUES(${email},${business},${title},${service},${b.phase},${b.progress},${summary},${next},${b.active}) RETURNING id::text`;
   if(!rows.length)return json({error:'Proyecto no encontrado. El correo de acceso no se puede modificar; creá otro proyecto.'},409);
   return json({ok:true,id:rows[0].id});
  }
  if(b.action==='item'){
   const title=cleanText(b.title,120,2),details=cleanText(b.details??'',4000),channel=cleanText(b.channel??'',60);
   if(!isId(b.project_id)||!title||details===null||channel===null||typeof b.kind!=='string'||!Object.hasOwn(kinds,b.kind)||typeof b.state!=='string'||!Object.hasOwn(states,b.state)||!['pending','info','published'].includes(b.state)||typeof b.visible!=='boolean'||(b.due_on!=null&&!validDate(b.due_on))||(b.id!=null&&!isId(b.id)))return json({error:'Revisá los campos de la entrega.'},400);
   if(b.state==='pending'&&!['content','design'].includes(b.kind))return json({error:'Solo contenido y diseño requieren aprobación.'},400);
   // Al volver a publicar una revisión se invalidan las decisiones anteriores, nunca se fabrican aprobaciones.
   const rows=b.id?
    await sql`UPDATE public.lucber_client_items SET kind=${b.kind},title=${title},details=${details},channel=${channel},due_on=${b.due_on??null}::date,state=${b.state},visible=${b.visible},client_note='',reviewed_at=NULL,updated_at=now() WHERE id=${String(b.id)}::bigint AND project_id=${b.project_id}::bigint RETURNING id::text`:
    await sql`INSERT INTO public.lucber_client_items(project_id,kind,title,details,channel,due_on,state,visible) VALUES(${b.project_id}::bigint,${b.kind},${title},${details},${channel},${b.due_on??null}::date,${b.state},${b.visible}) RETURNING id::text`;
   if(!rows.length)return json({error:'Entrega no encontrada.'},409);
   return json({ok:true,id:rows[0].id});
  }
  if(b.action==='publish'&&isId(b.id)&&isId(b.project_id)){
   const rows=await sql`UPDATE public.lucber_client_items SET state='published',updated_at=now() WHERE id=${b.id}::bigint AND project_id=${b.project_id}::bigint AND state IN ('approved','info') RETURNING id::text`;
   return rows.length?json({ok:true}):json({error:'La entrega no está lista para marcarse como publicada.'},409);
  }
  if(b.action==='visibility'&&isId(b.id)&&isId(b.project_id)&&typeof b.visible==='boolean'){
   const rows=await sql`UPDATE public.lucber_client_items SET visible=${b.visible},updated_at=now() WHERE id=${b.id}::bigint AND project_id=${b.project_id}::bigint RETURNING id::text`;
   return rows.length?json({ok:true}):json({error:'Entrega no encontrada.'},409);
  }
  return json({error:'Operación inválida.'},400);
 }catch{return json({error:'No pudimos guardar los cambios.'},503);}
}
