import {randomUUID} from 'node:crypto';
import {adminSession} from '@/lib/admin-auth';
import {json,validOrigin} from '@/lib/chat-server';
import {allowedCheckout,mpCents} from '@/lib/mp-server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=25;
const testId=/^ORDTST[A-Za-z0-9_-]{3,100}$/;
const testRef=/^lucber-test-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isTest=(d:Record<string,unknown>)=>typeof d.id==='string'&&testId.test(d.id)&&typeof d.external_reference==='string'&&testRef.test(d.external_reference)&&d.currency==='ARS'&&mpCents(d.total_amount)===10000;
const result=(d:Record<string,unknown>)=>({id:d.id,status:typeof d.status==='string'?d.status:'unknown',status_detail:typeof d.status_detail==='string'?d.status_detail:'',paid_cents:mpCents(d.total_paid_amount)});
export async function POST(request:Request){
 if(!validOrigin(request)||request.headers.get('sec-fetch-site')==='cross-site')return json({error:'Solicitud no permitida.'},403);
 if(!await adminSession())return json({error:'Iniciá sesión.'},401);
 const token=process.env.MP_TEST_ACCESS_TOKEN;if(!token)return json({error:'Todavía no hay credenciales de prueba configuradas.'},503);
 const key=randomUUID();
 try{
  const r=await fetch('https://api.mercadopago.com/v1/orders',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','X-Idempotency-Key':key},body:JSON.stringify({type:'online',processing_mode:'manual',total_amount:'100.00',external_reference:'lucber-test-'+key,payer:{email:'lucber-test@example.com'},items:[{title:'Lucber Digital - prueba sin cobro',unit_price:'100.00',quantity:1}],expiration_time:'P1D'}),cache:'no-store',signal:AbortSignal.timeout(10000)});
  const d=await r.json();if(!r.ok)return json({error:'Mercado Pago no pudo crear la orden de prueba (HTTP '+r.status+').'},502);
  if(!isTest(d)||d.external_reference!=='lucber-test-'+key||!allowedCheckout(d.checkout_url))return json({error:'La respuesta no corresponde a una orden de prueba válida. No realices ningún pago.'},409);
  return json({ok:true,...result(d),checkout_url:d.checkout_url});
 }catch{return json({error:'No se pudo conectar con Mercado Pago.'},503)}
}
export async function GET(request:Request){
 if(request.headers.get('sec-fetch-site')==='cross-site')return json({error:'Solicitud no permitida.'},403);
 if(!await adminSession())return json({error:'Iniciá sesión.'},401);
 const token=process.env.MP_TEST_ACCESS_TOKEN;if(!token)return json({error:'Todavía no hay credenciales de prueba configuradas.'},503);
 const id=new URL(request.url).searchParams.get('id');
 if(!id||!testId.test(id))return json({error:'Ingresá una orden de prueba válida.'},400);
 try{
  const r=await fetch('https://api.mercadopago.com/v1/orders/'+encodeURIComponent(id),{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.timeout(10000)});
  if(!r.ok)return json({error:'No se pudo consultar la orden de prueba (HTTP '+r.status+').'},502);
  const d=await r.json();
  if(!isTest(d)||d.id!==id)return json({error:'La respuesta no corresponde a una orden de prueba Lucber.'},409);
  return json({ok:true,...result(d)});
 }catch{return json({error:'No se pudo conectar con Mercado Pago.'},503)}
}
