import {adminSession} from '@/lib/admin-auth';
import {json} from '@/lib/chat-server';
import {ppConfig,ppEnabled,ppReady,ppRequest,ppId,ppVerifyOrder,ppCaptureResult,list,type PayPalMode} from '@/lib/paypal-api';
import {database} from '@/lib/metrics-server';

export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=45;

const expectedEvents=['CHECKOUT.ORDER.APPROVED','CHECKOUT.ORDER.COMPLETED','CHECKOUT.ORDER.DECLINED','CHECKOUT.ORDER.VOIDED','PAYMENT.CAPTURE.COMPLETED','PAYMENT.CAPTURE.DECLINED','PAYMENT.CAPTURE.DENIED','PAYMENT.CAPTURE.PENDING','PAYMENT.CAPTURE.REFUNDED','PAYMENT.CAPTURE.REVERSED'];

async function verify(mode:PayPalMode){
 if(!ppReady(mode))return {configured:false,connected:false,webhookMatches:false,eventsComplete:false};
 const config=ppConfig(mode);
 try{
  const hook=await ppRequest(mode,'/v1/notifications/webhooks/'+encodeURIComponent(config.webhook));
  const events=new Set(list(hook.event_types).map(x=>String(x.name)));
  const expectedUrl='https://www.lucberdigital.com/api/paypal/'+(mode==='live'?'webhook/':'sandbox-webhook/');
  return {configured:true,connected:true,webhookMatches:hook.id===config.webhook&&hook.url===expectedUrl,eventsComplete:events.has('*')||expectedEvents.every(x=>events.has(x))};
 }catch{
  // Never expose provider payloads, merchant identifiers or credentials.
  return {configured:true,connected:false,webhookMatches:false,eventsComplete:false};
 }
}

async function latestSandbox(){
 try{
  const sql=database();
  const row=(await sql`SELECT id,order_id,merchant_id,amount_usd_cents,state,provider_status FROM public.lucber_paypal_orders WHERE mode='sandbox' AND order_id IS NOT NULL ORDER BY created_at DESC LIMIT 1`)[0];
  if(!row||!ppReady('sandbox')||!ppId(row.order_id))return null;
  const events=await sql`SELECT DISTINCT event_type FROM public.lucber_paypal_events WHERE mode='sandbox' AND order_id=${row.order_id} ORDER BY event_type`;
  const local={id:String(row.id),order_id:String(row.order_id),merchant_id:String(row.merchant_id),amount_usd_cents:String(row.amount_usd_cents)};
  const order=await ppRequest('sandbox','/v2/checkout/orders/'+local.order_id);
  const matches=ppVerifyOrder(order,local);
  const result=matches?ppCaptureResult(order,Number(local.amount_usd_cents)):null;
  const reported=await Promise.all([row.order_id,result?.capture].filter(ppId).map(async id=>{
   try{return list((await ppRequest('sandbox','/v1/notifications/webhooks-events?transaction_id='+encodeURIComponent(id))).events).map(e=>String(e.event_type))}catch{return null}
  }));
  return {localStatus:String(row.provider_status),providerStatus:matches?String(order.status):'ORDER_MISMATCH',captureStatus:result?.capture?result.status:null,verifiedEvents:events.map(e=>String(e.event_type)),providerEvents:reported.every(e=>e!==null)?[...new Set(reported.flat())]:null,accredited:matches&&result?.state==='paid'&&row.state==='paid'};
 }catch{return {error:'No se pudo consultar la última prueba.'}}
}

export async function GET(){
 if(!await adminSession())return json({error:'Iniciá sesión.'},401);
 const [live,sandbox,lastTest]=await Promise.all([verify('live'),verify('sandbox'),latestSandbox()]);
 return json({live,sandbox,lastTest,enabled:ppEnabled()});
}
