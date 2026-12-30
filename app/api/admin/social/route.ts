import {adminSession} from '@/lib/admin-auth';
import {socialData} from '@/lib/social-server';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export const maxDuration=60;
export async function GET(request:Request){
 if(!await adminSession())return Response.json({error:'Iniciá sesión.'},{status:401,headers:{'Cache-Control':'private, no-store'}});
 const n=Number(new URL(request.url).searchParams.get('days')||30),days=[7,30,90].includes(n)?n:30;
 try{return Response.json(await socialData(days),{headers:{'Cache-Control':'private, no-store'}});}catch{return Response.json({error:'No pudimos cargar las redes.'},{status:503,headers:{'Cache-Control':'private, no-store'}});}
}
