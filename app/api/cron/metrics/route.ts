import {database} from '@/lib/metrics-server';
import {mailConfigured,panelLink,sendMail} from '@/lib/notifications';
import {json} from '@/lib/chat-server';
import {timingSafeEqual} from 'node:crypto';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export async function GET(request:Request){
 const secret=process.env.CRON_SECRET||'',provided=request.headers.get('authorization')||'';
 const expected=Buffer.from('Bearer '+secret),actual=Buffer.from(provided);
 if(secret.length<32||expected.length!==actual.length||!timingSafeEqual(expected,actual))return json({error:'No autorizado.'},401);
 if(!mailConfigured())return json({error:'Correo no configurado.'},503);
 try{
  const sql=database();
  const [m,l,f]=await Promise.all([
   sql`SELECT ((now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date-1)::text AS day,coalesce(sum(count) FILTER(WHERE event='page_view'),0)::int AS views,coalesce(sum(count) FILTER(WHERE event='click'),0)::int AS clicks,coalesce(sum(count) FILTER(WHERE event='click' AND target='whatsapp'),0)::int AS whatsapp,coalesce(sum(count) FILTER(WHERE event='chat_response'),0)::int AS chat FROM public.lucber_web_metrics WHERE day=(now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date-1`,
   sql`SELECT count(*)::int AS total FROM public.lucber_chat_leads WHERE (created_at AT TIME ZONE 'America/Argentina/Buenos_Aires')::date=(now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date-1`,
   sql`SELECT count(*)::int AS due FROM public.lucber_chat_leads WHERE status IN ('new','contacted','quoted') AND follow_up_on <= (now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date`
  ]);
  const row=m[0],day=String(row.day);
  const log=await sql`SELECT sent_at FROM public.lucber_report_log WHERE day=${day}::date`;
  if(log[0]?.sent_at)return json({ok:true,duplicate:true});
  const ok=await sendMail('Lucber Digital · Resumen '+day,'Métricas del día '+day+' (Argentina)\n\nVistas: '+row.views+'\nClics: '+row.clicks+'\nClics WhatsApp: '+row.whatsapp+'\nRespuestas del chat: '+row.chat+'\nSolicitudes recibidas: '+l[0].total+'\nSeguimientos vencidos o para hoy: '+f[0].due+'\n\n'+panelLink(),'lucber-report-'+day);
  if(!ok)return json({error:'No se pudo enviar el informe.'},503);
  await sql`INSERT INTO public.lucber_report_log(day,sent_at) VALUES (${day}::date,now()) ON CONFLICT(day) DO NOTHING`;
  return json({ok:true});
 }catch{return json({error:'No se pudo generar el informe.'},503);}
}
