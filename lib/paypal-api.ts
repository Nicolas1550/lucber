export type PayPalMode='sandbox'|'live';
const bases={sandbox:'https://api-m.sandbox.paypal.com',live:'https://api-m.paypal.com'};
const validId=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9_-]{5,100}$/.test(v);
export const ppId=validId;
export const ppCurrency=(v:unknown)=>typeof v==='string'&&/^\d{1,10}(\.\d{1,2})?$/.test(v)?Math.round(Number(v)*100):null;
export const ppAmount=(v:number|string)=>(Number(v)/100).toFixed(2);
export function ppConfig(mode:PayPalMode){
 const prefix=mode==='live'?'PAYPAL_LIVE_':'PAYPAL_SANDBOX_';
 return {client:process.env[prefix+'CLIENT_ID']||'',secret:process.env[prefix+'CLIENT_SECRET']||'',merchant:process.env[prefix+'MERCHANT_ID']||'',webhook:process.env[prefix+'WEBHOOK_ID']||''};
}
export function ppReady(mode:PayPalMode){const c=ppConfig(mode);return Boolean(c.client&&c.secret&&validId(c.merchant)&&validId(c.webhook));}
export const ppEnabled=()=>process.env.PAYPAL_PAYMENTS_ENABLED==='true'&&ppReady('live');
export function ppCheckout(url:unknown,mode:PayPalMode){try{if(typeof url!=='string')return false;const u=new URL(url);return u.protocol==='https:'&&u.hostname===(mode==='live'?'www.paypal.com':'www.sandbox.paypal.com')&&!u.username&&!u.password&&!u.port&&(u.pathname==='/checkoutnow'||u.pathname==='/checkoutnow/')}catch{return false}}
type Token={value:string;until:number};
export class PayPalRequestError extends Error{
 constructor(public status:number,public issue:string,public debugId:string|null=null){super('paypal_api_'+status+':'+issue);this.name='PayPalRequestError'}
}
const tokens:Partial<Record<PayPalMode,Token>>={};
async function token(mode:PayPalMode){
 const cached=tokens[mode];if(cached&&cached.until>Date.now())return cached.value;
 const c=ppConfig(mode);if(!c.client||!c.secret)throw Error('paypal_unconfigured');
 const res=await fetch(bases[mode]+'/v1/oauth2/token',{method:'POST',headers:{Authorization:'Basic '+Buffer.from(c.client+':'+c.secret).toString('base64'),'Content-Type':'application/x-www-form-urlencoded',Accept:'application/json'},body:'grant_type=client_credentials',cache:'no-store',signal:AbortSignal.timeout(10000)});
 if(!res.ok)throw Error('paypal_auth_'+res.status);
 const j=await res.json() as {access_token?:string;expires_in?:number};
 if(!j.access_token)throw Error('paypal_token_missing');
 tokens[mode]={value:j.access_token,until:Date.now()+Math.max(0,Math.min(3600,Number(j.expires_in)||0)-60)*1000};return j.access_token;
}
// Only fixed PayPal API paths are requested; never follow provider/user-supplied URLs.
export async function ppRequest(mode:PayPalMode,path:string,init:RequestInit={}){
 const bearer=await token(mode);
 const res=await fetch(bases[mode]+path,{...init,headers:{Authorization:'Bearer '+bearer,'Content-Type':'application/json',Accept:'application/json',...init.headers},cache:'no-store',signal:AbortSignal.timeout(12000)});
 if(!res.ok){
  const error=obj(await res.json().catch(()=>null));
  const issue=[...list(error.details).map(x=>x.issue),error.name].find(x=>typeof x==='string'&&/^[A-Z0-9_]{3,80}$/.test(x));
  const debugId=validId(error.debug_id)?error.debug_id:null;
  throw new PayPalRequestError(res.status,typeof issue==='string'?issue:'UNKNOWN',debugId);
 }
 if(init.method==='POST'&&/^\/v1\/notifications\/webhooks-events\/[A-Za-z0-9_-]{5,100}\/resend$/.test(path)){
  const body=await res.text();return body?JSON.parse(body) as Record<string,unknown>:{};
 }
 return await res.json() as Record<string,unknown>;
}
type Obj=Record<string,unknown>;
export const obj=(v:unknown):Obj=>v&&typeof v==='object'&&!Array.isArray(v)?v as Obj:{};
export const list=(v:unknown):Obj[]=>Array.isArray(v)?v.map(obj):[];
export function ppVerifyOrder(order:Obj,local:{id:string;order_id:string|null;merchant_id:string;amount_usd_cents:string|number}){
 const units=list(order.purchase_units);if(units.length!==1)return false;const p=units[0],amount=obj(p.amount);
 return ppId(order.id)&&(!local.order_id||order.id===local.order_id)&&order.intent==='CAPTURE'&&p.reference_id===local.id&&p.custom_id==='lucber-'+local.id&&obj(p.payee).merchant_id===local.merchant_id&&amount.currency_code==='USD'&&ppCurrency(amount.value)===Number(local.amount_usd_cents);
}
export function ppCaptureResult(order:Obj,expected:number){
 const pu=list(order.purchase_units)[0]||{},captures=list(obj(pu.payments).captures);
 if(captures.length===0)return {state:['VOIDED','DECLINED'].includes(String(order.status))?'terminal':'open',status:String(order.status||'CREATED'),capture:null,gross:null,fee:null,net:null};
 if(captures.length!==1)return {state:'review',status:'MULTIPLE_CAPTURES',capture:null,gross:null,fee:null,net:null};
 const c=captures[0],amount=obj(c.amount),status=String(c.status||'UNKNOWN'),breakdown=obj(c.seller_receivable_breakdown);
 function usd(v:unknown){const x=obj(v);return x.currency_code==='USD'?ppCurrency(x.value):null}
 const capture=ppId(c.id)?c.id:null,gross=usd(amount),fee=usd(breakdown.paypal_fee),net=usd(breakdown.net_amount);
 const valid=capture&&gross===expected;
 const state=!valid?'review':status==='COMPLETED'&&c.final_capture===true?'paid':status==='PENDING'?'pending':['DECLINED','DENIED','FAILED'].includes(status)?'terminal':'review';
 return {state,status,capture,gross,fee,net};
}
export async function ppVerifyWebhook(mode:PayPalMode,request:Request,event:Obj){
 const webhook=ppConfig(mode).webhook;if(!webhook)return false;
 const fields=['transmission-id','transmission-time','transmission-sig','cert-url','auth-algo'] as const;
 const headers=Object.fromEntries(fields.map(k=>[k.replaceAll('-','_'),request.headers.get('paypal-'+k)]));
 if(Object.values(headers).some(v=>!v||v.length>4096))return false;
 // Verification is delegated to the authenticated official PayPal endpoint.
 const result=await ppRequest(mode,'/v1/notifications/verify-webhook-signature',{method:'POST',body:JSON.stringify({...headers,webhook_id:webhook,webhook_event:event})});
 return result.verification_status==='SUCCESS';
}
