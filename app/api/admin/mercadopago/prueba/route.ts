import {randomUUID} from 'node:crypto';
import {adminSession} from '@/lib/admin-auth';
import {json,validOrigin} from '@/lib/chat-server';
import {allowedCheckout,mpCents} from '@/lib/mp-server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=25;
export async function POST(request:Request){
 if(!validOrigin(request)||request.headers.get('sec-fetch-site')==='cross-site')return json({error:'Solicitud no permitida.'},403);
 if(!await adminSession())return json({error:'Iniciá sesión.'},401);
 const token=process.env.MP_TEST_ACCESS_TOKEN;if(!token)return json({error:'Todavía no hay credenciales de prueba configuradas.'},503);
 const key=randomUUID();
 try{
  const r=await fetch('https://api.mercadopago.com/v1/orders',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','X-Idempotency-Key':key},body:JSON.stringify({type:'online',processing_mode:'manual',total_amount:'100.00',external_reference:'lucber-test-'+key,payer:{email:'lucber-test@example.com'},items:[{title:'Lucber Digital - prueba sin cobro',unit_price:'100.00',quantity:1}],expiration_time:'P1D'}),cache:'no-store',signal:AbortSignal.timeout(10000)});
  const d=await r.json();if(!r.ok)return json({error:'Mercado Pago no pudo crear la orden de prueba (HTTP '+r.status+').'},502);
  if(typeof d.id!=='string'||!d.id.startsWith('ORDTST')||d.currency!=='ARS'||mpCents(d.total_amount)!==10000||!allowedCheckout(d.checkout_url))return json({error:'La respuesta no corresponde a una orden de prueba válida. No realices ningún pago.'},409);
  return json({ok:true,id:d.id,checkout_url:d.checkout_url,seller_id:String(d.user_id)});
 }catch{return json({error:'No se pudo conectar con Mercado Pago.'},503)}
}
