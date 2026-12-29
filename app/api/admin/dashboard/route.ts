import {adminSession} from '@/lib/admin-auth';
import {database} from '@/lib/metrics-server';
import {json} from '@/lib/chat-server';
import {mailConfigured} from '@/lib/notifications';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export async function GET(request:Request){
 const user=await adminSession();if(!user)return json({error:'Iniciá sesión.'},401);
 const url=new URL(request.url),period=Number(url.searchParams.get('days')||30);
 const days=[7,30,90].includes(period)?period:30;
 const page=Math.max(1,Math.min(1000,Math.floor(Number(url.searchParams.get('page')||1))||1));
 const limit=50,offset=(page-1)*limit;
 try{
  const sql=database();
  const [metrics,leads,counts,leadSeries,attribution,followups,commercial,sourceTotals]=await Promise.all([
   sql`SELECT day::text,event,page,target,count FROM public.lucber_web_metrics WHERE day >= (now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date - (${days}::int - 1) ORDER BY day`,
   sql`SELECT id::text,created_at,name,contact,inquiry,conversation,status,notes,read_at,notification_state,notified_at,lead_channel,attribution_source,attribution_campaign,attribution_content,requested_service,requested_options,estimated_base,business_name,follow_up_on::text,last_contact_at,proposal_title,proposal_amount,proposal_scope,proposal_valid_until::text,proposal_updated_at FROM public.lucber_chat_leads ORDER BY created_at DESC,id DESC LIMIT ${limit} OFFSET ${offset}`,
   sql`SELECT count(*)::int AS total,count(*) FILTER(WHERE read_at IS NULL)::int AS unread,count(*) FILTER(WHERE status='new')::int AS new,count(*) FILTER(WHERE status='contacted')::int AS contacted,count(*) FILTER(WHERE status='quoted')::int AS quoted,count(*) FILTER(WHERE status='won')::int AS won,count(*) FILTER(WHERE status='lost')::int AS lost FROM public.lucber_chat_leads`,
   sql`SELECT (created_at AT TIME ZONE 'America/Argentina/Buenos_Aires')::date::text AS day,count(*)::int AS count FROM public.lucber_chat_leads WHERE (created_at AT TIME ZONE 'America/Argentina/Buenos_Aires')::date >= (now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date - (${days}::int - 1) GROUP BY 1 ORDER BY 1`,
   sql`WITH v AS(SELECT source,campaign,content,sum(count)::int AS views FROM public.lucber_campaign_views WHERE day >= (now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date - (${days}::int-1) GROUP BY 1,2,3),
   l AS(SELECT attribution_source AS source,attribution_campaign AS campaign,attribution_content AS content,count(*)::int AS leads,count(*) FILTER(WHERE status='won')::int AS won FROM public.lucber_chat_leads WHERE (created_at AT TIME ZONE 'America/Argentina/Buenos_Aires')::date >= (now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date - (${days}::int-1) GROUP BY 1,2,3)
   SELECT COALESCE(v.source,l.source) AS source,COALESCE(v.campaign,l.campaign) AS campaign,COALESCE(v.content,l.content) AS content,COALESCE(v.views,0)::int AS views,COALESCE(l.leads,0)::int AS leads,COALESCE(l.won,0)::int AS won FROM v FULL JOIN l USING(source,campaign,content) ORDER BY leads DESC,views DESC LIMIT 250`,
   sql`SELECT id::text,created_at,name,contact,inquiry,conversation,status,notes,read_at,notification_state,notified_at,lead_channel,attribution_source,attribution_campaign,attribution_content,requested_service,requested_options,estimated_base,business_name,follow_up_on::text,last_contact_at,proposal_title,proposal_amount,proposal_scope,proposal_valid_until::text,proposal_updated_at FROM public.lucber_chat_leads WHERE status IN ('new','contacted','quoted') AND follow_up_on IS NOT NULL AND follow_up_on <= (now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date+7 ORDER BY follow_up_on,created_at LIMIT 50`,
   sql`SELECT count(*) FILTER(WHERE proposal_updated_at IS NOT NULL)::int AS proposals,count(*) FILTER(WHERE status IN ('new','contacted','quoted') AND follow_up_on <= (now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date)::int AS due,coalesce(sum(proposal_amount) FILTER(WHERE status='won'),0)::bigint::text AS won_value,coalesce(sum(proposal_amount) FILTER(WHERE status IN ('new','contacted','quoted')),0)::bigint::text AS open_value FROM public.lucber_chat_leads`,
   sql`WITH v AS(SELECT source, sum(count)::int AS views FROM public.lucber_campaign_views WHERE day >= (now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date - (${days}::int-1) GROUP BY 1),l AS(SELECT attribution_source AS source,count(*)::int AS leads,count(*) FILTER(WHERE status='won')::int AS won FROM public.lucber_chat_leads WHERE (created_at AT TIME ZONE 'America/Argentina/Buenos_Aires')::date >= (now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date-(${days}::int-1) GROUP BY 1) SELECT COALESCE(v.source,l.source) AS source,COALESCE(v.views,0)::int AS views,COALESCE(l.leads,0)::int AS leads,COALESCE(l.won,0)::int AS won FROM v FULL JOIN l USING(source) ORDER BY leads DESC,views DESC`
  ]);
  return json({user,metrics,leads,counts:counts[0],leadSeries,attribution,sourceTotals,followups,commercial:commercial[0],days,page,limit,mailConfigured:mailConfigured()});
 }catch{return json({error:'No pudimos cargar el panel. Revisá Neon y la migración.'},503);}
}
