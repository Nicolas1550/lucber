import {getAuth} from './admin-auth';
import {database} from './metrics-server';
import {normalizedEmail} from './portal-shared';
export async function clientAllowed(value:unknown){
 const email=normalizedEmail(value);if(!email)return false;
 const sql=database();
 const rows=await sql`SELECT 1 FROM public.lucber_client_projects WHERE client_email=${email} AND active LIMIT 1`;
 return rows.length>0;
}
export async function portalIdentity(){
 try{
  const {data}=await getAuth().getSession();const user=data?.user;
  const email=normalizedEmail(user?.email);
  if(!email||user?.emailVerified!==true)return null;
  return {email,name:user.name||''};
 }catch{return null;}
}
export async function clientData(email:string){
 const sql=database();
 // A verified email is always used as the ownership filter, never a submitted project id.
 const [projects,items]=await Promise.all([
  sql`SELECT id::text,business_name,title,service,phase,progress,summary,next_step,updated_at FROM public.lucber_client_projects WHERE client_email=${email} AND active ORDER BY updated_at DESC,id DESC`,
  sql`SELECT i.id::text,i.project_id::text,i.kind,i.title,i.details,i.channel,i.due_on::text,i.state,i.client_note,i.reviewed_at,i.updated_at::text FROM public.lucber_client_items i JOIN public.lucber_client_projects p ON p.id=i.project_id WHERE p.client_email=${email} AND p.active AND i.visible ORDER BY i.due_on NULLS LAST,i.id DESC`
 ]);
 return {projects,items};
}
