import {adminSession} from '@/lib/admin-auth';
import {database} from '@/lib/metrics-server';
import {json,readBody,validOrigin} from '@/lib/chat-server';
import {notifyLead} from '@/lib/notifications';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export async function PATCH(request:Request,{params}:{params:Promise<{id:string}>}){
 if(!validOrigin(request)||request.headers.get('sec-fetch-site')==='cross-site')return json({error:'Solicitud no permitida.'},403);
 const user=await adminSession();if(!user)return json({error:'Iniciá sesión.'},401);
 const {id}=await params;if(!/^\d{1,18}$/.test(id))return json({error:'ID inválido.'},400);
 const body=await readBody(request);
 if(!body)return json({error:'Datos inválidos.'},400);
 try{
  if(body.action==='retry_email')return json({ok:await notifyLead(id)});
  const status=typeof body.status==='string'?body.status:null;
  const notes=typeof body.notes==='string'?body.notes:null;
  if(status!==null&&!['new','contacted','quoted','won','lost'].includes(status)||notes!==null&&notes.length>5000)return json({error:'Datos inválidos.'},400);
  const sql=database();
  const rows=await sql`WITH before AS MATERIALIZED (SELECT id,status,notes FROM public.lucber_chat_leads WHERE id=${id}::bigint FOR UPDATE),
  updated AS (UPDATE public.lucber_chat_leads l SET status=COALESCE(${status},l.status),follow_up_on=CASE WHEN ${status}::text IN ('won','lost') THEN NULL ELSE l.follow_up_on END,notes=COALESCE(${notes},l.notes),read_at=CASE WHEN ${body.read===true} THEN COALESCE(l.read_at,now()) ELSE l.read_at END,updated_at=now() FROM before b WHERE l.id=b.id RETURNING l.id,l.status,l.notes,l.follow_up_on::text,b.status AS old_status,b.notes AS old_notes),
  audit AS (INSERT INTO public.lucber_crm_activity(lead_id,actor,action,detail) SELECT id,${user.email},'status',old_status||' → '||status FROM updated WHERE old_status IS DISTINCT FROM status UNION ALL SELECT id,${user.email},'notes','Notas internas actualizadas' FROM updated WHERE old_notes IS DISTINCT FROM notes RETURNING id)
  SELECT id::text,status,notes,follow_up_on FROM updated`;
  return json({ok:rows.length>0,lead:rows[0]},rows.length?200:404);
 }catch{return json({error:'No pudimos guardar los cambios.'},503);}
}

export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 if(!await adminSession())return json({error:'Iniciá sesión.'},401);
 const {id}=await params;if(!/^\d{1,18}$/.test(id))return json({error:'ID inválido.'},400);
 try{const sql=database(),rows=await sql`SELECT id::text,created_at,name,contact,inquiry,conversation,status,notes,read_at,notification_state,notified_at,lead_channel,attribution_source,attribution_campaign,attribution_content,requested_service,requested_options,estimated_base,business_name,follow_up_on::text,last_contact_at,proposal_title,proposal_amount,proposal_scope,proposal_valid_until::text,proposal_updated_at FROM public.lucber_chat_leads WHERE id=${id}::bigint`;
 const partner=rows.length?await sql`SELECT p.name,l.slug,l.channel,r.commission_bps,r.method FROM public.lucber_partner_referrals r JOIN public.lucber_partners p ON p.id=r.partner_id JOIN public.lucber_partner_links l ON l.id=r.link_id WHERE r.lead_id=${id}::bigint`.catch(()=>[]):[];
 return rows.length?json({lead:{...rows[0],partner:partner[0]??null}}):json({error:'Consulta no encontrada.'},404)}catch{return json({error:'No pudimos cargar la consulta.'},503)}
}
