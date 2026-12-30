import {adminSession} from '@/lib/admin-auth';
import {database} from '@/lib/metrics-server';
import {json,readBody,validOrigin} from '@/lib/chat-server';
import {cleanText,normalizedEmail,isId} from '@/lib/portal-shared';
export const dynamic='force-dynamic';
type Context={params:Promise<{id:string}>};
export async function GET(_request:Request,{params}:Context){
 if(!await adminSession())return json({error:'Iniciá sesión.'},401);
 const {id}=await params;if(!isId(id))return json({error:'Consulta inválida.'},400);
 try{
  const sql=database();
  const [links,activity,leads]=await Promise.all([
   sql`SELECT p.id::text,p.title,p.business_name,p.active,p.client_email FROM public.lucber_crm_project_links k JOIN public.lucber_client_projects p ON p.id=k.project_id WHERE k.lead_id=${id}::bigint`,
   sql`SELECT id::text,actor,action,detail,created_at FROM public.lucber_crm_activity WHERE lead_id=${id}::bigint ORDER BY id DESC LIMIT 50`,
   sql`SELECT contact FROM public.lucber_chat_leads WHERE id=${id}::bigint`
  ]);
  if(!leads.length)return json({error:'Consulta no encontrada.'},404);
  const email=normalizedEmail(leads[0].contact);
  const candidates=email?await sql`SELECT p.id::text,p.title,p.business_name,p.active,p.client_email FROM public.lucber_client_projects p WHERE p.client_email=${email} AND NOT EXISTS(SELECT 1 FROM public.lucber_crm_project_links k WHERE k.project_id=p.id) ORDER BY p.updated_at DESC LIMIT 50`:[];
  return json({link:links[0]||null,activity,candidates});
 }catch{return json({error:'No pudimos cargar el proyecto e historial.'},503)}
}
export async function POST(request:Request,{params}:Context){
 if(!validOrigin(request)||request.headers.get('sec-fetch-site')==='cross-site')return json({error:'Solicitud no permitida.'},403);
 const user=await adminSession();if(!user)return json({error:'Iniciá sesión.'},401);
 const {id}=await params;if(!isId(id))return json({error:'Consulta inválida.'},400);
 const b=await readBody(request);if(!b)return json({error:'Datos inválidos.'},400);
 const email=normalizedEmail(b.email),business=cleanText(b.business,100,2),title=cleanText(b.title,120,2),service=cleanText(b.service,120,2);
 try{
  const sql=database();
  if(b.action==='create'){
   if(!email||!business||!title||!service)return json({error:'Completá los datos del proyecto y el correo correcto.'},400);
   // A won lead is locked. The unique link ensures concurrent submissions roll back instead of creating duplicates.
   const rows=await sql`WITH eligible AS MATERIALIZED (
    SELECT id FROM public.lucber_chat_leads WHERE id=${id}::bigint AND status='won' AND NOT EXISTS(SELECT 1 FROM public.lucber_crm_project_links WHERE lead_id=${id}::bigint) FOR UPDATE
   ),p AS(
    INSERT INTO public.lucber_client_projects(client_email,business_name,title,service,phase,progress,summary,next_step,active)
    SELECT ${email},${business},${title},${service},'planning',0,'','Definir el alcance y los próximos pasos.',false FROM eligible RETURNING id
   ),k AS(
    INSERT INTO public.lucber_crm_project_links(lead_id,project_id,created_by) SELECT eligible.id,p.id,${user.email} FROM eligible CROSS JOIN p RETURNING lead_id,project_id
   ),a AS(
    INSERT INTO public.lucber_crm_activity(lead_id,actor,action,detail) SELECT lead_id,${user.email},'project_created','Proyecto privado creado desde la oportunidad' FROM k RETURNING id
   ) SELECT project_id::text FROM k`;
   return rows.length?json({ok:true,id:rows[0].project_id}):json({error:'La consulta debe estar ganada y sin proyecto vinculado.'},409)
  }
  if(b.action==='link_existing'&&isId(b.projectId)){
   // Existing projects can be linked only when the submitted lead contact is their matching email.
   const rows=await sql`WITH eligible AS MATERIALIZED (
    SELECT l.id,p.id AS project_id FROM public.lucber_chat_leads l JOIN public.lucber_client_projects p ON p.client_email=lower(trim(l.contact)) WHERE l.id=${id}::bigint AND l.status='won' AND p.id=${b.projectId}::bigint FOR UPDATE OF l
   ),k AS(
    INSERT INTO public.lucber_crm_project_links(lead_id,project_id,created_by) SELECT id,project_id,${user.email} FROM eligible ON CONFLICT DO NOTHING RETURNING lead_id,project_id
   ),a AS(
    INSERT INTO public.lucber_crm_activity(lead_id,actor,action,detail) SELECT lead_id,${user.email},'project_linked','Proyecto existente vinculado desde la oportunidad' FROM k RETURNING id
   ) SELECT project_id::text FROM k`;
   return rows.length?json({ok:true,id:rows[0].project_id}):json({error:'El proyecto ya está vinculado, el correo no coincide o la consulta no está ganada.'},409)
  }
  return json({error:'Operación inválida.'},400);
 }catch{return json({error:'No pudimos vincular el proyecto. Actualizá antes de reintentar; puede que otro administrador ya lo haya vinculado.'},409)}
}
