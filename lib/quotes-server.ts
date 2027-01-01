import {randomUUID} from 'node:crypto';
import {adminSession} from './admin-auth';
import {portalIdentity} from './portal-server';
import {database} from './metrics-server';
import {json,readBody,validOrigin} from './chat-server';
import {isId,cleanText} from './portal-shared';
import {validDate} from './commercial-shared';
import {todayAR} from './operations-shared';
import {mpEnabled,mpSeller,mpRequest,allowedCheckout,amountText,mpCents,verifyOrder,signatureValid} from './mp-server';
import {ppEnabled,ppReady} from './paypal-api';
import {startPayPal,refreshPayPal} from './paypal-server';
import {getExchangeRate} from './exchange-rate';
import {internationalUSDCents} from './currency';
const bad=(error='Revisá los datos ingresados.')=>json({error},400);
const conflict=(error='El presupuesto o pago cambió. Actualizá y volvé a intentar.')=>json({error},409);
const unavailable=()=>json({error:'No pudimos realizar la operación. Reintentá.'},503);
async function user(admin:boolean){return admin?adminSession():portalIdentity()}
async function allowed(project:string,email:string,admin:boolean){return (await database()`SELECT id FROM public.lucber_client_projects WHERE id=${project}::bigint AND (${admin} OR (active AND client_email=${email}))`).length>0}
const cents=(v:unknown)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=100&&v<=100000000000;
const validOrderId=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9_-]{5,80}$/.test(v);
export async function quotesGET(r:Request,admin:boolean){
 const u=await user(admin);if(!u)return json({error:'Iniciá sesión.'},401);
 const project=new URL(r.url).searchParams.get('project');if(!isId(project))return bad();
 try{if(!await allowed(project,u.email,admin))return json({error:'Proyecto no disponible.'},404);
 const sql=database();
 const [quotes,charges,settings]=await Promise.all([
 sql`SELECT q.id::text,q.title,q.scope,q.amount_cents::text,q.first_cents::text,q.expires_on::text,q.first_due::text,q.second_due::text,q.status,q.created_at,q.decided_at FROM public.lucber_project_quotes q JOIN public.lucber_client_projects p ON p.id=q.project_id WHERE p.id=${project}::bigint AND (${admin} OR (p.active AND p.client_email=${u.email})) ORDER BY q.id DESC LIMIT 100`,
 sql`SELECT c.id::text,c.quote_id::text,c.quote_part,c.title,c.amount_cents::text,c.due_on::text,coalesce((SELECT sum(amount_cents) FROM public.lucber_project_payments WHERE charge_id=c.id AND voided_at IS NULL),0)::text AS paid_cents,t.status AS transfer_status,t.id::text AS transfer_id,t.reference AS transfer_reference,r.filename AS receipt_filename,r.size_bytes AS receipt_size,m.order_id AS mp_order_id,m.state AS mp_state,m.provider_status AS mp_status,pp.state AS paypal_state,pp.provider_status AS paypal_status,pp.order_id AS paypal_order_id,pp.amount_usd_cents::text AS paypal_usd_cents,pp.capture_id AS paypal_capture_id,CASE WHEN ${admin} THEN pp.fee_usd_cents::text END AS paypal_fee_cents,CASE WHEN ${admin} THEN pp.net_usd_cents::text END AS paypal_net_cents FROM public.lucber_project_charges c JOIN public.lucber_client_projects p ON p.id=c.project_id LEFT JOIN LATERAL (SELECT id,status,reference FROM public.lucber_transfer_reports WHERE charge_id=c.id ORDER BY id DESC LIMIT 1)t ON true LEFT JOIN public.lucber_transfer_receipts r ON r.report_id=t.id LEFT JOIN LATERAL(SELECT order_id,state,provider_status FROM public.lucber_mp_orders WHERE charge_id=c.id ORDER BY created_at DESC LIMIT 1)m ON true LEFT JOIN LATERAL(SELECT state,provider_status,order_id,amount_usd_cents,capture_id,fee_usd_cents,net_usd_cents FROM public.lucber_paypal_orders WHERE charge_id=c.id AND mode='live' ORDER BY created_at DESC LIMIT 1)pp ON true WHERE p.id=${project}::bigint AND c.quote_id IS NOT NULL AND (${admin} OR (p.active AND p.client_email=${u.email})) ORDER BY c.quote_id DESC,c.quote_part`,
 sql`SELECT account_code,holder FROM public.lucber_transfer_settings WHERE id=1 AND (${admin} OR EXISTS(SELECT 1 FROM public.lucber_project_quotes q JOIN public.lucber_client_projects p ON q.project_id=p.id WHERE p.id=${project}::bigint AND p.active AND p.client_email=${u.email} AND q.status='accepted'))`
 ]);
 const pp=ppEnabled(),rate=pp?await getExchangeRate().catch(()=>null):null;
 const enriched=charges.map(c=>({...c,paypal_offer_cents:rate?internationalUSDCents(Number(c.amount_cents)/100,rate):null}));
 return json({quotes,charges:enriched,transfer:settings[0]||null,mpEnabled:mpEnabled(),paypalEnabled:pp,paypalSandbox:admin&&ppReady('sandbox')});
 }catch{return unavailable()}
}
export async function quotesPOST(r:Request,admin:boolean){
 if(!validOrigin(r)||r.headers.get('sec-fetch-site')==='cross-site')return json({error:'Solicitud no permitida.'},403);
 const u=await user(admin);if(!u)return json({error:'Iniciá sesión.'},401);
 const b=await readBody(r);if(!b||!isId(b.project))return bad();
 const project=b.project,action=b.action,sql=database();
 try{
 if(!await allowed(project,u.email,admin))return json({error:'Proyecto no disponible.'},404);
 if(action==='send'&&admin){
  const title=cleanText(b.title,120,2),scope=cleanText(b.scope,4000,3);
  if(!title||!scope||!cents(b.amount_cents)||!cents(b.first_cents)||Number(b.first_cents)>Number(b.amount_cents)||!validDate(b.expires_on)||b.expires_on<todayAR()||!validDate(b.first_due)||(b.first_cents!==b.amount_cents&&(!validDate(b.second_due)||b.second_due<b.first_due||Number(b.amount_cents)-Number(b.first_cents)<100)))return bad();
  const rows=await sql`INSERT INTO public.lucber_project_quotes(project_id,title,scope,amount_cents,first_cents,expires_on,first_due,second_due) SELECT p.id,${title},${scope},${Number(b.amount_cents)},${Number(b.first_cents)},${b.expires_on}::date,${b.first_due}::date,${b.first_cents===b.amount_cents?null:String(b.second_due)}::date FROM public.lucber_client_projects p WHERE p.id=${project}::bigint AND p.active RETURNING id::text`;
  return rows.length?json({ok:true}):conflict('Habilitá el proyecto antes de enviar el presupuesto.');
 }
 if(action==='withdraw'&&admin&&isId(b.id)){
  const rows=await sql`UPDATE public.lucber_project_quotes SET status='withdrawn',decided_at=now() WHERE id=${b.id}::bigint AND project_id=${project}::bigint AND status='sent' RETURNING id`;
  return rows.length?json({ok:true}):conflict();
 }
 if((action==='accept'||action==='decline')&&!admin&&isId(b.id)){
  if(action==='decline'){
   const rows=await sql`UPDATE public.lucber_project_quotes q SET status='declined',decided_at=now() FROM public.lucber_client_projects p WHERE q.id=${b.id}::bigint AND q.project_id=${project}::bigint AND p.id=q.project_id AND p.active AND p.client_email=${u.email} AND q.status='sent' RETURNING q.id`;return rows.length?json({ok:true}):conflict();
  }
  const rows=await sql`WITH accepted AS (UPDATE public.lucber_project_quotes q SET status='accepted',decided_at=now() FROM public.lucber_client_projects p WHERE q.id=${b.id}::bigint AND q.project_id=${project}::bigint AND p.id=q.project_id AND p.active AND p.client_email=${u.email} AND q.status='sent' AND q.expires_on>=(now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date RETURNING q.*)
  INSERT INTO public.lucber_project_charges(project_id,title,currency,amount_cents,due_on,notes,quote_id,quote_part)
  SELECT project_id,left(title,100)||CASE WHEN first_cents=amount_cents THEN ' · Pago único' ELSE ' · Anticipo' END,'ARS',first_cents,first_due,'Presupuesto aceptado',id,1 FROM accepted
  UNION ALL SELECT project_id,left(title,100)||' · Saldo','ARS',amount_cents-first_cents,second_due,'Presupuesto aceptado',id,2 FROM accepted WHERE amount_cents>first_cents RETURNING id`;
  return rows.length?json({ok:true}):conflict('El presupuesto ya cambió o venció.');
 }
 if(!isId(b.charge))return bad();
 const charge=b.charge;
 const owned=await sql`SELECT c.id::text,c.title,c.amount_cents::text,p.client_email FROM public.lucber_project_charges c JOIN public.lucber_project_quotes q ON q.id=c.quote_id JOIN public.lucber_client_projects p ON p.id=c.project_id WHERE c.id=${charge}::bigint AND p.id=${project}::bigint AND q.status='accepted' AND c.cancelled_at IS NULL AND (${admin} OR (p.active AND p.client_email=${u.email}))`;
 if(!owned.length)return json({error:'Concepto no disponible.'},404);
 const lock=sql`SELECT pg_advisory_xact_lock(hashtextextended('lucber-charge:'||${charge},0))`;
 if(action==='checkout-paypal'&&!admin)return await startPayPal(project,charge,u.email,b.usd_cents);
 if(action==='refresh-paypal')return await refreshPayPal(charge,!admin&&b.approved_return===true);
 if(action==='transfer'&&!admin)return bad('Adjuntá el comprobante desde el formulario de transferencia.');
 if((action==='verify-transfer'||action==='reject-transfer')&&admin&&isId(b.id)){
  const status=action==='verify-transfer'?'verified':'rejected';
  if(status==='rejected'){const [,rows]=await sql.transaction([lock,sql`UPDATE public.lucber_transfer_reports SET status='rejected',reviewed_at=now() WHERE id=${b.id}::bigint AND charge_id=${charge}::bigint AND status='pending' RETURNING id`]);return rows.length?json({ok:true}):conflict();}
  const [,rows]=await sql.transaction([lock,sql`WITH eligible AS (SELECT t.id,t.charge_id,t.amount_cents,t.reference FROM public.lucber_transfer_reports t JOIN public.lucber_project_charges c ON c.id=t.charge_id WHERE t.id=${b.id}::bigint AND c.id=${charge}::bigint AND c.project_id=${project}::bigint AND c.cancelled_at IS NULL AND t.status='pending' AND t.amount_cents=c.amount_cents AND NOT EXISTS (SELECT 1 FROM public.lucber_project_payments WHERE charge_id=c.id AND voided_at IS NULL) AND NOT EXISTS(SELECT 1 FROM public.lucber_mp_orders WHERE charge_id=c.id AND state IN ('creating','open','paid','review')) AND NOT EXISTS(SELECT 1 FROM public.lucber_paypal_orders WHERE charge_id=c.id AND state IN ('creating','open','pending','paid','review'))), paid AS(INSERT INTO public.lucber_project_payments(charge_id,amount_cents,paid_on,reference) SELECT charge_id,amount_cents,(now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date,left('Transferencia: '||reference,180) FROM eligible RETURNING id,charge_id) UPDATE public.lucber_transfer_reports t SET status='verified',reviewed_at=now(),payment_id=paid.id FROM paid WHERE t.id=${b.id}::bigint AND t.charge_id=paid.charge_id RETURNING t.id`]);
  return rows.length?json({ok:true}):conflict();
 }
 if(action==='refresh-mp'){
  const rows=await sql`SELECT order_id FROM public.lucber_mp_orders WHERE charge_id=${charge}::bigint AND order_id IS NOT NULL ORDER BY created_at DESC LIMIT 1`;if(!rows[0])return conflict('Todavía no hay un pago de Mercado Pago.');await reconcile(String(rows[0].order_id));return json({ok:true});
 }
 if(action==='checkout'&&!admin){
  if(!mpEnabled())return json({error:'Mercado Pago todavía no está habilitado.'},503);
  const id=randomUUID();
  const [,existing,created]=await sql.transaction([lock,sql`SELECT id::text,order_id,checkout_url,state,amount_cents::text,seller_id FROM public.lucber_mp_orders WHERE charge_id=${charge}::bigint AND state IN ('creating','open','paid','review')`,sql`INSERT INTO public.lucber_mp_orders(id,charge_id,amount_cents,seller_id) SELECT ${id}::uuid,c.id,c.amount_cents,${mpSeller()} FROM public.lucber_project_charges c JOIN public.lucber_client_projects p ON p.id=c.project_id WHERE c.id=${charge}::bigint AND p.id=${project}::bigint AND p.active AND p.client_email=${u.email} AND c.cancelled_at IS NULL AND NOT EXISTS(SELECT 1 FROM public.lucber_project_payments WHERE charge_id=c.id AND voided_at IS NULL) AND NOT EXISTS(SELECT 1 FROM public.lucber_transfer_reports WHERE charge_id=c.id AND status='pending') AND NOT EXISTS(SELECT 1 FROM public.lucber_mp_orders WHERE charge_id=c.id AND state IN ('creating','open','paid','review')) AND NOT EXISTS(SELECT 1 FROM public.lucber_paypal_orders WHERE charge_id=c.id AND state IN ('creating','open','pending','paid','review')) RETURNING id::text,order_id,checkout_url,state,amount_cents::text,seller_id`]);
  const local=(existing[0]||created[0]) as {id:string;order_id:string|null;checkout_url:string|null;state:string;amount_cents:string;seller_id:string}|undefined;
  if(!local||local.seller_id!==mpSeller()||!['creating','open'].includes(local.state))return conflict('Existe un pago o una revisión pendiente.');
  if(local.order_id&&(local.checkout_url||local.state!=='creating')){await reconcile(local.order_id);const rows=await sql`SELECT state,checkout_url,provider_status FROM public.lucber_mp_orders WHERE id=${local.id}::uuid`;if(rows[0]?.state!=='open'||!/^created(?::created)?$/.test(String(rows[0].provider_status)))return conflict('El estado del cobro se actualizó. Volvé a cargar la página.');if(allowedCheckout(rows[0].checkout_url))return json({url:rows[0].checkout_url});return conflict();}
  const amount=amountText(local.amount_cents),back='https://www.lucberdigital.com/clientes/?pago=mp&proyecto='+project+'&cobro='+charge;
  const order=await mpRequest('/v1/orders',{method:'POST',headers:{'X-Idempotency-Key':local.id},body:JSON.stringify({type:'online',processing_mode:'manual',total_amount:amount,external_reference:'lucber-'+local.id,payer:{email:u.email},items:[{title:String(owned[0].title).slice(0,100),unit_price:amount,quantity:1}],expiration_time:'P1D',config:{statement_descriptor:'LUCBERDIGITAL',online:{success_url:back,failure_url:back,pending_url:back,auto_return:'all',retries:{allowed:false}}}})});
  if(!verifyOrder(order,local)||!validOrderId(order.id)||!allowedCheckout(order.checkout_url)){await sql`UPDATE public.lucber_mp_orders SET state='review',provider_status='Datos de orden inesperados',updated_at=now() WHERE id=${local.id}::uuid AND state='creating'`;return conflict('La orden requiere revisión. No hagas otro pago.');}
  const rows=await sql`UPDATE public.lucber_mp_orders SET order_id=${order.id},checkout_url=${String(order.checkout_url)},state='open',provider_status=${String(order.status||'created')},updated_at=now() WHERE id=${local.id}::uuid AND state='creating' RETURNING checkout_url`;
  if(!rows.length){const latest=await sql`SELECT state,checkout_url,provider_status FROM public.lucber_mp_orders WHERE id=${local.id}::uuid`;if(latest[0]?.state==='open'&&/^created(?::created)?$/.test(String(latest[0].provider_status))&&allowedCheckout(latest[0].checkout_url))return json({url:latest[0].checkout_url});return conflict();}
  return json({url:rows[0].checkout_url});
 }
 return bad('Operación no permitida.');
 }catch{return unavailable()}
}
async function reconcile(orderId:string){
 if(!validOrderId(orderId))throw Error('bad_order');
 const sql=database(),order=await mpRequest('/v1/orders/'+encodeURIComponent(orderId));
 const ref=String(order.external_reference||'');if(!/^lucber-[0-9a-f-]{36}$/.test(ref))return;
 const id=ref.slice(7);
 const rows=await sql`SELECT id::text,charge_id::text,order_id,seller_id,amount_cents::text FROM public.lucber_mp_orders WHERE id=${id}::uuid`;
 const local=rows[0] as {id:string;charge_id:string;order_id:string|null;seller_id:string;amount_cents:string}|undefined;if(!local)return;
 if(order.id!==orderId||!verifyOrder(order,local))throw Error('mismatch');
 const state=String(order.status),detail=String(order.status_detail||''),updated=String(order.last_updated_date||order.created_date||'');
 if(!Number.isFinite(Date.parse(updated)))throw Error('invalid_timestamp');
 const checkoutUrl=allowedCheckout(order.checkout_url)?String(order.checkout_url):null;
 const paid=state==='processed'&&detail==='accredited'&&mpCents(order.total_paid_amount)===Number(local.amount_cents);
 const terminal=['canceled','expired','failed'].includes(state)&&mpCents(order.total_paid_amount)===0;
 const needsReview=['refunded','charged_back'].includes(state)||state==='processed'&&!paid;
 const lock=sql`SELECT pg_advisory_xact_lock(hashtextextended('lucber-charge:'||${local.charge_id},0))`;
 if(paid){
  await sql.transaction([lock,sql`WITH eligible AS(SELECT m.id,m.charge_id,m.amount_cents FROM public.lucber_mp_orders m JOIN public.lucber_project_charges c ON c.id=m.charge_id WHERE m.id=${id}::uuid AND m.payment_id IS NULL AND (m.provider_updated_at IS NULL OR m.provider_updated_at<=${updated}::timestamptz) AND c.cancelled_at IS NULL AND c.amount_cents=m.amount_cents AND NOT EXISTS(SELECT 1 FROM public.lucber_project_payments WHERE charge_id=c.id AND voided_at IS NULL) AND NOT EXISTS(SELECT 1 FROM public.lucber_transfer_reports WHERE charge_id=c.id AND status='pending') AND NOT EXISTS(SELECT 1 FROM public.lucber_paypal_orders WHERE charge_id=c.id AND state IN ('creating','open','pending','paid','review'))), inserted AS(INSERT INTO public.lucber_project_payments(charge_id,amount_cents,paid_on,reference) SELECT charge_id,amount_cents,(now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date,${'Mercado Pago: '+orderId} FROM eligible RETURNING id,charge_id) UPDATE public.lucber_mp_orders m SET payment_id=i.id,state='paid',order_id=${orderId},provider_status='accredited',provider_updated_at=${updated}::timestamptz,updated_at=now() FROM inserted i WHERE m.id=${id}::uuid AND m.charge_id=i.charge_id`,sql`UPDATE public.lucber_mp_orders SET state='review',order_id=${orderId},provider_status='Pago acreditado; requiere conciliación',provider_updated_at=${updated}::timestamptz,updated_at=now() WHERE id=${id}::uuid AND payment_id IS NULL AND (provider_updated_at IS NULL OR provider_updated_at<=${updated}::timestamptz)`]);return;
 }
 // A provider refund or chargeback is not a new collection. Keep the ledger history and put it into review.
 await sql.transaction([lock,sql`UPDATE public.lucber_mp_orders SET state=CASE WHEN ${needsReview} THEN 'review' WHEN payment_id IS NOT NULL THEN 'review' WHEN ${terminal} THEN 'terminal' WHEN state='review' THEN 'review' WHEN state='creating' AND ${state}='created' AND checkout_url IS NULL AND ${checkoutUrl}::text IS NULL THEN 'creating' ELSE 'open' END,order_id=${orderId},checkout_url=coalesce(checkout_url,${checkoutUrl}::text),provider_status=${state+':'+detail},provider_updated_at=${updated}::timestamptz,updated_at=now() WHERE id=${id}::uuid AND (provider_updated_at IS NULL OR provider_updated_at<${updated}::timestamptz)`]);
}
export async function mpWebhook(r:Request){
 const id=new URL(r.url).searchParams.get('data.id');
 if(!id||!signatureValid(r,id))return json({error:'Firma inválida.'},401);
 try{await reconcile(id);return json({ok:true})}catch(e){
  if(e instanceof Error&&e.message==='mp_request_404'){
   // A signed simulator event can point to a nonexistent resource. Do not acknowledge missing known/creating orders.
   try{const rows=await database()`SELECT 1 FROM public.lucber_mp_orders WHERE order_id=${id} OR state='creating' LIMIT 1`;if(!rows.length)return json({ok:true});}catch{}
  }
  return unavailable();
 }
}

