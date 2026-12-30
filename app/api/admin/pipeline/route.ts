import {adminSession} from '@/lib/admin-auth';
import {database} from '@/lib/metrics-server';
import {json} from '@/lib/chat-server';
import {crmFilter,isCrmStatus} from '@/lib/crm-v2';
export const dynamic='force-dynamic';
export async function GET(request:Request){
 if(!await adminSession())return json({error:'Iniciá sesión.'},401);
 const params=new URL(request.url).searchParams,{q,status}=crmFilter(params),
 stage=isCrmStatus(status)?status:null,page=Math.max(1,Math.min(1000,Math.floor(Number(params.get('page'))||1))),limit=20,offset=(page-1)*limit;
 try{
  const sql=database();
  const rows=await sql`WITH matching AS (
   SELECT l.id,l.name,l.business_name,l.contact,l.status,l.created_at,l.read_at,l.follow_up_on,l.proposal_amount,l.proposal_valid_until,l.requested_service,k.project_id,
   count(*) OVER(PARTITION BY l.status)::int AS total, row_number() OVER(PARTITION BY l.status ORDER BY l.created_at DESC,l.id DESC) AS rn
   FROM public.lucber_chat_leads l LEFT JOIN public.lucber_crm_project_links k ON k.lead_id=l.id
   WHERE (${q}='' OR strpos(lower(concat_ws(' ',l.name,l.business_name,l.contact,l.inquiry)),lower(${q}))>0)
     AND (${stage}::text IS NULL OR l.status=${stage})
   ) SELECT id::text,name,business_name,contact,status,created_at,read_at,follow_up_on::text,proposal_amount,proposal_valid_until::text,requested_service,project_id::text,total FROM matching WHERE rn>${offset} AND rn<=${offset+limit} ORDER BY status,rn`;
  return json({rows,page,limit});
 }catch{return json({error:'No pudimos cargar el tablero.'},503)}
}
