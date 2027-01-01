import {adminSession} from '@/lib/admin-auth';
import {database} from '@/lib/metrics-server';
import {json} from '@/lib/chat-server';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 if(!await adminSession())return json({error:'Iniciá sesión.'},401);
 const q=(new URL(request.url).searchParams.get('q')||'').trim().slice(0,100);
 try{
  const sql=database();
  if(q.length>=2){
   const [leads,projects,quotes]=await Promise.all([
    sql`SELECT id::text,name AS title,business_name AS subtitle,status FROM public.lucber_chat_leads WHERE strpos(lower(concat_ws(' ',name,contact,business_name,proposal_title)),lower(${q}))>0 ORDER BY created_at DESC,id DESC LIMIT 8`,
    sql`SELECT id::text,title,business_name AS subtitle,active FROM public.lucber_client_projects WHERE strpos(lower(concat_ws(' ',title,business_name,client_email,service)),lower(${q}))>0 ORDER BY updated_at DESC,id DESC LIMIT 8`,
    sql`SELECT q.id::text,q.project_id::text,q.title,p.business_name AS subtitle,q.status FROM public.lucber_project_quotes q JOIN public.lucber_client_projects p ON p.id=q.project_id WHERE strpos(lower(concat_ws(' ',q.title,p.business_name,p.client_email)),lower(${q}))>0 ORDER BY q.created_at DESC,q.id DESC LIMIT 8`
   ]);
   return json({leads,projects,quotes});
  }
  const [commercial,messages,tickets,payments,targets]=await Promise.all([
   sql`SELECT count(*) FILTER(WHERE read_at IS NULL)::int AS unread,count(*) FILTER(WHERE status IN ('new','contacted','quoted') AND follow_up_on<=(now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date)::int AS due,count(*) FILTER(WHERE status IN ('new','contacted','quoted') AND proposal_valid_until<(now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date)::int AS expired FROM public.lucber_chat_leads`,
   sql`SELECT count(*)::int AS total FROM public.lucber_client_messages m JOIN public.lucber_client_projects p ON p.id=m.project_id WHERE p.active AND m.sender_role='client' AND m.read_at IS NULL`,
   sql`SELECT count(*)::int AS total FROM public.lucber_project_tickets t JOIN public.lucber_client_projects p ON p.id=t.project_id WHERE p.active AND t.status IN ('open','working')`,
   sql`SELECT ((SELECT count(*) FROM public.lucber_paypal_orders WHERE mode='live' AND state='review')+(SELECT count(*) FROM public.lucber_mp_orders WHERE state='review')+(SELECT count(*) FROM public.lucber_transfer_reports WHERE status='pending'))::int AS total`,
   sql`WITH pending AS (
    SELECT m.project_id,'messages'::text AS kind FROM public.lucber_client_messages m WHERE m.sender_role='client' AND m.read_at IS NULL
    UNION ALL SELECT t.project_id,'support' FROM public.lucber_project_tickets t WHERE t.status IN ('open','working')
    UNION ALL SELECT c.project_id,'quotes' FROM public.lucber_transfer_reports t JOIN public.lucber_project_charges c ON c.id=t.charge_id WHERE t.status='pending'
    UNION ALL SELECT c.project_id,'quotes' FROM public.lucber_paypal_orders t JOIN public.lucber_project_charges c ON c.id=t.charge_id WHERE t.mode='live' AND t.state='review'
    UNION ALL SELECT c.project_id,'quotes' FROM public.lucber_mp_orders t JOIN public.lucber_project_charges c ON c.id=t.charge_id WHERE t.state='review'
   ) SELECT p.id::text,p.title,p.business_name AS subtitle,x.kind,count(*)::int AS total FROM pending x JOIN public.lucber_client_projects p ON p.id=x.project_id WHERE p.active OR x.kind='quotes' GROUP BY p.id,x.kind ORDER BY total DESC,p.id DESC LIMIT 15`
  ]);
  return json({counts:{...commercial[0],messages:messages[0]?.total??0,tickets:tickets[0]?.total??0,payments:payments[0]?.total??0},targets});
 }catch{return json({error:'No pudimos cargar el centro de gestión.'},503)}
}
