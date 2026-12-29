import {database} from './metrics-server';
export function mailConfigured(){return Boolean(process.env.RESEND_API_KEY&&process.env.NOTIFY_FROM&&process.env.NOTIFY_TO);}
export async function sendMail(subject:string,body:string,key:string){
 if(!mailConfigured())return false;
 try{
  const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify({from:process.env.NOTIFY_FROM,to:[process.env.NOTIFY_TO],subject,text:body}),signal:AbortSignal.timeout(8000),cache:'no-store'});
  return response.ok;
 }catch{return false;}
}
export function panelLink(){return (process.env.NEXT_PUBLIC_SITE_URL||'https://www.lucberdigital.com').replace(/\/$/,'')+'/admin/';}
export async function notifyLead(id:string){
 if(!mailConfigured())return false;
 const sql=database();
 const claim=await sql`UPDATE public.lucber_chat_leads SET notification_state='sending',notification_attempt_at=now()
 WHERE id=${id}::bigint AND (notification_state IN ('pending','failed') OR (notification_state='sending' AND notification_attempt_at < now()-interval '10 minutes')) RETURNING id`;
 if(!claim.length)return false;
 const ok=await sendMail('Lucber Digital · Nueva solicitud #'+id,
 'Recibiste una solicitud de presupuesto.\n\nIngresá al panel privado para consultar los datos de contacto y dar seguimiento a la oportunidad #'+id+'.\n'+panelLink(),'lucber-lead-'+id);
 await sql`UPDATE public.lucber_chat_leads SET notification_state=${ok?'sent':'failed'},notified_at=CASE WHEN ${ok} THEN now() ELSE notified_at END WHERE id=${id}::bigint`;
 return ok;
}
