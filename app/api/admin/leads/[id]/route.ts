import {adminSession} from '@/lib/admin-auth';
import {database} from '@/lib/metrics-server';
import {json,readBody,validOrigin} from '@/lib/chat-server';
import {notifyLead} from '@/lib/notifications';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export async function PATCH(request:Request,{params}:{params:Promise<{id:string}>}){
 if(!validOrigin(request)||request.headers.get('sec-fetch-site')==='cross-site')return json({error:'Solicitud no permitida.'},403);
 if(!await adminSession())return json({error:'Iniciá sesión.'},401);
 const {id}=await params;if(!/^\d{1,18}$/.test(id))return json({error:'ID inválido.'},400);
 const body=await readBody(request);
 if(!body)return json({error:'Datos inválidos.'},400);
 try{
  if(body.action==='retry_email')return json({ok:await notifyLead(id)});
  const status=typeof body.status==='string'?body.status:null;
  const notes=typeof body.notes==='string'?body.notes:null;
  if(status!==null&&!['new','contacted','quoted','won','lost'].includes(status)||notes!==null&&notes.length>5000)return json({error:'Datos inválidos.'},400);
  const sql=database();
  const rows=await sql`UPDATE public.lucber_chat_leads SET status=COALESCE(${status},status),follow_up_on=CASE WHEN ${status}::text IN ('won','lost') THEN NULL ELSE follow_up_on END,notes=COALESCE(${notes},notes),read_at=CASE WHEN ${body.read===true} THEN COALESCE(read_at,now()) ELSE read_at END,updated_at=now() WHERE id=${id}::bigint RETURNING id::text`;
  return json({ok:rows.length>0},rows.length?200:404);
 }catch{return json({error:'No pudimos guardar los cambios.'},503);}
}
