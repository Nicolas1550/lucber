import {adminSession} from '@/lib/admin-auth';
import {json} from '@/lib/chat-server';
import {ppConfig,ppEnabled,ppReady,ppRequest,list,type PayPalMode} from '@/lib/paypal-api';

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

export async function GET(){
 if(!await adminSession())return json({error:'Iniciá sesión.'},401);
 const [live,sandbox]=await Promise.all([verify('live'),verify('sandbox')]);
 return json({live,sandbox,enabled:ppEnabled()});
}
