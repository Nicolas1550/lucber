import {adminSession} from './admin-auth';
import {portalIdentity} from './portal-server';
import {database} from './metrics-server';
import {json,readBody,validOrigin} from './chat-server';
import {cleanText,isId} from './portal-shared';
import {validDate} from './commercial-shared';
import {channels,sections,ticketStatuses} from './operations-shared';
type Actor={email:string;admin:boolean;role:'admin'|'client'};
async function identify(admin:boolean):Promise<Actor|null>{const u=admin?await adminSession():await portalIdentity();return u?{email:u.email,admin,role:admin?'admin':'client'}:null;}
const bad=(s='Revisá los datos ingresados.')=>json({error:s},400);
const fail=()=>json({error:'No pudimos completar la operación. Reintentá.'},503);
const privateMissing=()=>json({error:'Proyecto no disponible.'},404);
const originOK=(r:Request)=>validOrigin(r)&&r.headers.get('sec-fetch-site')!=='cross-site';
async function allowed(project:string,a:Actor){return (await database()`SELECT 1 FROM public.lucber_client_projects WHERE id=${project}::bigint AND (${a.admin} OR (active AND client_email=${a.email}))`).length>0;}
const currency=(v:unknown)=>v==='ARS'||v==='USD'?v:null;
const cents=(v:unknown,zero=false)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=(zero?0:1)&&v<=100000000000?v:null;
const metric=(v:unknown)=>v===null?null:typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<=1000000000?v:undefined;
const okRows=(rows:unknown[],error='No se pudo guardar el cambio.')=>rows.length?json({ok:true}):json({error},409);
async function activity(project:string,a:Actor){
 const rows=await database()`WITH permitted AS (SELECT id,title,updated_at FROM public.lucber_client_projects WHERE id=${project}::bigint AND (${a.admin} OR (active AND client_email=${a.email}))),
 feed AS (
 SELECT 'project-'||p.id AS key,'Proyecto' AS kind,'Actualización del proyecto' AS title,p.updated_at AS at FROM permitted p WHERE NOT ${a.admin}
 UNION ALL SELECT 'message-'||m.id,'Mensaje','Nuevo mensaje de '||m.sender_name,m.created_at FROM public.lucber_client_messages m JOIN permitted p ON p.id=m.project_id WHERE m.sender_role<>${a.role}
 UNION ALL SELECT 'item-'||i.id,'Entrega',i.title,i.updated_at FROM public.lucber_client_items i JOIN permitted p ON p.id=i.project_id WHERE NOT ${a.admin} AND i.visible
 UNION ALL SELECT 'review-'||i.id,'Revisión','Respuesta: '||i.title,i.reviewed_at FROM public.lucber_client_items i JOIN permitted p ON p.id=i.project_id WHERE ${a.admin} AND i.reviewed_at IS NOT NULL
 UNION ALL SELECT 'file-'||f.id,'Archivo',f.title,f.created_at FROM public.lucber_client_files f JOIN permitted p ON p.id=f.project_id WHERE NOT ${a.admin} AND f.visible
 UNION ALL SELECT 'quote-'||q.id,'Presupuesto',CASE WHEN ${a.admin} THEN 'Respuesta: '||q.title ELSE q.title END,CASE WHEN ${a.admin} THEN q.decided_at ELSE q.created_at END FROM public.lucber_project_quotes q JOIN permitted p ON p.id=q.project_id WHERE NOT ${a.admin} OR q.status IN ('accepted','declined')
 UNION ALL SELECT 'transfer-'||t.id,'Pago',CASE WHEN ${a.admin} THEN 'Transferencia informada: '||c.title ELSE 'Transferencia revisada: '||c.title END,CASE WHEN ${a.admin} THEN t.created_at ELSE t.reviewed_at END FROM public.lucber_transfer_reports t JOIN public.lucber_project_charges c ON c.id=t.charge_id JOIN permitted p ON p.id=c.project_id WHERE ${a.admin} OR t.reviewed_at IS NOT NULL
 UNION ALL SELECT 'charge-'||c.id,'Pago',CASE WHEN c.cancelled_at IS NULL THEN c.title ELSE 'Anulado: '||c.title END,coalesce(c.cancelled_at,c.created_at) FROM public.lucber_project_charges c JOIN permitted p ON p.id=c.project_id WHERE NOT ${a.admin}
 UNION ALL SELECT 'payment-'||r.id,'Pago',CASE WHEN r.voided_at IS NULL THEN 'Pago registrado: '||c.title ELSE 'Registro anulado: '||c.title END,coalesce(r.voided_at,r.created_at) FROM public.lucber_project_payments r JOIN public.lucber_project_charges c ON c.id=r.charge_id JOIN permitted p ON p.id=c.project_id WHERE NOT ${a.admin}
 UNION ALL SELECT 'mp-'||m.id,'Pago',CASE WHEN m.state='paid' THEN 'Mercado Pago acreditado: '||c.title WHEN m.state='review' THEN 'Mercado Pago requiere revisión: '||c.title ELSE 'Mercado Pago no completado: '||c.title END,m.updated_at FROM public.lucber_mp_orders m JOIN public.lucber_project_charges c ON c.id=m.charge_id JOIN permitted p ON p.id=c.project_id WHERE m.state IN ('paid','review','terminal')
 UNION ALL SELECT 'paypal-'||x.id,'Pago',CASE WHEN x.state='paid' THEN 'PayPal acreditado: '||c.title WHEN x.state='review' THEN 'PayPal requiere revisión: '||c.title WHEN x.state='pending' THEN 'PayPal pendiente: '||c.title ELSE 'PayPal no completado: '||c.title END,x.updated_at FROM public.lucber_paypal_orders x JOIN public.lucber_project_charges c ON c.id=x.charge_id JOIN permitted p ON p.id=c.project_id WHERE x.mode='live' AND x.state IN ('paid','pending','review','terminal')
 UNION ALL SELECT 'ticket-'||t.id,'Soporte',t.subject,CASE WHEN ${a.admin} THEN t.created_at ELSE t.updated_at END FROM public.lucber_project_tickets t JOIN permitted p ON p.id=t.project_id WHERE ${a.admin} OR t.updated_at>t.created_at
 UNION ALL SELECT 'brief-'||b.project_id,'Ficha inicial',CASE WHEN ${a.admin} THEN 'Ficha enviada por el cliente' ELSE 'Ficha revisada por Lucber' END,CASE WHEN ${a.admin} THEN b.submitted_at ELSE b.reviewed_at END FROM public.lucber_project_briefs b JOIN permitted p ON p.id=b.project_id WHERE ${a.admin} OR b.reviewed_at IS NOT NULL
 UNION ALL SELECT 'report-'||r.id,'Marketing','Informe de '||r.channel,r.updated_at FROM public.lucber_project_reports r JOIN permitted p ON p.id=r.project_id WHERE NOT ${a.admin} AND r.visible
 ) SELECT f.key,f.kind,f.title,f.at::text AS at,(f.at>coalesce(s.seen_at,'-infinity'::timestamptz)) AS unread FROM feed f LEFT JOIN public.lucber_project_activity_seen s ON s.project_id=${project}::bigint AND s.audience=${a.role} WHERE f.at IS NOT NULL ORDER BY f.at DESC,f.key LIMIT 60`;
 return {activity:rows,unread:rows.filter(r=>r.unread).length};
}
export async function operationsGET(request:Request,admin:boolean){
 const a=await identify(admin);if(!a)return json({error:'Iniciá sesión.'},401);
 const u=new URL(request.url),project=u.searchParams.get('project'),section=u.searchParams.get('section');
 if(!isId(project)||!sections.includes(section as typeof sections[number]))return bad();
 try{
  if(!await allowed(project,a))return privateMissing();
  const sql=database();
  if(section==='activity')return json(await activity(project,a));
  if(section==='billing'){
   const [charges,payments]=await Promise.all([
    sql`SELECT c.id::text,c.quote_id::text,c.title,c.currency,c.amount_cents::text,c.due_on::text,c.notes,c.created_at,c.cancelled_at,coalesce(sum(r.amount_cents) FILTER (WHERE r.voided_at IS NULL),0)::text AS paid_cents FROM public.lucber_project_charges c JOIN public.lucber_client_projects p ON p.id=c.project_id LEFT JOIN public.lucber_project_payments r ON r.charge_id=c.id WHERE p.id=${project}::bigint AND (${a.admin} OR (p.active AND p.client_email=${a.email})) GROUP BY c.id ORDER BY c.due_on DESC,c.id DESC`,
    sql`SELECT r.id::text,r.charge_id::text,r.amount_cents::text,r.paid_on::text,r.reference,r.voided_at FROM public.lucber_project_payments r JOIN public.lucber_project_charges c ON c.id=r.charge_id JOIN public.lucber_client_projects p ON p.id=c.project_id WHERE p.id=${project}::bigint AND (${a.admin} OR (p.active AND p.client_email=${a.email})) ORDER BY r.paid_on DESC,r.id DESC`]);
   return json({charges,payments});
  }
  if(section==='support')return json({tickets:await sql`SELECT t.id::text,t.subject,t.details,t.priority,t.status,t.response,t.created_at,t.updated_at FROM public.lucber_project_tickets t JOIN public.lucber_client_projects p ON p.id=t.project_id WHERE p.id=${project}::bigint AND (${a.admin} OR (p.active AND p.client_email=${a.email})) ORDER BY (t.status='resolved'),t.updated_at DESC,t.id DESC LIMIT 100`});
  if(section==='brief'){const rows=await sql`SELECT b.description,b.audience,b.goals,b.style,b.links,b.assets,b.status,b.admin_note,b.submitted_at::text AS submitted_at,b.reviewed_at FROM public.lucber_project_briefs b JOIN public.lucber_client_projects p ON p.id=b.project_id WHERE p.id=${project}::bigint AND (${a.admin} OR (p.active AND p.client_email=${a.email}))`;return json({brief:rows[0]||null});}
  return json({reports:await sql`SELECT r.id::text,r.month::text,r.channel,r.source,r.reach::text,r.impressions::text,r.interactions::text,r.clicks::text,r.leads::text,r.spend_cents::text,r.spend_currency,r.notes,r.visible,r.updated_at FROM public.lucber_project_reports r JOIN public.lucber_client_projects p ON p.id=r.project_id WHERE p.id=${project}::bigint AND (${a.admin} OR (p.active AND p.client_email=${a.email} AND r.visible)) ORDER BY r.month DESC,r.channel LIMIT 120`});
 }catch{return fail();}
}
export async function operationsPOST(request:Request,admin:boolean){
 if(!originOK(request))return json({error:'Solicitud no permitida.'},403);
 const a=await identify(admin);if(!a)return json({error:'Iniciá sesión.'},401);
 const b=await readBody(request);if(!b||!isId(b.project))return bad();
 const project=b.project,action=b.action;
 try{
  if(!await allowed(project,a))return privateMissing();
  const sql=database();
  if(action==='seen'){
   if(typeof b.through!=='string'||b.through.length>64||!Number.isFinite(Date.parse(b.through)))return bad();
   const rows=await sql`INSERT INTO public.lucber_project_activity_seen(project_id,audience,seen_at) SELECT p.id,${a.role},least(now(),${b.through}::timestamptz) FROM public.lucber_client_projects p WHERE p.id=${project}::bigint AND (${a.admin} OR (p.active AND p.client_email=${a.email})) ON CONFLICT(project_id,audience) DO UPDATE SET seen_at=greatest(lucber_project_activity_seen.seen_at,excluded.seen_at) RETURNING project_id`;return okRows(rows);
  }
  if(action==='ticket'&&!admin){
   const subject=cleanText(b.subject,120,3),details=cleanText(b.details,2500,3);if(!subject||!details||!['normal','high'].includes(String(b.priority)))return bad();
   const rows=await sql`INSERT INTO public.lucber_project_tickets(project_id,subject,details,priority) SELECT p.id,${subject},${details},${String(b.priority)} FROM public.lucber_client_projects p WHERE p.id=${project}::bigint AND p.active AND p.client_email=${a.email} AND (SELECT count(*) FROM public.lucber_project_tickets WHERE project_id=p.id AND created_at>now()-interval '1 day')<20 RETURNING id`;return okRows(rows,'No se pudo crear la solicitud o alcanzaste el límite diario.');
  }
  if(action==='brief'&&!admin){
   const description=cleanText(b.description,2000,3),goals=cleanText(b.goals,1500,3),audience=cleanText(b.audience??'',1200),style=cleanText(b.style??'',1200),links=cleanText(b.links??'',1200),assets=cleanText(b.assets??'',1200);
   if(!description||!goals||[audience,style,links,assets].includes(null))return bad();
   const rows=await sql`INSERT INTO public.lucber_project_briefs(project_id,description,goals,audience,style,links,assets) SELECT p.id,${description},${goals},${audience},${style},${links},${assets} FROM public.lucber_client_projects p WHERE p.id=${project}::bigint AND p.active AND p.client_email=${a.email}
   ON CONFLICT(project_id) DO UPDATE SET description=excluded.description,goals=excluded.goals,audience=excluded.audience,style=excluded.style,links=excluded.links,assets=excluded.assets,status='submitted',admin_note='',submitted_at=now(),reviewed_at=NULL RETURNING project_id`;return okRows(rows);
  }
  if(!admin)return json({error:'Operación no permitida.'},403);
  if(action==='charge'){
   const title=cleanText(b.title,120,2),amount=cents(b.amount_cents),cur=currency(b.currency),notes=cleanText(b.notes??'',500);
   if(!title||amount===null||!cur||notes===null||!validDate(b.due_on))return bad();
   return okRows(await sql`INSERT INTO public.lucber_project_charges(project_id,title,amount_cents,currency,due_on,notes) SELECT p.id,${title},${amount},${cur},${b.due_on}::date,${notes} FROM public.lucber_client_projects p WHERE p.id=${project}::bigint AND (SELECT count(*) FROM public.lucber_project_charges WHERE project_id=p.id)<1000 RETURNING id`);
  }
  if(action==='payment'){
   if(!isId(b.charge)||!validDate(b.paid_on))return bad();const amount=cents(b.amount_cents),reference=cleanText(b.reference??'',180);if(amount===null||reference===null)return bad();
   const [,rows]=await sql.transaction([sql`SELECT pg_advisory_xact_lock(hashtextextended('lucber-charge:'||${b.charge},0))`,sql`INSERT INTO public.lucber_project_payments(charge_id,amount_cents,paid_on,reference) SELECT c.id,${amount},${b.paid_on}::date,${reference} FROM public.lucber_project_charges c WHERE c.id=${b.charge}::bigint AND c.project_id=${project}::bigint AND c.quote_id IS NULL AND c.cancelled_at IS NULL AND coalesce((SELECT sum(amount_cents) FROM public.lucber_project_payments WHERE charge_id=c.id AND voided_at IS NULL),0)+${amount}<=c.amount_cents RETURNING id`]);return okRows(rows,'El pago supera el saldo pendiente o el concepto está anulado.');
  }
  if(action==='cancel-charge'){
   if(!isId(b.id))return bad();const [,rows]=await sql.transaction([sql`SELECT pg_advisory_xact_lock(hashtextextended('lucber-charge:'||${b.id},0))`,sql`UPDATE public.lucber_project_charges c SET cancelled_at=now() WHERE c.id=${b.id}::bigint AND c.project_id=${project}::bigint AND c.quote_id IS NULL AND c.cancelled_at IS NULL AND NOT EXISTS(SELECT 1 FROM public.lucber_project_payments WHERE charge_id=c.id AND voided_at IS NULL) RETURNING id`]);return okRows(rows,'No se puede anular un concepto con pagos vigentes.');
  }
  if(action==='void-payment'){
   if(!isId(b.id)||!isId(b.charge))return bad();const [,rows]=await sql.transaction([sql`SELECT pg_advisory_xact_lock(hashtextextended('lucber-charge:'||${b.charge},0))`,sql`UPDATE public.lucber_project_payments r SET voided_at=now() FROM public.lucber_project_charges c WHERE r.id=${b.id}::bigint AND r.charge_id=c.id AND c.id=${b.charge}::bigint AND c.project_id=${project}::bigint AND c.quote_id IS NULL AND r.voided_at IS NULL RETURNING r.id`]);return okRows(rows);
  }
  if(action==='ticket-update'){
   const response=cleanText(b.response??'',2500);if(!isId(b.id)||typeof b.status!=='string'||!Object.hasOwn(ticketStatuses,b.status)||response===null)return bad();
   return okRows(await sql`UPDATE public.lucber_project_tickets SET status=${b.status},response=${response},updated_at=now() WHERE id=${b.id}::bigint AND project_id=${project}::bigint RETURNING id`);
  }
  if(action==='brief-review'){
   const note=cleanText(b.note??'',1500);if(note===null||typeof b.version!=='string'||b.version.length>64||!Number.isFinite(Date.parse(b.version)))return bad();
   return okRows(await sql`UPDATE public.lucber_project_briefs SET status='reviewed',admin_note=${note},reviewed_at=now() WHERE project_id=${project}::bigint AND submitted_at=${b.version}::timestamptz RETURNING project_id`,'La ficha cambió; actualizá antes de revisarla.');
  }
  if(action==='report'){
   const source=cleanText(b.source,120,2),notes=cleanText(b.notes??'',2000),cur=currency(b.spend_currency),spend=b.spend_cents===null?null:cents(b.spend_cents,true),reach=metric(b.reach),impressions=metric(b.impressions),interactions=metric(b.interactions),clicks=metric(b.clicks),leads=metric(b.leads);
   if(!validDate(b.month)||!b.month.endsWith('-01')||!channels.includes(b.channel as typeof channels[number])||!source||notes===null||!cur||(b.spend_cents!==null&&spend===null)||[reach,impressions,interactions,clicks,leads].includes(undefined)||typeof b.visible!=='boolean')return bad();
   return okRows(await sql`INSERT INTO public.lucber_project_reports(project_id,month,channel,source,reach,impressions,interactions,clicks,leads,spend_cents,spend_currency,notes,visible) SELECT p.id,${b.month}::date,${String(b.channel)},${source},${reach},${impressions},${interactions},${clicks},${leads},${spend},${cur},${notes},${b.visible} FROM public.lucber_client_projects p WHERE p.id=${project}::bigint ON CONFLICT(project_id,month,channel) DO UPDATE SET source=excluded.source,reach=excluded.reach,impressions=excluded.impressions,interactions=excluded.interactions,clicks=excluded.clicks,leads=excluded.leads,spend_cents=excluded.spend_cents,spend_currency=excluded.spend_currency,notes=excluded.notes,visible=excluded.visible,updated_at=now() RETURNING id`);
  }
  if(action==='report-visibility'){
   if(!isId(b.id)||typeof b.visible!=='boolean')return bad();
   return okRows(await sql`UPDATE public.lucber_project_reports SET visible=${b.visible},updated_at=now() WHERE id=${b.id}::bigint AND project_id=${project}::bigint RETURNING id`);
  }
  return bad('Operación inválida.');
 }catch{return fail();}
}

