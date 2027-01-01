import {createHash} from 'node:crypto';
import {previewReadOnly} from './preview-guard';
import {database} from './metrics-server';
import {socialData} from './social-server';
import {argentinaToday,addDays} from './commercial-shared';
import type {SocialData,SocialMetrics} from './social-shared';
import {aiConfigured} from './chat-server';
import {growthPeriods,paidSources,cleanPaidCampaign,type GrowthData,type GrowthRow,type GrowthExpense,type GrowthCost,type GrowthSnapshot,type GrowthReport} from './growth-shared';

const num=(v:unknown)=>Number(v)||0;
export const growthDays=(v:unknown)=>growthPeriods.includes(Number(v) as 7|30|90)?Number(v):30;
const period=(days:number)=>{const end=argentinaToday();return {start:addDays(end,1-days),end};};
const weekStart=()=>{const today=argentinaToday(),d=new Date(today+'T12:00:00Z');return addDays(today,-((d.getUTCDay()+6)%7));};
export const trackingCode=(postId:string)=>'ld-post-'+createHash('sha256').update(postId).digest('hex').slice(0,20);
type Row=Record<string,unknown>;
function row(r:Row):GrowthRow{return {source:String(r.source||'unknown'),campaign:String(r.campaign||''),content:String(r.content||''),views:num(r.views),leads:num(r.leads),proposals:num(r.proposals),won:num(r.won),linked:num(r.linked),paidCount:num(r.paid_count),ars:num(r.ars),usd:num(r.usd)}}
async function currentReport(days:number){const sql=database(),r=await sql`SELECT week_start::text,period_days,report,generated_at::text FROM public.lucber_growth_reports WHERE week_start=${weekStart()}::date AND period_days=${days}`;return (r[0] as GrowthReport|undefined)||null;}
export async function captureGrowthSnapshot(data:SocialData){
 const sql=database(),today=argentinaToday();
 const valid=data.accounts.filter(a=>a.days===30&&a.status==='connected'&&Object.values(a.metrics).some(v=>v!==null));
 if(!valid.length)return 0;
 const rows=await sql`INSERT INTO public.lucber_growth_social_snapshots(day,platform,metrics,provider_as_of)
 SELECT ${today}::date,x.platform,x.metrics,x.as_of::timestamptz
 FROM jsonb_to_recordset(${JSON.stringify(valid.map(a=>({platform:a.platform,metrics:a.metrics,as_of:a.asOf})))}::jsonb) AS x(platform text,metrics jsonb,as_of text)
 ON CONFLICT(day,platform) DO NOTHING RETURNING platform`;
 return rows.length;
}
export async function growthData(days:number,existingSocial?:SocialData):Promise<GrowthData>{
 const sql=database(),{start,end}=period(days);
 const socialPromise=existingSocial?Promise.resolve(existingSocial):socialData(days).catch(()=>null);
 const [groups,web,adTotals,costs,expenseRows,report]=await Promise.all([
 sql`WITH events AS (
 SELECT source,campaign,content,count::bigint AS views,0::bigint AS leads,0::bigint AS proposals,0::bigint AS won,0::bigint AS linked,0::bigint AS paid_count,0::bigint AS ars,0::bigint AS usd FROM public.lucber_campaign_views WHERE day BETWEEN ${start}::date AND ${end}::date
 UNION ALL
 SELECT l.attribution_source,l.attribution_campaign,l.attribution_content,0,1,(l.proposal_updated_at IS NOT NULL)::int,(l.status='won')::int,(x.project_id IS NOT NULL)::int,0,0,0 FROM public.lucber_chat_leads l LEFT JOIN public.lucber_crm_project_links x ON x.lead_id=l.id WHERE (l.created_at AT TIME ZONE 'America/Argentina/Buenos_Aires')::date BETWEEN ${start}::date AND ${end}::date
 UNION ALL
 SELECT coalesce(l.attribution_source,'unknown'),coalesce(l.attribution_campaign,''),coalesce(l.attribution_content,''),0,0,0,0,0,1,CASE WHEN c.currency='ARS' THEN p.amount_cents ELSE 0 END,CASE WHEN c.currency='USD' THEN p.amount_cents ELSE 0 END
 FROM public.lucber_project_payments p JOIN public.lucber_project_charges c ON c.id=p.charge_id LEFT JOIN public.lucber_crm_project_links x ON x.project_id=c.project_id LEFT JOIN public.lucber_chat_leads l ON l.id=x.lead_id WHERE p.voided_at IS NULL AND p.paid_on BETWEEN ${start}::date AND ${end}::date
 ), grouped AS (
 SELECT source,campaign,content,CASE WHEN grouping(campaign)=1 AND grouping(content)=1 THEN 'source' WHEN grouping(campaign)=1 THEN 'content' ELSE 'campaign' END AS scope,
 sum(views)::bigint AS views,sum(leads)::bigint AS leads,sum(proposals)::bigint AS proposals,sum(won)::bigint AS won,sum(linked)::bigint AS linked,sum(paid_count)::bigint AS paid_count,sum(ars)::bigint AS ars,sum(usd)::bigint AS usd
 FROM events GROUP BY GROUPING SETS ((source),(source,campaign,content),(source,content))
 ), ranked AS(SELECT *,row_number() OVER(PARTITION BY scope ORDER BY leads DESC,views DESC,paid_count DESC,source,campaign,content) AS rank FROM grouped)
 SELECT * FROM ranked WHERE scope='source' OR (scope='campaign' AND rank<=250) OR (scope='content' AND content LIKE 'ld-post-%') ORDER BY scope,rank`,
 sql`SELECT coalesce(sum(count),0)::text AS views FROM public.lucber_web_metrics WHERE event='page_view' AND day BETWEEN ${start}::date AND ${end}::date`,
 sql`SELECT currency,coalesce(sum(amount_cents),0)::text AS spend FROM public.lucber_crm_expenses WHERE category='publicidad' AND voided_at IS NULL AND spent_on BETWEEN ${start}::date AND ${end}::date GROUP BY currency`,
 sql`WITH spend AS(SELECT a.source,a.campaign,e.currency,sum(e.amount_cents)::bigint AS spend FROM public.lucber_crm_expenses e JOIN public.lucber_growth_ad_allocations a ON a.expense_id=e.id WHERE e.category='publicidad' AND e.voided_at IS NULL AND e.spent_on BETWEEN ${start}::date AND ${end}::date GROUP BY 1,2,3),
 leads AS(SELECT attribution_source AS source,attribution_campaign AS campaign,count(*)::int AS leads,count(*) FILTER(WHERE status='won')::int AS won FROM public.lucber_chat_leads WHERE (created_at AT TIME ZONE 'America/Argentina/Buenos_Aires')::date BETWEEN ${start}::date AND ${end}::date GROUP BY 1,2),
 receipts AS(SELECT l.attribution_source AS source,l.attribution_campaign AS campaign,c.currency,sum(p.amount_cents)::bigint AS receipts FROM public.lucber_project_payments p JOIN public.lucber_project_charges c ON c.id=p.charge_id JOIN public.lucber_crm_project_links x ON x.project_id=c.project_id JOIN public.lucber_chat_leads l ON l.id=x.lead_id WHERE p.voided_at IS NULL AND p.paid_on BETWEEN ${start}::date AND ${end}::date GROUP BY 1,2,3)
 SELECT s.*,coalesce(r.receipts,0)::bigint AS receipts,coalesce(l.leads,0)::int AS leads,coalesce(l.won,0)::int AS won FROM spend s LEFT JOIN leads l USING(source,campaign) LEFT JOIN receipts r USING(source,campaign,currency) ORDER BY s.currency,s.spend DESC`,
 sql`SELECT e.id::text,e.description,e.spent_on::text,e.currency,e.amount_cents::text,a.source,a.campaign,count(*) OVER()::int AS total FROM public.lucber_crm_expenses e LEFT JOIN public.lucber_growth_ad_allocations a ON a.expense_id=e.id WHERE e.category='publicidad' AND e.voided_at IS NULL AND e.spent_on BETWEEN ${start}::date AND ${end}::date ORDER BY e.spent_on DESC,e.id DESC LIMIT 100`,
 currentReport(days)
 ]);
 const social=await socialPromise;
 let snapshotError=false;
 if(social&&days===30&&!previewReadOnly())try{await captureGrowthSnapshot(social);}catch{snapshotError=true;}
 const historyRows=await sql`SELECT day::text,platform,metrics,captured_at::text,provider_as_of::text FROM public.lucber_growth_social_snapshots WHERE day BETWEEN ${addDays(end,-89)}::date AND ${end}::date ORDER BY day,platform`;
 const sources=groups.filter(r=>r.scope==='source').map(row),campaigns=groups.filter(r=>r.scope==='campaign').map(row),content=new Map(groups.filter(r=>r.scope==='content').map(r=>[r.source+':'+r.content,row(r)]));
 const posts=(social?.posts||[]).map(p=>{const code=trackingCode(p.id),r=content.get(p.platform+':'+code);return {...p,trackingCode:code,webViews:r?.views||0,leads:r?.leads||0,won:r?.won||0};});
 return {days,start,end,loadedAt:new Date().toISOString(),accounts:social?.accounts||[],posts,sources,campaigns,campaignLimit:250,webViews:num(web[0]?.views),
 expenseTotals:adTotals.map(r=>({currency:r.currency as 'ARS'|'USD',spend:num(r.spend)})),adCosts:costs.map(r=>({source:String(r.source),campaign:String(r.campaign),currency:r.currency as 'ARS'|'USD',spend:num(r.spend),receipts:num(r.receipts),leads:num(r.leads),won:num(r.won)} satisfies GrowthCost)),
 expenses:expenseRows.map(r=>({id:String(r.id),description:String(r.description),spent_on:String(r.spent_on),currency:r.currency,amount_cents:num(r.amount_cents),source:r.source,campaign:r.campaign} as GrowthExpense)),expensesCount:num(expenseRows[0]?.total),
 history:historyRows.map(r=>({...r,metrics:r.metrics as SocialMetrics} as GrowthSnapshot)),report,socialError:!social,snapshotError,aiConfigured:aiConfigured(),cronConfigured:Boolean(process.env.CRON_SECRET&&process.env.CRON_SECRET.length>=32)};
}
export async function allocateAdExpense(body:Record<string,unknown>,actor:string){
 const id=body.expenseId,source=body.source,campaign=cleanPaidCampaign(body.campaign);
 if(typeof id!=='string'||!/^\d{1,18}$/.test(id))return false;
 const sql=database();
 if(body.action==='unassign'){
  const r=await sql`DELETE FROM public.lucber_growth_ad_allocations WHERE expense_id=${id}::bigint RETURNING expense_id`;return r.length>0;
 }
 if(typeof source!=='string'||!paidSources.includes(source as typeof paidSources[number])||!campaign)return false;
 const r=await sql`INSERT INTO public.lucber_growth_ad_allocations(expense_id,source,campaign,updated_by)
 SELECT id,${source},${campaign},${actor} FROM public.lucber_crm_expenses WHERE id=${id}::bigint AND category='publicidad' AND voided_at IS NULL
 ON CONFLICT(expense_id) DO UPDATE SET source=excluded.source,campaign=excluded.campaign,updated_by=excluded.updated_by,updated_at=now() RETURNING expense_id`;return r.length>0;
}
export async function generateGrowthReport(days:number,data?:GrowthData){
 const today=weekStart(),existing=await currentReport(days);if(existing)return existing;
 const account=process.env.CLOUDFLARE_ACCOUNT_ID,token=process.env.CLOUDFLARE_API_TOKEN;
 if(!account||!token||! /^[a-f0-9]{32}$/i.test(account))throw new Error('ai_not_configured');
 const d=data||await growthData(days);
 // Only aggregates. Never transmit names, contacts, messages, captions or URLs to the model.
 const facts={periodo:{desde:d.start,hasta:d.end},redes:d.accounts.map(a=>({red:a.platform,estado:a.status,metricas:a.metrics})),vistasWeb:d.webViews,canales:d.sources.map(s=>({canal:s.source,vistas:s.views,consultas:s.leads,presupuestosRegistrados:s.proposals,ganadas:s.won,cobrosARS:s.ars/100,cobrosUSD:s.usd/100})),gastoPublicidad:d.expenseTotals.map(s=>({moneda:s.currency,gasto:s.spend/100})),campanasPagasAgrupadas:d.adCosts.map(s=>({red:s.source,moneda:s.currency,gasto:s.spend/100,cobros:s.receipts/100,consultas:s.leads,ganadas:s.won})),capturas:d.history.length};
 const response=await fetch('https://api.cloudflare.com/client/v4/accounts/'+account+'/ai/run/@cf/meta/llama-3.1-8b-instruct-fp8-fast',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({messages:[{role:'system',content:'Sos el analista de crecimiento de Lucber Digital. Respondé en español rioplatense profesional, 3 o 4 recomendaciones accionables, máximo 220 palabras, texto plano con párrafos. Utilizá únicamente los datos numéricos entregados y explicitá las métricas no disponibles (null). No inventes tendencias ni establezcas causalidad: vistas no son usuarios únicos, consultas ganadas no son necesariamente pagos, el dinero proviene de cobros registrados, ARS y USD nunca se suman. Si el gasto o los cobros son escasos, sugerí etiquetar enlaces y registrar gastos, no prometas retornos. No indiques que es posible medir un ROAS exacto sin atribución suficiente.'},{role:'user',content:JSON.stringify(facts)}],max_tokens:600,temperature:0.2}),cache:'no-store',signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw new Error('ai_unavailable');
 const result=await response.json(),report=typeof result.result?.response==='string'?result.result.response.trim().slice(0,5000):'';
 if(!result.success||!report)throw new Error('ai_empty');
 const sql=database();
 await sql`INSERT INTO public.lucber_growth_reports(week_start,period_days,report) VALUES(${today}::date,${days},${report}) ON CONFLICT(week_start,period_days) DO NOTHING`;
 return await currentReport(days);
}

