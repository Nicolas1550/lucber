import { neon } from '@neondatabase/serverless';
import { publicPage, targets } from './metrics-shared';
export function database(){if(!process.env.DATABASE_URL)throw new Error('database_not_configured');return neon(process.env.DATABASE_URL);}
export async function metric(event:string,page:string,target=''){
  const sql=database();
  await sql`INSERT INTO public.lucber_web_metrics(day,event,page,target,count)
  VALUES ((now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date,${event},${page},${target},1)
  ON CONFLICT(day,event,page,target) DO UPDATE SET count=lucber_web_metrics.count+1`;
}
export async function safeMetric(event:string,page='/',target=''){try{await metric(event,page,target);}catch{/* analytics cannot break the visitor flow */}}
export function parseEvent(body:Record<string,unknown>|null){
  if(!body||typeof body.page!=='string'||typeof body.event!=='string')return null;
  const page=publicPage(body.page);if(!page)return null;
  if(body.event==='page_view')return {event:'page_view',page,target:''};
  if(body.event!=='click'||typeof body.target!=='string'||!Object.hasOwn(targets,body.target))return null;
  return {event:'click',page,target:body.target};
}

import type {Attribution} from './commercial-shared';
export async function campaignView(a:Attribution){try{const sql=database();await sql`INSERT INTO public.lucber_campaign_views(day,source,campaign,content,count) VALUES ((now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date,${a.source},${a.campaign},${a.content},1) ON CONFLICT(day,source,campaign,content) DO UPDATE SET count=lucber_campaign_views.count+1`;}catch{/* legacy metrics remain available */}}
