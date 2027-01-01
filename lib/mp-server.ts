import {createHmac,timingSafeEqual} from 'node:crypto';
const base='https://api.mercadopago.com';
export const mpEnabled=()=>process.env.MP_PAYMENTS_ENABLED==='true'&&process.env.MP_MODE==='production'&&!!process.env.MP_ACCESS_TOKEN&&!!process.env.MP_WEBHOOK_SECRET&&/^\d+$/.test(process.env.MP_SELLER_ID||'');
export const mpSeller=()=>process.env.MP_SELLER_ID||'';
export const mpCents=(value:unknown)=>typeof value==='string'&&/^\d{1,12}(\.\d{1,2})?$/.test(value)?Math.round(Number(value)*100):null;
export const amountText=(cents:string|number)=>(Number(cents)/100).toFixed(2);
export function allowedCheckout(value:unknown){if(typeof value!=='string')return false;try{const u=new URL(value);return u.protocol==='https:'&&u.hostname==='www.mercadopago.com.ar'&&!u.username&&!u.password&&!u.port&&u.pathname.startsWith('/checkout/')}catch{return false}}
export async function mpRequest(path:string,options:RequestInit={}){
 const token=process.env.MP_ACCESS_TOKEN;if(!token)throw Error('mp_missing');
 const r=await fetch(base+path,{...options,headers:{Authorization:'Bearer '+token,Accept:'application/json','Content-Type':'application/json',...options.headers},cache:'no-store',signal:AbortSignal.timeout(10000)});
 if(!r.ok)throw Error('mp_request_'+r.status);
 return await r.json() as Record<string,unknown>;
}
export function signatureValid(request:Request,orderId:string){
 const secret=process.env.MP_WEBHOOK_SECRET,requestId=request.headers.get('x-request-id'),sig=request.headers.get('x-signature');
 if(!secret||!requestId||!sig||!/^[A-Za-z0-9_-]{5,80}$/.test(orderId))return false;
 const parts=Object.fromEntries(sig.split(',').map(s=>s.trim().split('=')));
 if(!/^\d{10,13}$/.test(parts.ts||'')||!/^[a-f0-9]{64}$/i.test(parts.v1||''))return false;
 const signed='id:'+orderId.toLowerCase()+';request-id:'+requestId+';ts:'+parts.ts+';';
 const expected=createHmac('sha256',secret).update(signed).digest();
 return timingSafeEqual(expected,Buffer.from(parts.v1,'hex'));
}
export function verifyOrder(order:Record<string,unknown>,local:{id:string;order_id:string|null;seller_id:string;amount_cents:string}){
 return typeof order.id==='string'&&(!local.order_id||order.id===local.order_id)&&order.external_reference==='lucber-'+local.id&&String(order.user_id)===local.seller_id&&order.currency==='ARS'&&mpCents(order.total_amount)===Number(local.amount_cents);
}

