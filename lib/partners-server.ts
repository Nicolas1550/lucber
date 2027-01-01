import {createHash,randomBytes} from 'node:crypto';
import {database} from './metrics-server';
import {portalIdentity} from './portal-server';
import {normalizedEmail} from './portal-shared';
import {referralCookie,trackingOptOutCookie,validPartnerSlug,partnerChannel,campaignBase,partnerPage,partnerReferralPageSize,partnerPaymentPageSize,type PartnerData} from './partners-shared';
import {cleanAttribution} from './commercial-shared';
export function cookieValue(r:Request,name:string){
 return r.headers.get('cookie')?.split(';').map(v=>v.trim()).find(v=>v.startsWith(name+'='))?.slice(name.length+1)||'';
}
export function trackingDenied(r:Request){return r.headers.get('dnt')==='1'||r.headers.get('sec-gpc')==='1'||cookieValue(r,trackingOptOutCookie)==='1';}
export function visitHash(value:string){return /^[a-f0-9]{64}$/.test(value)?createHash('sha256').update(value).digest('hex'):'';}
export function partnerVisitHash(r:Request){return trackingDenied(r)?'':visitHash(cookieValue(r,referralCookie));}
export async function partnerAllowed(raw:unknown){const email=normalizedEmail(raw);if(!email)return false;const sql=database();return (await sql`SELECT 1 FROM public.lucber_partners WHERE email=${email} AND active LIMIT 1`).length>0;}
export async function partnerIdentity(){
 const u=await portalIdentity();if(!u)return null;
 const sql=database();const rows=await sql`SELECT id::text,name,email FROM public.lucber_partners WHERE email=${u.email} AND active`;
 return rows[0]?{id:String(rows[0].id),name:String(rows[0].name),email:u.email}:null;
}
export async function registerVisit(r:Request,body:Record<string,unknown>){
 if(trackingDenied(r))return null;
 const slug=validPartnerSlug(body.slug)?body.slug:null,a=cleanAttribution(body.attribution),sql=database();
 const rows=slug?await sql`SELECT l.id::text,l.channel,l.slug FROM public.lucber_partner_links l JOIN public.lucber_partners p ON p.id=l.partner_id WHERE l.slug=${slug} AND l.active AND p.active`:[];
 if(slug&&!rows.length)return null;
 // Only a deliberate tagged official campaign can take precedence over a later referral.
 if(!slug&&(!a.campaign||['unknown','direct','referral'].includes(a.source)))return null;
 const link=rows[0]?.id??null,source=rows[0]?.channel??a.source;
 const campaign=link?'ld-partner':a.campaign,content=link?'ld-'+String(rows[0].slug).slice(0,45):a.content;
 const incoming=cookieValue(r,referralCookie),old=visitHash(incoming);
 let token=incoming,hash=old;
 const existing=old?await sql`SELECT 1 FROM public.lucber_partner_visits WHERE token_hash=${old} AND expires_at>now()`:[];
 if(!existing.length){
  token=randomBytes(32).toString('hex');hash=visitHash(token);
  await sql`INSERT INTO public.lucber_partner_visits(token_hash,first_link_id,first_source,first_campaign,first_content) VALUES(${hash},${link}::bigint,${source},${campaign},${content})`;
 }
 if(link)await sql`INSERT INTO public.lucber_partner_touches(token_hash,link_id) VALUES(${hash},${link}::bigint) ON CONFLICT DO NOTHING`;
 return {token,newCookie:!existing.length};
}
export async function partnerData(owner:string|null,admin=owner===null,refPage=1,payPage=1):Promise<PartnerData>{
 const sql=database();
 const [partners,links,refs,commissions,summary,totals,directory]=await Promise.all([
  sql`SELECT p.id::text,p.name,p.email,p.active,p.commission_bps,p.created_at::text,
   (SELECT count(*)::int FROM public.lucber_partner_referrals r WHERE r.partner_id=p.id) referrals,
   (SELECT count(DISTINCT lead_id)::int FROM public.lucber_partner_commissions c WHERE c.partner_id=p.id AND c.state IN ('pending','paid')) sales
   FROM public.lucber_partners p WHERE (${owner}::bigint IS NULL OR p.id=${owner}::bigint) ORDER BY p.id DESC LIMIT 200`,
  sql`SELECT l.id::text,l.partner_id::text,l.slug,l.label,l.channel,l.active,l.is_primary,
   (SELECT count(*)::int FROM public.lucber_partner_touches t WHERE t.link_id=l.id) clicks,
   (SELECT count(DISTINCT token_hash)::int FROM public.lucber_partner_touches t WHERE t.link_id=l.id) visitors,
   (SELECT count(*)::int FROM public.lucber_partner_referrals r WHERE r.link_id=l.id) referrals
   FROM public.lucber_partner_links l WHERE (${owner}::bigint IS NULL OR l.partner_id=${owner}::bigint) ORDER BY l.is_primary DESC,l.id DESC LIMIT 1000`,
  sql`SELECT r.lead_id::text,r.partner_id::text,p.name AS partner_name,l.slug,l.channel,r.created_at::text,r.method,r.commission_bps,a.status,coalesce(a.requested_service,'A definir') service,a.proposal_amount
   FROM public.lucber_partner_referrals r JOIN public.lucber_partners p ON p.id=r.partner_id JOIN public.lucber_partner_links l ON l.id=r.link_id JOIN public.lucber_chat_leads a ON a.id=r.lead_id
   WHERE (${owner}::bigint IS NULL OR r.partner_id=${owner}::bigint) ORDER BY r.lead_id DESC LIMIT ${partnerReferralPageSize} OFFSET ${(partnerPage(refPage)-1)*partnerReferralPageSize}`,
  sql`SELECT payment_id::text,lead_id::text,partner_id::text,currency,amount_cents::text,commission_cents::text,commission_bps,state,paid_on::text,paid_out_at::text,
   CASE WHEN ${admin} THEN payout_reference ELSE NULL END payout_reference
   FROM public.lucber_partner_commissions WHERE (${owner}::bigint IS NULL OR partner_id=${owner}::bigint) ORDER BY payment_id DESC LIMIT ${partnerPaymentPageSize} OFFSET ${(partnerPage(payPage)-1)*partnerPaymentPageSize}`,
  sql`SELECT
   (SELECT count(*)::int FROM public.lucber_partner_touches t JOIN public.lucber_partner_links l ON l.id=t.link_id WHERE (${owner}::bigint IS NULL OR l.partner_id=${owner}::bigint)) clicks,
   (SELECT count(DISTINCT t.token_hash)::int FROM public.lucber_partner_touches t JOIN public.lucber_partner_links l ON l.id=t.link_id WHERE (${owner}::bigint IS NULL OR l.partner_id=${owner}::bigint)) visitors,
   (SELECT count(*)::int FROM public.lucber_partner_referrals r WHERE (${owner}::bigint IS NULL OR r.partner_id=${owner}::bigint)) referrals,
   (SELECT count(DISTINCT c.lead_id)::int FROM public.lucber_partner_commissions c WHERE (${owner}::bigint IS NULL OR c.partner_id=${owner}::bigint) AND c.state IN ('pending','paid')) sales`,
  sql`SELECT currency,state,count(*)::int AS count,coalesce(sum(commission_cents),0)::text AS amount_cents FROM public.lucber_partner_commissions WHERE (${owner}::bigint IS NULL OR partner_id=${owner}::bigint) GROUP BY currency,state
   UNION ALL SELECT currency,'transferred',count(*)::int,coalesce(sum(commission_cents),0)::text FROM public.lucber_partner_payouts WHERE (${owner}::bigint IS NULL OR partner_id=${owner}::bigint) GROUP BY currency`,
  admin?sql`SELECT id::text,name,active FROM public.lucber_partners ORDER BY name,id LIMIT 1000`:Promise.resolve([])
 ]);
 return {partners:partners.map(p=>({...p,links:links.filter(l=>l.partner_id===p.id).map(({partner_id,...l})=>l)})),directory,referrals:refs,commissions,summary:{...summary[0],totals}} as unknown as PartnerData;
}
export async function createPartnerLink(owner:string,channel:unknown,label:unknown,actor:string){
 if(!partnerChannel(channel)||typeof label!=='string'||label.trim().length<2||label.trim().length>100)return null;
 const sql=database(),suffix=randomBytes(4).toString('hex'),slug=campaignBase(label)+'-'+channel+'-'+suffix;
 const [,rows]=await sql.transaction([sql`SELECT id FROM public.lucber_partners WHERE id=${owner}::bigint FOR UPDATE`,sql`WITH added AS (INSERT INTO public.lucber_partner_links(partner_id,slug,channel,label)
  SELECT p.id,${slug},${channel},${label.trim()} FROM public.lucber_partners p WHERE p.id=${owner}::bigint AND p.active
  AND (SELECT count(*) FROM public.lucber_partner_links WHERE partner_id=p.id)<40 RETURNING id,partner_id,slug),
  audit AS (INSERT INTO public.lucber_partner_audit(partner_id,actor,action,detail) SELECT partner_id,${actor},'link_created',slug FROM added RETURNING id)
  SELECT id::text,slug FROM added`]);
 return rows[0]||null;
}
