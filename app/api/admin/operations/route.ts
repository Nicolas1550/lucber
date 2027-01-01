import {adminSession,adminAllowed} from '@/lib/admin-auth';
import {database} from '@/lib/metrics-server';
import {json,readBody,validOrigin} from '@/lib/chat-server';
import {argentinaToday,addDays,validDate} from '@/lib/commercial-shared';
import {isId} from '@/lib/portal-shared';
import {taskStorage} from '@/lib/admin-workspace';
export const dynamic='force-dynamic';
const admins=()=>[...new Set((process.env.ADMIN_EMAILS||'').split(',').map(e=>e.trim().toLowerCase()).filter(Boolean))];
export async function GET(){
 if(!await adminSession()) return json({error:'Iniciá sesión.'},401);
 try{
 const sql=database(),today=argentinaToday(),week=addDays(today,7),month=today.slice(0,7)+'-01';
 const [projects,tasks,subscriptions,time,expenses,results,monthly,alerts]=await Promise.all([
 sql`SELECT id::text,title,business_name,active,phase,progress FROM public.lucber_client_projects ORDER BY active DESC,updated_at DESC`,
 sql`SELECT id::text,project_id::text,title,notes,assignee,priority,CASE WHEN status='doing' AND in_review THEN 'review' ELSE status END AS status,due_on::text FROM public.lucber_agency_tasks WHERE status!='archived' ORDER BY CASE priority WHEN 'high' THEN 0 WHEN 'normal' THEN 1 ELSE 2 END,due_on NULLS LAST,id DESC`,
 sql`SELECT s.id::text,s.project_id::text,s.title,s.currency,s.amount_cents::text,s.next_due_on::text,s.billing_day,s.status,s.notes,s.latest_charge_id::text,p.active AS project_active,c.cancelled_at,coalesce((SELECT sum(amount_cents) FROM public.lucber_project_payments WHERE charge_id=c.id AND voided_at IS NULL),0)::text AS last_paid,c.amount_cents::text AS last_amount FROM public.lucber_agency_subscriptions s JOIN public.lucber_client_projects p ON p.id=s.project_id LEFT JOIN public.lucber_project_charges c ON c.id=s.latest_charge_id ORDER BY s.next_due_on,s.id`,
 sql`SELECT id::text,project_id::text,description,worked_on::text,minutes,currency,hourly_cents::text,recorded_by FROM public.lucber_agency_time WHERE voided_at IS NULL ORDER BY worked_on DESC,id DESC LIMIT 500`,
 sql`SELECT e.id::text,e.description,e.currency,e.amount_cents::text,e.spent_on::text,l.project_id::text FROM public.lucber_crm_expenses e LEFT JOIN public.lucber_agency_expense_links l ON l.expense_id=e.id WHERE e.voided_at IS NULL ORDER BY e.spent_on DESC,e.id DESC LIMIT 1000`,
 sql`WITH flows AS (SELECT c.project_id,c.currency,p.amount_cents AS amount FROM public.lucber_project_payments p JOIN public.lucber_project_charges c ON c.id=p.charge_id WHERE p.voided_at IS NULL AND NOT EXISTS(SELECT 1 FROM public.lucber_paypal_orders x WHERE x.payment_id=p.id)
 UNION ALL SELECT c.project_id,'USD',x.net_usd_cents FROM public.lucber_paypal_orders x JOIN public.lucber_project_payments p ON p.id=x.payment_id JOIN public.lucber_project_charges c ON c.id=p.charge_id WHERE x.mode='live' AND x.state='paid' AND x.net_usd_cents IS NOT NULL AND p.voided_at IS NULL), paid AS (SELECT project_id,currency,sum(amount) AS collected FROM flows GROUP BY project_id,currency), billed AS (SELECT project_id,currency,sum(amount_cents) AS billed FROM public.lucber_project_charges WHERE cancelled_at IS NULL GROUP BY project_id,currency), costs AS (SELECT l.project_id,e.currency,sum(e.amount_cents) AS expense FROM public.lucber_agency_expense_links l JOIN public.lucber_crm_expenses e ON e.id=l.expense_id WHERE e.voided_at IS NULL GROUP BY l.project_id,e.currency), labor AS (SELECT project_id,currency,sum(round(minutes*hourly_cents::numeric/60)) AS labor,sum(minutes) AS minutes FROM public.lucber_agency_time WHERE voided_at IS NULL GROUP BY project_id,currency), keys AS (SELECT project_id,currency FROM paid UNION SELECT project_id,currency FROM billed UNION SELECT project_id,currency FROM costs UNION SELECT project_id,currency FROM labor) SELECT k.project_id::text,k.currency,coalesce(p.collected,0)::text AS collected,coalesce(b.billed,0)::text AS billed,coalesce(c.expense,0)::text AS expense,coalesce(l.labor,0)::text AS labor,coalesce(l.minutes,0)::text AS minutes FROM keys k LEFT JOIN paid p USING(project_id,currency) LEFT JOIN billed b USING(project_id,currency) LEFT JOIN costs c USING(project_id,currency) LEFT JOIN labor l USING(project_id,currency)`,
 sql`WITH flows AS (SELECT c.currency,p.amount_cents AS amount FROM public.lucber_project_payments p JOIN public.lucber_project_charges c ON c.id=p.charge_id WHERE p.voided_at IS NULL AND p.paid_on>=${month}::date AND p.paid_on<${month}::date+interval '1 month' AND NOT EXISTS(SELECT 1 FROM public.lucber_paypal_orders x WHERE x.payment_id=p.id)
 UNION ALL SELECT 'USD',x.net_usd_cents FROM public.lucber_paypal_orders x JOIN public.lucber_project_payments p ON p.id=x.payment_id WHERE x.mode='live' AND x.state='paid' AND x.net_usd_cents IS NOT NULL AND p.voided_at IS NULL AND p.paid_on>=${month}::date AND p.paid_on<${month}::date+interval '1 month') SELECT currency,sum(amount)::text AS collected FROM flows GROUP BY currency`,
 sql`SELECT (SELECT count(DISTINCT client_email)::int FROM public.lucber_client_projects WHERE active) AS clients,(SELECT count(*)::int FROM public.lucber_chat_leads WHERE read_at IS NULL) AS unread,(SELECT count(*)::int FROM public.lucber_chat_leads WHERE status NOT IN ('won','lost') AND follow_up_on<=${today}::date) AS followups,(SELECT count(*)::int FROM public.lucber_project_charges c WHERE cancelled_at IS NULL AND due_on<${today}::date AND amount_cents>coalesce((SELECT sum(amount_cents) FROM public.lucber_project_payments WHERE charge_id=c.id AND voided_at IS NULL),0)) AS overdue_charges`
 ]);
 return json({today,week,admins:admins(),projects,tasks,subscriptions,time,expenses,results,monthly,alerts:alerts[0]});
 }catch{return json({error:'No pudimos cargar el centro de operaciones.'},503)}
}
const str=(v:unknown,max:number,min=0)=>typeof v==='string'&&v.trim().length>=min&&v.trim().length<=max?v.trim():null;
const money=(v:unknown)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<=100000000000?v:null;
const currency=(v:unknown)=>v==='ARS'||v==='USD';
export async function POST(request:Request){
 if(!validOrigin(request)||request.headers.get('sec-fetch-site')==='cross-site')return json({error:'Solicitud no permitida.'},403);
 const user=await adminSession();if(!user)return json({error:'Iniciá sesión.'},401);
 const b=await readBody(request);if(!b)return json({error:'Datos inválidos.'},400);
 const invalid=()=>json({error:'Revisá los campos.'},400);
 const result=(rows:Record<string,unknown>[])=>rows.length?json({ok:true}):json({error:'El registro cambió, no existe o ya se procesó. Actualizá los datos.'},409);
 try{
 const sql=database();
 if(b.action==='task'){
 const state=taskStorage(b.status);
 const title=str(b.title,150,2),notes=str(b.notes,2000),assignee=str(b.assignee,160),project=b.project_id||null,due=b.due_on||null;
 if(!title||notes===null||assignee===null||(assignee&&!adminAllowed(assignee))||(project&&!isId(project))||(due&&!validDate(due))||!['low','normal','high'].includes(String(b.priority))||(!state||state.status==='archived'))return invalid();
 if(b.id){if(!isId(b.id))return invalid();return result(await sql`UPDATE public.lucber_agency_tasks SET title=${title},notes=${notes},assignee=${assignee},project_id=${project}::bigint,due_on=${due}::date,priority=${b.priority},status=${state.status},in_review=${state.inReview},updated_at=now() WHERE id=${b.id}::bigint AND status!='archived' RETURNING id`)}
 return result(await sql`INSERT INTO public.lucber_agency_tasks(title,notes,assignee,project_id,due_on,priority,status,in_review,created_by) VALUES(${title},${notes},${assignee},${project}::bigint,${due}::date,${b.priority},${state.status},${state.inReview},${user.email}) RETURNING id`)
 }
 if(b.action==='move_task'&&isId(b.id)){const state=taskStorage(b.status);if(!state)return invalid();return result(await sql`UPDATE public.lucber_agency_tasks SET status=${state.status},in_review=${state.inReview},updated_at=now() WHERE id=${b.id}::bigint AND status!='archived' RETURNING id`);}
 if(b.action==='subscription'){
 const title=str(b.title,120,2),notes=str(b.notes,1000),amount=money(b.amount_cents),day=Number(b.billing_day);
 if(!title||notes===null||!amount||!currency(b.currency)||!isId(b.project_id)||!validDate(b.next_due_on)||!Number.isInteger(day)||day<1||day>31||!['active','paused','cancelled'].includes(String(b.status)))return invalid();
 if(b.id){if(!isId(b.id))return invalid();return result(await sql`UPDATE public.lucber_agency_subscriptions SET title=${title},notes=${notes},currency=${b.currency},amount_cents=${amount},next_due_on=${b.next_due_on}::date,billing_day=${day},status=${b.status},updated_at=now() WHERE id=${b.id}::bigint AND project_id=${b.project_id}::bigint RETURNING id`)}
 return result(await sql`INSERT INTO public.lucber_agency_subscriptions(project_id,title,notes,currency,amount_cents,next_due_on,billing_day,status,created_by) VALUES(${b.project_id}::bigint,${title},${notes},${b.currency},${amount},${b.next_due_on}::date,${day},${b.status},${user.email}) RETURNING id`)
 }
 if(b.action==='charge'&&isId(b.id)&&validDate(b.next_due_on)){
 return result(await sql`WITH s AS MATERIALIZED (SELECT a.* FROM public.lucber_agency_subscriptions a JOIN public.lucber_client_projects p ON p.id=a.project_id WHERE a.id=${b.id}::bigint AND a.status='active' AND a.next_due_on=${b.next_due_on}::date AND p.active FOR UPDATE OF a), created AS (INSERT INTO public.lucber_project_charges(project_id,title,currency,amount_cents,due_on,notes) SELECT project_id,title,currency,amount_cents,next_due_on,'Cargo mensual generado desde Operaciones' FROM s WHERE NOT EXISTS(SELECT 1 FROM public.lucber_project_charges c WHERE c.project_id=s.project_id AND c.title=s.title AND c.currency=s.currency AND c.due_on=s.next_due_on AND c.cancelled_at IS NULL) RETURNING id), updated AS (UPDATE public.lucber_agency_subscriptions a SET latest_charge_id=c.id,next_due_on=(date_trunc('month',s.next_due_on)+interval '1 month')::date+(least(s.billing_day,extract(day FROM date_trunc('month',s.next_due_on)+interval '2 months'-interval '1 day')::int)-1),updated_at=now() FROM s,created c WHERE a.id=s.id RETURNING a.id) SELECT id FROM updated`)
 }
 if(b.action==='time'){
 const desc=str(b.description,150,2),rate=money(b.hourly_cents),minutes=Number(b.minutes);
 if(!desc||rate===null||!currency(b.currency)||!isId(b.project_id)||!validDate(b.worked_on)||!Number.isInteger(minutes)||minutes<1||minutes>1440)return invalid();
 return result(await sql`INSERT INTO public.lucber_agency_time(project_id,description,worked_on,minutes,currency,hourly_cents,recorded_by) VALUES(${b.project_id}::bigint,${desc},${b.worked_on}::date,${minutes},${b.currency},${rate},${user.email}) RETURNING id`)
 }
 if(b.action==='void_time'&&isId(b.id))return result(await sql`UPDATE public.lucber_agency_time SET voided_at=now() WHERE id=${b.id}::bigint AND voided_at IS NULL RETURNING id`);
 if(b.action==='link_expense'&&isId(b.id)&&isId(b.project_id))return result(await sql`INSERT INTO public.lucber_agency_expense_links(expense_id,project_id,linked_by) SELECT e.id,${b.project_id}::bigint,${user.email} FROM public.lucber_crm_expenses e WHERE e.id=${b.id}::bigint AND e.voided_at IS NULL ON CONFLICT(expense_id) DO UPDATE SET project_id=excluded.project_id,linked_by=excluded.linked_by,linked_at=now() RETURNING expense_id`);
 if(b.action==='unlink_expense'&&isId(b.id))return result(await sql`DELETE FROM public.lucber_agency_expense_links WHERE expense_id=${b.id}::bigint RETURNING expense_id`);
 return invalid();
 }catch{return json({error:'No pudimos guardar la operación. Revisá los datos e intentá nuevamente.'},503)}
}

