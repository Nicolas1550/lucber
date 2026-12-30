import {adminSession} from '@/lib/admin-auth';
import {database} from '@/lib/metrics-server';
import {json,readBody,validOrigin} from '@/lib/chat-server';
import {validDate} from '@/lib/commercial-shared';
export const dynamic='force-dynamic';
export async function PATCH(request:Request,{params}:{params:Promise<{id:string}>}){
 if(!validOrigin(request)||request.headers.get('sec-fetch-site')==='cross-site')return json({error:'Solicitud no permitida.'},403);
 const user=await adminSession();if(!user)return json({error:'Iniciá sesión.'},401);
 const {id}=await params;if(!/^\d{1,18}$/.test(id))return json({error:'ID inválido.'},400);
 const body=await readBody(request);if(!body)return json({error:'Datos inválidos.'},400);
 try{
  const sql=database();
  if(body.action==='follow_up'){
   const day=body.date;if(day!==null&&!validDate(day))return json({error:'Fecha inválida.'},400);
   const r=await sql`WITH u AS(UPDATE public.lucber_chat_leads SET follow_up_on=${day}::date,updated_at=now() WHERE id=${id}::bigint AND status IN ('new','contacted','quoted') RETURNING id,follow_up_on::text,last_contact_at,status),a AS(INSERT INTO public.lucber_crm_activity(lead_id,actor,action,detail) SELECT id,${user.email},'follow_up',coalesce(follow_up_on,'Sin fecha') FROM u RETURNING id) SELECT follow_up_on,last_contact_at,status FROM u`;
   return r.length?json({ok:true,lead:r[0]}):json({error:'La oportunidad está cerrada o no existe.'},409);
  }
  if(body.action==='contacted'){
   const r=await sql`WITH u AS(UPDATE public.lucber_chat_leads SET last_contact_at=now(),status=CASE WHEN status='new' THEN 'contacted' ELSE status END,follow_up_on=(now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date+2,updated_at=now() WHERE id=${id}::bigint AND status IN ('new','contacted','quoted') RETURNING id,follow_up_on::text,last_contact_at,status),a AS(INSERT INTO public.lucber_crm_activity(lead_id,actor,action,detail) SELECT id,${user.email},'contacted','Próximo seguimiento: '||follow_up_on FROM u RETURNING id) SELECT follow_up_on,last_contact_at,status FROM u`;
   return r.length?json({ok:true,lead:r[0]}):json({error:'La oportunidad está cerrada o no existe.'},409);
  }
  return json({error:'Operación inválida.'},400);
 }catch{return json({error:'No pudimos guardar el seguimiento.'},503);}
}
