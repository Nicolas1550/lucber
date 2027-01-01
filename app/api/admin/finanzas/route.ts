import {adminSession} from '@/lib/admin-auth';
import {database} from '@/lib/metrics-server';
import {json,readBody,validOrigin} from '@/lib/chat-server';
import {getMonth,parseExpense} from '@/lib/crm-v2';
import {isId} from '@/lib/portal-shared';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 if(!await adminSession())return json({error:'Iniciá sesión.'},401);
 const p=new URL(request.url).searchParams,month=getMonth(p.get('month')),start=month+'-01',page=Math.max(1,Math.min(1000,Math.floor(Number(p.get('page'))||1))),limit=30;
 try{
  const sql=database();
  const [income,expenses,balances,rows,counts,paypal]=await Promise.all([
   sql`WITH flows AS (SELECT c.currency,p.amount_cents AS amount FROM public.lucber_project_payments p JOIN public.lucber_project_charges c ON c.id=p.charge_id WHERE p.voided_at IS NULL AND p.paid_on>=${start}::date AND p.paid_on<${start}::date+interval '1 month' AND NOT EXISTS(SELECT 1 FROM public.lucber_paypal_orders x WHERE x.payment_id=p.id)
   UNION ALL SELECT 'USD',x.net_usd_cents FROM public.lucber_paypal_orders x JOIN public.lucber_project_payments p ON p.id=x.payment_id WHERE x.mode='live' AND x.state='paid' AND x.net_usd_cents IS NOT NULL AND p.voided_at IS NULL AND p.paid_on>=${start}::date AND p.paid_on<${start}::date+interval '1 month') SELECT currency,sum(amount)::text amount FROM flows GROUP BY currency`,
   sql`SELECT currency,coalesce(sum(amount_cents),0)::text AS amount FROM public.lucber_crm_expenses WHERE voided_at IS NULL AND spent_on>=${start}::date AND spent_on<${start}::date+interval '1 month' GROUP BY currency`,
   sql`WITH paid AS (SELECT charge_id,sum(amount_cents) AS amount FROM public.lucber_project_payments WHERE voided_at IS NULL GROUP BY charge_id), balance AS (SELECT c.currency,c.due_on,greatest(c.amount_cents-coalesce(p.amount,0),0) AS pending FROM public.lucber_project_charges c LEFT JOIN paid p ON p.charge_id=c.id WHERE c.cancelled_at IS NULL) SELECT currency,sum(pending)::text AS pending,coalesce(sum(pending) FILTER(WHERE due_on<(now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date),0)::text AS overdue,coalesce(sum(pending) FILTER(WHERE due_on BETWEEN (now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date AND (now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date+30),0)::text AS next_30 FROM balance GROUP BY currency`,
   sql`SELECT id::text,description,category,currency,amount_cents::text,spent_on::text,recorded_by,voided_at FROM public.lucber_crm_expenses WHERE spent_on>=${start}::date AND spent_on<${start}::date+interval '1 month' ORDER BY spent_on DESC,id DESC LIMIT ${limit} OFFSET ${(page-1)*limit}`,
   sql`SELECT count(*)::int AS total FROM public.lucber_crm_expenses WHERE spent_on>=${start}::date AND spent_on<${start}::date+interval '1 month'`,
   sql`SELECT coalesce(sum(x.gross_usd_cents) FILTER(WHERE x.state='paid'),0)::text AS gross,coalesce(sum(x.fee_usd_cents) FILTER(WHERE x.state='paid'),0)::text AS fee,coalesce(sum(x.net_usd_cents) FILTER(WHERE x.state='paid'),0)::text AS net,count(*) FILTER(WHERE x.state='paid' AND x.net_usd_cents IS NULL)::int AS unknown,count(*) FILTER(WHERE x.state='review')::int AS review FROM public.lucber_paypal_orders x LEFT JOIN public.lucber_project_payments p ON p.id=x.payment_id WHERE x.mode='live' AND coalesce(p.paid_on,(x.created_at AT TIME ZONE 'America/Argentina/Buenos_Aires')::date)>=${start}::date AND coalesce(p.paid_on,(x.created_at AT TIME ZONE 'America/Argentina/Buenos_Aires')::date)<${start}::date+interval '1 month'`
  ]);
  return json({month,income,expenses,balances,rows,paypal:paypal[0],total:counts[0].total,page,limit});
 }catch{return json({error:'No pudimos cargar las finanzas.'},503)}
}
export async function POST(request:Request){
 if(!validOrigin(request)||request.headers.get('sec-fetch-site')==='cross-site')return json({error:'Solicitud no permitida.'},403);
 const user=await adminSession();if(!user)return json({error:'Iniciá sesión.'},401);
 const body=await readBody(request);if(!body)return json({error:'Datos inválidos.'},400);
 try{
  const sql=database();
  if(body.action==='expense'){
   const e=parseExpense(body);if(!e)return json({error:'Revisá concepto, categoría, moneda, importe y fecha real del gasto.'},400);
   const rows=await sql`INSERT INTO public.lucber_crm_expenses(description,category,currency,amount_cents,spent_on,recorded_by) VALUES(${e.description},${e.category},${e.currency},${e.amount},${e.spent}::date,${user.email}) RETURNING id::text`;
   return json({ok:true,id:rows[0].id})
  }
  if(body.action==='void_expense'&&isId(body.id)){
   const rows=await sql`UPDATE public.lucber_crm_expenses SET voided_at=now(),voided_by=${user.email} WHERE id=${body.id}::bigint AND voided_at IS NULL RETURNING id::text`;
   return rows.length?json({ok:true}):json({error:'El gasto no existe o ya está anulado.'},409)
  }
  return json({error:'Operación inválida.'},400)
 }catch{return json({error:'No pudimos guardar el gasto.'},503)}
}

