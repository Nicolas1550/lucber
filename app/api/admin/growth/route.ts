import {adminSession} from '@/lib/admin-auth';
import {json,readBody,validOrigin} from '@/lib/chat-server';
import {growthData,growthDays,allocateAdExpense,generateGrowthReport} from '@/lib/growth-server';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export const maxDuration=60;
export async function GET(request:Request){
 if(!await adminSession())return json({error:'Iniciá sesión.'},401);
 try{return json(await growthData(growthDays(new URL(request.url).searchParams.get('days'))));}catch{return json({error:'No pudimos cargar Growth Analytics. Volvé a intentar.'},503);}
}
export async function POST(request:Request){
 if(!validOrigin(request)||request.headers.get('sec-fetch-site')==='cross-site')return json({error:'Solicitud no permitida.'},403);
 const user=await adminSession();if(!user)return json({error:'Iniciá sesión.'},401);
 const body=await readBody(request,4000);if(!body)return json({error:'Datos inválidos.'},400);
 try{
  if(body.action==='report')return json({report:await generateGrowthReport(growthDays(body.days))});
  if(body.action==='assign'||body.action==='unassign')return await allocateAdExpense(body,user.email)?json({ok:true}):json({error:'Revisá el gasto y el código de campaña.'},400);
  return json({error:'Acción no válida.'},400);
 }catch{return json({error:body.action==='report'?'No pudimos generar el informe con IA. Intentá más tarde.':'No se pudo guardar el vínculo.'},503);}
}
