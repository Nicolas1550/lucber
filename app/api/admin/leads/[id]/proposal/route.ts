import {adminSession} from '@/lib/admin-auth';
import {database} from '@/lib/metrics-server';
import {json,readBody,validOrigin} from '@/lib/chat-server';
import {argentinaToday,validDate} from '@/lib/commercial-shared';
import {makeProposalPdf,type Proposal} from '@/lib/proposal-pdf';
export const dynamic='force-dynamic';
export const runtime='nodejs';
type Ctx={params:Promise<{id:string}>};
export async function POST(request:Request,{params}:Ctx){
 if(!validOrigin(request)||request.headers.get('sec-fetch-site')==='cross-site')return json({error:'Solicitud no permitida.'},403);
 const user=await adminSession();if(!user)return json({error:'Iniciá sesión.'},401);
 const {id}=await params;if(!/^\d{1,18}$/.test(id))return json({error:'ID inválido.'},400);
 const b=await readBody(request),title=typeof b?.title==='string'?b.title.trim():'',scope=typeof b?.scope==='string'?b.scope.trim():'',amount=b?.amount,validUntil=b?.validUntil;
 if(title.length<3||title.length>120||scope.length<5||scope.length>1800||typeof amount!=='number'||!Number.isInteger(amount)||amount<=0||amount>1000000000||!validDate(validUntil)||validUntil<argentinaToday())return json({error:'Completá título, alcance, importe entero positivo y vigencia.'},400);
 try{const sql=database();const rows=await sql`WITH u AS(UPDATE public.lucber_chat_leads SET proposal_title=${title},proposal_scope=${scope},proposal_amount=${amount},proposal_valid_until=${validUntil}::date,proposal_updated_at=now(),updated_at=now() WHERE id=${id}::bigint RETURNING id,proposal_title,proposal_scope,proposal_amount,proposal_valid_until::text,proposal_updated_at),a AS(INSERT INTO public.lucber_crm_activity(lead_id,actor,action,detail) SELECT id,${user.email},'proposal','Presupuesto guardado · ARS '||proposal_amount::text FROM u RETURNING id) SELECT proposal_title,proposal_scope,proposal_amount,proposal_valid_until,proposal_updated_at FROM u`;
 return rows.length?json({ok:true,lead:rows[0]}):json({error:'Consulta no encontrada.'},404);}catch{return json({error:'No pudimos guardar el presupuesto.'},503);}
}
export async function GET(_request:Request,{params}:Ctx){
 if(!await adminSession())return json({error:'Iniciá sesión.'},401);
 const {id}=await params;if(!/^\d{1,18}$/.test(id))return json({error:'ID inválido.'},400);
 try{const sql=database();const rows=await sql`SELECT id::text,name,business_name,proposal_title,proposal_scope,proposal_amount,proposal_valid_until::text,proposal_updated_at::text FROM public.lucber_chat_leads WHERE id=${id}::bigint AND proposal_updated_at IS NOT NULL`;
 if(!rows.length)return json({error:'Guardá la propuesta primero.'},404);
 const bytes=await makeProposalPdf(rows[0] as Proposal);
 return new Response(new Uint8Array(bytes),{headers:{'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="Lucber-Presupuesto-'+id+'.pdf"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
 }catch{return json({error:'No pudimos generar el PDF.'},503);}
}
