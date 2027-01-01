import {randomUUID} from 'node:crypto';
import {database} from './metrics-server';
import {getExchangeRate} from './exchange-rate';
import {internationalMarkup,internationalUSDCents} from './currency';
import {json,readBody,validOrigin} from './chat-server';
import {adminSession} from './admin-auth';
import {ppAmount,ppCheckout,ppConfig,ppEnabled,ppReady,ppRequest,ppVerifyOrder,ppCaptureResult,ppVerifyWebhook,ppId,obj,list,PayPalRequestError,type PayPalMode} from './paypal-api';
import {sendMail,panelLink} from './notifications';
type Local={id:string;mode:PayPalMode;charge_id:string|null;amount_ars_cents:string|null;amount_usd_cents:string;merchant_id:string;capture_key:string;order_id:string|null;checkout_url:string|null;state:string;provider_status:string;capture_id:string|null;gross_usd_cents:string|null;fee_usd_cents:string|null;net_usd_cents:string|null;payment_id:string|null};
const bad=(message='Revisá los datos de pago.')=>json({error:message},400);
const conflict=(message='Hay otra operación pendiente o cambió el importe. Actualizá el presupuesto.')=>json({error:message},409);
const fail=()=>json({error:'PayPal no respondió o la operación requiere revisión. No repitas el pago sin comprobar el estado.'},503);
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v);
const site='https://www.lucberdigital.com';
async function find(mode:PayPalMode,id:string){return (await database()`SELECT * FROM public.lucber_paypal_orders WHERE mode=${mode} AND id=${id}::uuid`)[0] as Local|undefined}
function lockKey(local:Local){return local.charge_id?'lucber-charge:'+local.charge_id:'lucber-paypal-test:'+local.id}
async function makeOrder(local:Local,returnUrl:string,cancelUrl=returnUrl){
 const mode=local.mode;if(!['creating','open'].includes(local.state)||local.merchant_id!==ppConfig(mode).merchant)throw Error('paypal_state');
 if(local.order_id&&ppCheckout(local.checkout_url,mode))return local.checkout_url;
 // A retained local UUID makes provider creation idempotent after a network error.
 const order=await ppRequest(mode,'/v2/checkout/orders',{method:'POST',headers:{'PayPal-Request-Id':local.id,Prefer:'return=representation'},body:JSON.stringify({intent:'CAPTURE',purchase_units:[{reference_id:local.id,custom_id:'lucber-'+local.id,description:mode==='sandbox'?'Lucber Digital · pago ficticio':'Lucber Digital · servicio acordado',amount:{currency_code:'USD',value:ppAmount(local.amount_usd_cents)},payee:{merchant_id:local.merchant_id}}],payment_source:{paypal:{experience_context:{brand_name:'Lucber Digital',shipping_preference:'NO_SHIPPING',user_action:'PAY_NOW',return_url:returnUrl,cancel_url:cancelUrl}}}})});
 const href=list(order.links).find(l=>l.rel==='payer-action'||l.rel==='approve')?.href;
 if(!ppVerifyOrder(order,local)||!ppCheckout(href,mode)){await database()`UPDATE public.lucber_paypal_orders SET state='review',provider_status='ORDER_MISMATCH',updated_at=now() WHERE id=${local.id}::uuid AND state='creating'`;throw Error('paypal_order_mismatch')}
 const rows=await database()`UPDATE public.lucber_paypal_orders SET order_id=${String(order.id)},checkout_url=${String(href)},state='open',provider_status=${String(order.status||'CREATED')},updated_at=now() WHERE id=${local.id}::uuid AND state='creating' RETURNING checkout_url`;
 const latest=rows[0]?.checkout_url||(await find(mode,local.id))?.checkout_url;
 if(!ppCheckout(latest,mode))throw Error('paypal_checkout_invalid');return String(latest);
}
export async function startPayPal(project:string,charge:string,email:string,expected:unknown){
 if(!ppEnabled())return fail();
 const sql=database(),merchant=ppConfig('live').merchant;
 let local=(await sql`SELECT x.* FROM public.lucber_paypal_orders x JOIN public.lucber_project_charges c ON c.id=x.charge_id JOIN public.lucber_client_projects p ON p.id=c.project_id WHERE x.mode='live' AND x.charge_id=${charge}::bigint AND p.id=${project}::bigint AND p.active AND p.client_email=${email} AND x.state IN ('creating','open','pending','paid','review')`)[0] as Local|undefined;
 if(!local){
  const rate=await getExchangeRate(),owned=await sql`SELECT c.amount_cents::text FROM public.lucber_project_charges c JOIN public.lucber_project_quotes q ON q.id=c.quote_id JOIN public.lucber_client_projects p ON p.id=c.project_id WHERE c.id=${charge}::bigint AND p.id=${project}::bigint AND p.active AND p.client_email=${email} AND q.status='accepted' AND c.cancelled_at IS NULL AND c.currency='ARS'`;
  if(!owned.length)return conflict();
  const ars=Number(owned[0].amount_cents),usd=internationalUSDCents(ars/100,rate);
  if(usd<1||!Number.isSafeInteger(usd)||expected!==usd)return conflict('La cotización en USD cambió. Actualizá para confirmar el importe vigente.');
  const [,,rows]=await sql.transaction([sql`SELECT pg_advisory_xact_lock(hashtextextended('lucber-charge:'||${charge},0))`,sql`SELECT 1 FROM public.lucber_project_charges WHERE id=${charge}::bigint`,sql`INSERT INTO public.lucber_paypal_orders(id,mode,charge_id,amount_ars_cents,amount_usd_cents,exchange_rate,markup_pct,rate_at,merchant_id,capture_key)
  SELECT ${randomUUID()}::uuid,'live',c.id,c.amount_cents,${usd},${rate.rate},${internationalMarkup(rate)},${rate.updatedAt}::timestamptz,${merchant},${randomUUID()}::uuid FROM public.lucber_project_charges c JOIN public.lucber_project_quotes q ON q.id=c.quote_id JOIN public.lucber_client_projects p ON p.id=c.project_id
  WHERE c.id=${charge}::bigint AND p.id=${project}::bigint AND p.active AND p.client_email=${email} AND q.status='accepted' AND c.cancelled_at IS NULL AND c.currency='ARS' AND c.amount_cents=${ars}
   AND NOT EXISTS(SELECT 1 FROM public.lucber_project_payments WHERE charge_id=c.id AND voided_at IS NULL)
   AND NOT EXISTS(SELECT 1 FROM public.lucber_transfer_reports WHERE charge_id=c.id AND status='pending')
   AND NOT EXISTS(SELECT 1 FROM public.lucber_mp_orders WHERE charge_id=c.id AND state IN ('creating','open','paid','review'))
   AND NOT EXISTS(SELECT 1 FROM public.lucber_paypal_orders WHERE charge_id=c.id AND state IN ('creating','open','pending','paid','review')) RETURNING *`]);
  local=rows[0] as Local|undefined;
 }
 if(!local||!['creating','open'].includes(local.state)||Number(local.amount_usd_cents)!==expected||local.merchant_id!==merchant)return conflict();
 if(local.order_id){await reconcilePayPal('live',local.order_id,false);local=await find('live',local.id);if(!local||!['creating','open'].includes(local.state))return conflict('El pago ya cambió de estado. Actualizá el presupuesto.');}
 const back=site+'/clientes/?pago=paypal&proyecto='+project+'&cobro='+charge;
 return json({url:await makeOrder(local,back,back+'&resultado=cancelado')});
}
export async function refreshPayPal(charge:string,captureApproved=false){
 const rows=await database()`SELECT order_id FROM public.lucber_paypal_orders WHERE charge_id=${charge}::bigint AND mode='live' AND order_id IS NOT NULL ORDER BY created_at DESC LIMIT 1`;
 if(!rows.length)return conflict('Todavía no hay una orden de PayPal.');
 await reconcilePayPal('live',String(rows[0].order_id),captureApproved);return json({ok:true});
}
async function review(local:Local,status:string){
 const sql=database();
 const [,rows]=await sql.transaction([sql`SELECT pg_advisory_xact_lock(hashtextextended(${lockKey(local)},0))`,sql`UPDATE public.lucber_paypal_orders SET state='review',provider_status=${status},updated_at=now() WHERE id=${local.id}::uuid AND (state<>'review' OR provider_status<>${status}) RETURNING id`]);
 if(rows.length)await notify(local,'review');
}
async function notify(local:Local,state:string){
 if(local.mode!=='live')return;
 await sendMail('Lucber Digital · PayPal '+({paid:'aprobado',pending:'pendiente',terminal:'no completado',review:'requiere revisión'}[state]||state),'Una operación de PayPal cambió de estado. Consultá el proyecto, el importe y la referencia en el CRM privado.\n'+panelLink(),'paypal-'+local.id+'-'+state);
}
export async function reconcilePayPal(mode:PayPalMode,orderId:string,captureApproved:boolean){
 if(!ppId(orderId))throw Error('paypal_bad_order');
 const sql=database();
 let local=(await sql`SELECT * FROM public.lucber_paypal_orders WHERE mode=${mode} AND order_id=${orderId}`)[0] as Local|undefined;if(!local)return;
 let order=await ppRequest(mode,'/v2/checkout/orders/'+orderId);
 if(!ppVerifyOrder(order,local)){await review(local,'ORDER_MISMATCH');throw Error('paypal_order_mismatch')}
 let result=ppCaptureResult(order,Number(local.amount_usd_cents));
 const sandboxDeclined=mode==='sandbox'&&local.provider_status==='INSTRUMENT_DECLINED';
 if(captureApproved&&!sandboxDeclined&&order.status==='APPROVED'&&result.state==='open'&&['creating','open'].includes(local.state)){
  // Capture can occur via the return page or a verified approval webhook.
  // Both use the same UUID, and the final ledger update is locked per charge.
  try{const captured=await ppRequest(mode,'/v2/checkout/orders/'+orderId+'/capture',{method:'POST',headers:{'PayPal-Request-Id':local.capture_key,Prefer:'return=representation'},body:'{}'});if(ppVerifyOrder(captured,local))order=captured;else order=await ppRequest(mode,'/v2/checkout/orders/'+orderId);}
  catch(e){
   if(e instanceof PayPalRequestError)console.warn('paypal_capture_rejected',{mode,httpStatus:e.status,issue:e.issue,debugId:e.debugId});
   order=await ppRequest(mode,'/v2/checkout/orders/'+orderId);
   if(order.status==='APPROVED'&&ppCaptureResult(order,Number(local.amount_usd_cents)).state==='open'){
    if(e instanceof PayPalRequestError&&e.issue==='INSTRUMENT_DECLINED'&&ppVerifyOrder(order,local)){
     // The provider declined the funding instrument; the order still exists, so prevent duplicate collection.
     const [,changed]=await sql.transaction([sql`SELECT pg_advisory_xact_lock(hashtextextended(${lockKey(local)},0))`,sql`UPDATE public.lucber_paypal_orders SET state='open',provider_status='INSTRUMENT_DECLINED',updated_at=now() WHERE id=${local.id}::uuid AND state IN ('creating','open') AND provider_status<>'INSTRUMENT_DECLINED' RETURNING id`]);
     if(changed.length)await notify(local,'terminal');return;
    }
    // A confirmed permanent/business-validation rejection must not become an automatic capture loop.
    // Keep the charge blocked for review; an approval is not proof of payment.
    if(e instanceof PayPalRequestError&&(e.status===422||e.status===403)&&ppVerifyOrder(order,local)){
     const [,changed]=await sql.transaction([sql`SELECT pg_advisory_xact_lock(hashtextextended(${lockKey(local)},0))`,sql`UPDATE public.lucber_paypal_orders SET state='review',provider_status=${e.issue},updated_at=now() WHERE id=${local.id}::uuid AND state IN ('creating','open') AND payment_id IS NULL RETURNING id`]);
     if(changed.length)await notify(local,'review');return;
    }
    throw e instanceof PayPalRequestError?e:Error('paypal_capture_pending_retry');
   }
  }
  if(!ppVerifyOrder(order,local)){await review(local,'CAPTURE_ORDER_MISMATCH');throw Error('paypal_order_mismatch')}
  result=ppCaptureResult(order,Number(local.amount_usd_cents));
 }
 const lock=sql`SELECT pg_advisory_xact_lock(hashtextextended(${lockKey(local)},0))`,{state,status,capture,gross,fee,net}=result;
 // A read-only refresh of the still-approved declined order must not hide the funding failure.
 if(state==='open'&&local.provider_status==='INSTRUMENT_DECLINED'&&(!captureApproved||sandboxDeclined))return;
 if(state==='paid'&&mode==='live'){
  const [,paid,reviewed]=await sql.transaction([lock,sql`WITH eligible AS (
   SELECT x.id,x.charge_id,x.amount_ars_cents FROM public.lucber_paypal_orders x JOIN public.lucber_project_charges c ON c.id=x.charge_id
   WHERE x.id=${local.id}::uuid AND x.mode='live' AND x.payment_id IS NULL AND x.state IN ('creating','open','pending') AND c.cancelled_at IS NULL AND c.amount_cents=x.amount_ars_cents AND c.currency='ARS'
   AND NOT EXISTS(SELECT 1 FROM public.lucber_project_payments WHERE charge_id=c.id AND voided_at IS NULL)
   AND NOT EXISTS(SELECT 1 FROM public.lucber_transfer_reports WHERE charge_id=c.id AND status='pending')
   AND NOT EXISTS(SELECT 1 FROM public.lucber_mp_orders WHERE charge_id=c.id AND state IN ('creating','open','paid','review'))
  ), inserted AS(INSERT INTO public.lucber_project_payments(charge_id,amount_cents,paid_on,reference) SELECT charge_id,amount_ars_cents,(now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date,${'PayPal USD '+ppAmount(local.amount_usd_cents)+' · equivalente acordado ARS · '+capture} FROM eligible RETURNING id,charge_id)
  UPDATE public.lucber_paypal_orders x SET state='paid',provider_status=${status},capture_id=${capture},gross_usd_cents=${gross},fee_usd_cents=${fee},net_usd_cents=${net},payment_id=i.id,updated_at=now() FROM inserted i WHERE x.id=${local.id}::uuid AND x.charge_id=i.charge_id RETURNING x.id`,
  sql`UPDATE public.lucber_paypal_orders SET state='review',provider_status='CAPTURED_REQUIRES_RECONCILIATION',capture_id=${capture},gross_usd_cents=${gross},fee_usd_cents=${fee},net_usd_cents=${net},updated_at=now() WHERE id=${local.id}::uuid AND payment_id IS NULL AND state<>'review' RETURNING id`]);
  if(paid.length)await notify(local,'paid');else if(reviewed.length)await notify(local,'review');return;
 }
 // An older pending response cannot undo an already recorded or reviewed payment.
 if(local.state==='review')return;
 if(state==='review'){await review(local,status);return}
 const [,rows]=await sql.transaction([lock,sql`UPDATE public.lucber_paypal_orders SET state=${state},provider_status=${status},capture_id=coalesce(${capture}::text,capture_id),gross_usd_cents=coalesce(${gross}::bigint,gross_usd_cents),fee_usd_cents=coalesce(${fee}::bigint,fee_usd_cents),net_usd_cents=coalesce(${net}::bigint,net_usd_cents),updated_at=now() WHERE id=${local.id}::uuid AND state<>'review' AND (state IN ('creating','open') OR (state='pending' AND ${state}<>'open') OR (mode='sandbox' AND state='paid' AND ${state}='paid')) AND (state<>${state} OR provider_status<>${status}) RETURNING id`]);
 if(rows.length&&['pending','terminal'].includes(state))await notify(local,state);
}
const events=new Set(['CHECKOUT.ORDER.APPROVED','CHECKOUT.ORDER.COMPLETED','CHECKOUT.ORDER.DECLINED','CHECKOUT.ORDER.VOIDED','CHECKOUT.PAYMENT-APPROVAL.REVERSED','PAYMENT.CAPTURE.COMPLETED','PAYMENT.CAPTURE.PENDING','PAYMENT.CAPTURE.DENIED','PAYMENT.CAPTURE.DECLINED','PAYMENT.CAPTURE.REFUNDED','PAYMENT.CAPTURE.REVERSED']);
const rejectedCaptureEvents=new Set(['PAYMENT.CAPTURE.DENIED','PAYMENT.CAPTURE.DECLINED']);
// Extract an order identifier only; never request a URL supplied by the webhook.
function captureOrderId(mode:PayPalMode,resource:Record<string,unknown>){
 const related=obj(obj(resource.supplementary_data).related_ids);if(ppId(related.order_id))return related.order_id;
 const hosts=mode==='sandbox'?['api-m.sandbox.paypal.com','api.sandbox.paypal.com']:['api-m.paypal.com','api.paypal.com'];
 for(const link of list(resource.links))if(link.rel==='up'&&typeof link.href==='string')try{
  const url=new URL(link.href),id=url.pathname.match(/^\/v2\/checkout\/orders\/([A-Za-z0-9_-]{5,100})\/?$/)?.[1];
  if(url.protocol==='https:'&&hosts.includes(url.hostname)&&!url.username&&!url.password&&!url.port&&ppId(id))return id;
 }catch{}
 return undefined;
}
export async function paypalWebhook(r:Request,mode:PayPalMode){
 if(!ppReady(mode)){console.warn('paypal_webhook',{mode,stage:'configuration'});return fail()}
 const event=await readBody(r,100_000);if(!event||!ppId(event.id)||typeof event.event_type!=='string'){console.warn('paypal_webhook',{mode,stage:'invalid_body'});return bad()}
 let stage='signature';
 try{
  if(!await ppVerifyWebhook(mode,r,event)){console.warn('paypal_webhook',{mode,stage:'signature_invalid'});return json({error:'Firma inválida.'},401)}
  stage='reconciliation';
  const sql=database(),eventType=event.event_type;
  if(!events.has(eventType))return json({ok:true});
  if((await sql`SELECT 1 FROM public.lucber_paypal_events WHERE mode=${mode} AND event_id=${event.id}`).length)return json({ok:true});
  const resource=obj(event.resource),related=obj(obj(resource.supplementary_data).related_ids);
  let orderId=eventType.startsWith('CHECKOUT.')?resource.id:captureOrderId(mode,resource);
  if(eventType==='CHECKOUT.PAYMENT-APPROVAL.REVERSED')orderId=related.order_id||resource.id;
  const refund=eventType==='PAYMENT.CAPTURE.REFUNDED'||eventType==='PAYMENT.CAPTURE.REVERSED';
  if(refund){
   const capture=related.capture_id|| (eventType==='PAYMENT.CAPTURE.REVERSED'?resource.id:null) || list(resource.links).map(x=>typeof x.href==='string'?x.href.match(/\/v2\/payments\/captures\/([A-Za-z0-9_-]{5,100})$/)?.[1]:null).find(Boolean);
   const rows=await sql`SELECT * FROM public.lucber_paypal_orders WHERE mode=${mode} AND (order_id=${ppId(orderId)?orderId:null} OR capture_id=${ppId(capture)?capture:null})`;
   const local=rows[0] as Local|undefined;if(local){await review(local,eventType);orderId=local.order_id;}
  }else if(ppId(orderId)){
   // Read the current authenticated order, not the event's supplied amount.
   if(eventType==='CHECKOUT.PAYMENT-APPROVAL.REVERSED'){
    const local=(await sql`SELECT * FROM public.lucber_paypal_orders WHERE mode=${mode} AND order_id=${orderId}`)[0] as Local|undefined;
    if(local)await review(local,eventType);
   }else {
    await reconcilePayPal(mode,orderId,eventType==='CHECKOUT.ORDER.APPROVED');
    const local=(await sql`SELECT state,provider_status FROM public.lucber_paypal_orders WHERE mode=${mode} AND order_id=${orderId}`)[0];
    // PayPal may deliver an event before its order read is consistent. Retry rather than acknowledge a stale read.
    if(local&&['creating','open'].includes(String(local.state))&&!(eventType==='CHECKOUT.ORDER.APPROVED'&&local.provider_status==='INSTRUMENT_DECLINED')){
     if(eventType==='CHECKOUT.ORDER.DECLINED') {
      const x=(await sql`SELECT * FROM public.lucber_paypal_orders WHERE mode=${mode} AND order_id=${orderId}`)[0] as Local;
      await review(x,'ORDER_DECLINED_REQUIRES_REVIEW');
     }else if(rejectedCaptureEvents.has(eventType)){
      // A signed denial for an already failed attempt is conclusive enough to record the notification,
      // even when PayPal's order GET still shows APPROVED and contains no successful capture.
      // Never retry collection from a denial. Unknown failure stays blocked for manual review.
      if(local.provider_status!=='INSTRUMENT_DECLINED'){
       const x=(await sql`SELECT * FROM public.lucber_paypal_orders WHERE mode=${mode} AND order_id=${orderId}`)[0] as Local|undefined;
       if(x){const [,changed]=await sql.transaction([sql`SELECT pg_advisory_xact_lock(hashtextextended(${lockKey(x)},0))`,sql`UPDATE public.lucber_paypal_orders SET state='review',provider_status=${eventType+'_REQUIRES_REVIEW'},updated_at=now() WHERE id=${x.id}::uuid AND state IN ('creating','open') AND payment_id IS NULL RETURNING id`]);if(changed.length)await notify(x,'review')}
      }
     }else throw Error('paypal_waiting_provider_state');
    }
   }
  }
  stage='event_record';
  await sql`INSERT INTO public.lucber_paypal_events(mode,event_id,event_type,order_id) VALUES(${mode},${event.id},${eventType},${ppId(orderId)?orderId:null}) ON CONFLICT DO NOTHING`;
  console.info('paypal_webhook',{mode,stage:'recorded',eventType});
  return json({ok:true});
 }catch(e){console.warn('paypal_webhook',{mode,stage,...(e instanceof PayPalRequestError?{httpStatus:e.status,issue:e.issue,debugId:e.debugId}:{issue:e instanceof Error&&e.message==='paypal_waiting_provider_state'?'WAITING_PROVIDER_STATE':'UNEXPECTED'})});return fail()}
}
const testData=(x:Local)=>({id:x.id,order_id:x.order_id,checkout_url:x.checkout_url,state:x.state,status:x.provider_status,gross_usd_cents:x.gross_usd_cents,fee_usd_cents:x.fee_usd_cents,net_usd_cents:x.net_usd_cents});
export async function paypalTest(r:Request){
 if(!await adminSession())return json({error:'Iniciá sesión.'},401);
 if(r.method==='POST'&&(!validOrigin(r)||r.headers.get('sec-fetch-site')==='cross-site'))return json({error:'Solicitud no permitida.'},403);
 if(!ppReady('sandbox'))return json({error:'Faltan configurar las credenciales y webhook de Sandbox.'},503);
 try{
  const sql=database();
  if(r.method==='POST'){
   const body=await readBody(r);if(!body)return bad();
   if(body.action==='inspect-rejection'||body.action==='resend-rejection'){
    // Select only an authenticated provider event for a known Sandbox order; never a live or approval event.
    if(!ppId(body.event_id))return bad('Ingresá el ID del evento Sandbox.');
    const id=body.event_id,endpoint='/v1/notifications/webhooks-events/'+encodeURIComponent(id);
    const event=await ppRequest('sandbox',endpoint);
    if(event.id!==id||typeof event.event_type!=='string'||!rejectedCaptureEvents.has(event.event_type))return conflict('El evento no es una notificación de captura rechazada de Sandbox.');
    const orderId=captureOrderId('sandbox',obj(event.resource));if(!orderId)return conflict('PayPal no identificó una orden asociada al evento.');
    const local=(await sql`SELECT * FROM public.lucber_paypal_orders WHERE mode='sandbox' AND order_id=${orderId}`)[0] as Local|undefined;
    if(!local||local.mode!=='sandbox')return conflict('La notificación no corresponde a una prueba de Lucber Digital.');
    const order=await ppRequest('sandbox','/v2/checkout/orders/'+orderId);if(!ppVerifyOrder(order,local))return conflict('No se pudo verificar la orden asociada.');
    const received=(await sql`SELECT 1 FROM public.lucber_paypal_events WHERE mode='sandbox' AND event_id=${id}`).length>0;
    const result={eventId:id,eventType:event.event_type,orderId,status:local.provider_status,received};
    if(body.action==='inspect-rejection'||received)return json({...result,resent:false});
    await ppRequest('sandbox',endpoint+'/resend',{method:'POST',body:JSON.stringify({webhook_ids:[ppConfig('sandbox').webhook]})});
    return json({...result,resent:true});
   }
   if(body.action==='reconcile'||body.action==='resend'){
    // Only the latest Sandbox order, never a live charge. PayPal itself must confirm approval.
    const row=(await sql`SELECT id,order_id FROM public.lucber_paypal_orders WHERE mode='sandbox' AND order_id IS NOT NULL ORDER BY created_at DESC LIMIT 1`)[0];
    if(!row||!ppId(row.order_id))return conflict('No hay una prueba para consultar.');
    if(body.action==='resend'){
     const orderId=String(row.order_id);
     const received=await sql`SELECT event_id FROM public.lucber_paypal_events WHERE mode='sandbox' AND order_id=${orderId}`;
     const seen=new Set(received.map(x=>String(x.event_id)));
     const reported=await ppRequest('sandbox','/v1/notifications/webhooks-events?transaction_id='+encodeURIComponent(orderId));
     const missing=list(reported.events).find(e=>ppId(e.id)&&!seen.has(String(e.id))&&e.event_type==='CHECKOUT.ORDER.APPROVED'&&obj(e.resource).id===orderId);
     if(!missing)return conflict('No hay un evento de aprobación pendiente de reenvío.');
     await ppRequest('sandbox','/v1/notifications/webhooks-events/'+encodeURIComponent(String(missing.id))+'/resend',{method:'POST',body:JSON.stringify({webhook_ids:[ppConfig('sandbox').webhook]})});
    }else await reconcilePayPal('sandbox',row.order_id,true);
    const latest=await find('sandbox',String(row.id));return latest?json(testData(latest)):conflict();
   }
   if(body.action!==undefined)return bad();
   if((await sql`SELECT 1 FROM public.lucber_paypal_orders WHERE mode='sandbox' AND created_at>now()-interval '1 minute' LIMIT 1`).length)return conflict('Esperá un minuto para generar otra prueba.');
   const id=randomUUID(),rows=await sql`INSERT INTO public.lucber_paypal_orders(id,mode,amount_usd_cents,merchant_id,capture_key) VALUES(${id}::uuid,'sandbox',200,${ppConfig('sandbox').merchant},${randomUUID()}::uuid) RETURNING *`;
   const local=rows[0] as Local;await makeOrder(local,site+'/admin/');return json(testData((await find('sandbox',id))!));
  }
  const id=new URL(r.url).searchParams.get('id');if(!uuid(id))return bad();
  const local=await find('sandbox',id);if(!local)return json({error:'Prueba no disponible.'},404);
  // GET is status only; capture is performed by the signed sandbox approval webhook.
  return json(testData(local));
 }catch(e){return e instanceof PayPalRequestError?json({error:'Sandbox: PayPal informó '+e.issue+' (HTTP '+e.status+'). No se realizó un cobro real.'},502):fail()}
}
