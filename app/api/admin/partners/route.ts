import {createHmac} from 'node:crypto';
import {adminAllowed,adminSession} from '@/lib/admin-auth';
import {database} from '@/lib/metrics-server';
import {json,readBody,validOrigin} from '@/lib/chat-server';
import {ensureClientAuth} from '@/lib/portal-server';
import {normalizedEmail,isId,cleanText} from '@/lib/portal-shared';
import {partnerData,createPartnerLink} from '@/lib/partners-server';
import {normalizedContact,validPartnerSlug,partnerSlug,partnerPage} from '@/lib/partners-shared';
export const dynamic='force-dynamic';
export async function GET(request?:Request){
 if(!await adminSession())return json({error:'Iniciá sesión.'},401);
 try{const params=request?new URL(request.url).searchParams:null,filter=params?.get('partner')||null;if(filter&&!isId(filter))return json({error:'Partner inválido.'},400);return json(await partnerData(filter,true,partnerPage(params?.get('refPage')),partnerPage(params?.get('payPage'))));}catch{return json({error:'No pudimos cargar Partners.'},503);}
}
export async function POST(request:Request){
 if(!validOrigin(request))return json({error:'Solicitud no permitida.'},403);
 const user=await adminSession();if(!user)return json({error:'Iniciá sesión.'},401);
 const b=await readBody(request);if(!b)return json({error:'Datos inválidos.'},400);
 const sql=database();
 try{
  if(b.action==='create'){
   const email=normalizedEmail(b.email),name=cleanText(b.name,100,2),slug=typeof b.slug==='string'?b.slug.trim():partnerSlug(name||'')+'-tiktok';
   const rate=Number(b.commission_bps);
   if(!email||!name||adminAllowed(email)||!validPartnerSlug(slug)||!Number.isInteger(rate)||rate<0||rate>10000)return json({error:'Revisá el nombre, correo, código y comisión.'},400);
   const conflict=await sql`SELECT 1 FROM public.lucber_partners WHERE email=${email} UNION ALL SELECT 1 FROM public.lucber_partner_links WHERE slug=${slug}`;
   if(conflict.length)return json({error:'El correo o el enlace ya está registrado.'},409);
   if(!await ensureClientAuth(email,name))return json({error:'No pudimos provisionar su cuenta de acceso. Reintentá con una sesión de administrador válida.'},503);
   // One transaction provisions the account and every network, or creates none.
   const [rows]=await sql.transaction([
    sql`WITH p AS (INSERT INTO public.lucber_partners(name,email,commission_bps,created_by) VALUES(${name},${email},${rate},${user.email}) RETURNING id),
    a AS (INSERT INTO public.lucber_partner_audit(partner_id,actor,action,detail) SELECT id,${user.email},'created',${slug} FROM p RETURNING id)
    SELECT id::text FROM p`,
    sql`SELECT public.lucber_provision_partner_links(id,${slug},${user.email}) FROM public.lucber_partners WHERE email=${email}`
   ]);
   return json({ok:true,id:rows[0]?.id});
  }
  if(b.action==='update'&&isId(b.id)&&typeof b.active==='boolean'){
   const rate=Number(b.commission_bps);if(!Number.isInteger(rate)||rate<0||rate>10000)return json({error:'Comisión inválida.'},400);
   const rows=await sql`WITH old AS(SELECT id,active,commission_bps FROM public.lucber_partners WHERE id=${String(b.id)}::bigint FOR UPDATE),
    updated AS(UPDATE public.lucber_partners p SET active=${b.active},commission_bps=${rate} FROM old WHERE p.id=old.id RETURNING p.id),
    a AS(INSERT INTO public.lucber_partner_audit(partner_id,actor,action,detail) SELECT id,${user.email},'config_updated','Comisión: '||commission_bps||' → '||${rate}::text||'; activo: '||active||' → '||${b.active}::text FROM old RETURNING id)
    SELECT id FROM updated`;
   return rows.length?json({ok:true}):json({error:'Partner no encontrado.'},404);
  }
  if(b.action==='link'&&isId(b.id)){
   const link=await createPartnerLink(String(b.id),b.channel,b.label,user.email);
   return link?json({ok:true,link}):json({error:'No se pudo crear el enlace (máximo 40 por partner).'},400);
  }
  if(b.action==='link_state'&&isId(b.link_id)&&typeof b.active==='boolean'){
   const rows=await sql`WITH updated AS(UPDATE public.lucber_partner_links SET active=${b.active} WHERE id=${String(b.link_id)}::bigint RETURNING id,partner_id,slug),
    a AS(INSERT INTO public.lucber_partner_audit(partner_id,actor,action,detail) SELECT partner_id,${user.email},'link_state',slug||': '||${b.active}::text FROM updated RETURNING id)
    SELECT id FROM updated`;
   return rows.length?json({ok:true}):json({error:'Enlace no encontrado.'},404);
  }
  if(b.action==='manual'&&isId(b.lead_id)&&isId(b.link_id)){
   const reason=cleanText(b.reason,500,5);if(!reason)return json({error:'Ingresá evidencia o motivo de atribución.'},400);
   const lead=await sql`SELECT contact FROM public.lucber_chat_leads WHERE id=${String(b.lead_id)}::bigint`;
   if(!lead.length)return json({error:'Consulta no encontrada.'},404);
   const identity=normalizedContact(String(lead[0].contact)),secret=process.env.CHAT_RATE_SECRET;
   if(!secret||secret.length<32)return json({error:'Seguimiento no configurado.'},503);
   const key=createHmac('sha256',secret).update(identity).digest('hex');
   const [,rows]=await sql.transaction([
    sql`SELECT pg_advisory_xact_lock(hashtextextended('lucber-lead:'||${identity},0))`,
    sql`WITH added AS(INSERT INTO public.lucber_partner_referrals(lead_id,partner_id,link_id,contact_key,commission_bps,method,created_by,reason)
     SELECT a.id,p.id,l.id,${key},p.commission_bps,'manual',${user.email},${reason}
     FROM public.lucber_chat_leads a CROSS JOIN public.lucber_partner_links l JOIN public.lucber_partners p ON p.id=l.partner_id
     WHERE a.id=${String(b.lead_id)}::bigint AND l.id=${String(b.link_id)}::bigint AND l.active AND p.active AND a.status IN ('new','contacted','quoted') AND lower(a.contact)<>p.email
     AND NOT EXISTS(SELECT 1 FROM public.lucber_chat_leads old WHERE old.id<a.id AND CASE WHEN position('@' in old.contact)>0 THEN lower(trim(old.contact)) ELSE regexp_replace(old.contact,'[^0-9]','','g') END=${identity})
     AND NOT EXISTS(SELECT 1 FROM public.lucber_client_projects x WHERE x.client_email=${identity})
     ON CONFLICT DO NOTHING RETURNING lead_id,partner_id),
     audit AS(INSERT INTO public.lucber_partner_audit(partner_id,actor,action,detail) SELECT partner_id,${user.email},'manual_referral','Consulta #'||lead_id||': '||${reason} FROM added RETURNING id)
     SELECT lead_id FROM added`
   ]);
   return rows.length?json({ok:true}):json({error:'No es una consulta nueva elegible, o ya existe un referido para ese contacto.'},409);
  }
  if(b.action==='payout'&&isId(b.payment_id)){
   const reference=cleanText(b.reference,180,2);if(!reference)return json({error:'Ingresá la referencia de la transferencia realizada.'},400);
   // Record a manually completed transfer; no external disbursement is initiated.
   const rows=await sql`WITH eligible AS (SELECT c.* FROM public.lucber_partner_commissions c JOIN public.lucber_project_payments p ON p.id=c.payment_id WHERE c.payment_id=${String(b.payment_id)}::bigint AND c.state='pending' FOR UPDATE OF p),
   added AS(INSERT INTO public.lucber_partner_payouts(payment_id,partner_id,commission_cents,currency,reference,recorded_by)
   SELECT payment_id,partner_id,commission_cents,currency,${reference},${user.email} FROM eligible ON CONFLICT DO NOTHING RETURNING payment_id,partner_id),
   audit AS(INSERT INTO public.lucber_partner_audit(partner_id,actor,action,detail) SELECT partner_id,${user.email},'payout_recorded','Pago #'||payment_id FROM added RETURNING id)
   SELECT payment_id FROM added`;
   return rows.length?json({ok:true}):json({error:'El pago ya fue liquidado, fue revertido o requiere revisión.'},409);
  }
  return json({error:'Operación inválida.'},400);
 }catch{return json({error:'No pudimos completar la operación. Revisá los datos y reintentá.'},503);}
}
