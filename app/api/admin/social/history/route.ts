import {adminSession} from '@/lib/admin-auth';
import {database} from '@/lib/metrics-server';
import {argentinaToday,addDays} from '@/lib/commercial-shared';
export const dynamic='force-dynamic';
export const runtime='nodejs';
const headers={'Cache-Control':'private, no-store'};
export async function GET(){
 if(!await adminSession())return Response.json({error:'Iniciá sesión.'},{status:401,headers});
 try{const end=argentinaToday(),rows=await database()`SELECT day::text,platform,metrics,captured_at::text,provider_as_of::text FROM public.lucber_growth_social_snapshots WHERE day BETWEEN ${addDays(end,-89)}::date AND ${end}::date ORDER BY day,platform`;return Response.json({history:rows},{headers});}
 catch{return Response.json({error:'Historial no disponible.'},{status:503,headers});}
}
