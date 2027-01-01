import {adminSession} from '@/lib/admin-auth';
import {database} from '@/lib/metrics-server';
import {json,readBody,validOrigin} from '@/lib/chat-server';
import {isId} from '@/lib/portal-shared';
import {noteInput,noteRevision} from '@/lib/admin-workspace';

export const dynamic='force-dynamic';

export async function GET(){
 const user=await adminSession();if(!user)return json({error:'Iniciá sesión.'},401);
 const email=user.email.trim().toLowerCase();
 try{
  const sql=database();
  const notes=await sql`SELECT id::text,title,body,owner_email,visibility,color,pinned,archived,project_id::text,task_id::text,revision,updated_at::text FROM public.lucber_workspace_notes WHERE owner_email=${email} OR visibility='team' ORDER BY archived,pinned DESC,updated_at DESC,id DESC`;
  return json({notes,email});
 }catch{return json({error:'No pudimos cargar las notas.'},503)}
}

export async function POST(request:Request){
 if(!validOrigin(request))return json({error:'Solicitud no permitida.'},403);
 const user=await adminSession();if(!user)return json({error:'Iniciá sesión.'},401);
 const b=await readBody(request);if(!b)return json({error:'Datos inválidos.'},400);
 const email=user.email.trim().toLowerCase();
 const invalid=()=>json({error:'Revisá los campos.'},400);
 const result=(rows:Record<string,unknown>[])=>rows.length?json({ok:true,id:String(rows[0].id)}):json({error:'La nota cambió o no está disponible. Actualizá antes de continuar.'},409);
 try{
  const sql=database();
  if(b.action==='save'){
   const v=noteInput(b),project=b.project_id||null;
   if(!v||(project&&!isId(project)))return invalid();
   if(!b.id)return result(await sql`INSERT INTO public.lucber_workspace_notes(title,body,owner_email,visibility,color,pinned,project_id) VALUES(${v.title},${v.body},${email},${v.visibility},${v.color},${v.pinned},${project}::bigint) RETURNING id`);
   if(!isId(b.id)||!noteRevision(b.revision))return invalid();
   // Team members can edit shared content, but only its owner can alter visibility.
   return result(await sql`UPDATE public.lucber_workspace_notes SET title=${v.title},body=${v.body},visibility=${v.visibility},color=${v.color},pinned=${v.pinned},project_id=${project}::bigint,revision=revision+1,updated_at=now() WHERE id=${b.id}::bigint AND revision=${b.revision} AND NOT archived AND (owner_email=${email} OR (visibility='team' AND ${v.visibility}='team')) RETURNING id`);
  }
  if(!isId(b.id)||!noteRevision(b.revision))return invalid();
  if(b.action==='archive'&&typeof b.archived==='boolean'){
   return result(await sql`UPDATE public.lucber_workspace_notes SET archived=${b.archived},revision=revision+1,updated_at=now() WHERE id=${b.id}::bigint AND revision=${b.revision} AND (owner_email=${email} OR visibility='team') RETURNING id`);
  }
  if(b.action==='convert'){
   // Private content is copied to the team board only after the owner explicitly requests conversion.
   return result(await sql`WITH n AS MATERIALIZED (SELECT * FROM public.lucber_workspace_notes WHERE id=${b.id}::bigint AND revision=${b.revision} AND NOT archived AND task_id IS NULL AND (owner_email=${email} OR visibility='team') FOR UPDATE), t AS (INSERT INTO public.lucber_agency_tasks(title,notes,project_id,status,priority,created_by) SELECT title,left(body,2000),project_id,'todo','normal',${email} FROM n RETURNING id) UPDATE public.lucber_workspace_notes SET task_id=t.id,revision=lucber_workspace_notes.revision+1,updated_at=now() FROM n,t WHERE lucber_workspace_notes.id=n.id RETURNING lucber_workspace_notes.id`);
  }
  return invalid();
 }catch{return json({error:'No pudimos guardar la nota. Verificá los datos y volvé a intentar.'},503)}
}
