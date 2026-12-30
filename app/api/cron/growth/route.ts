import {timingSafeEqual} from 'node:crypto';
import {socialData} from '@/lib/social-server';
import {captureGrowthSnapshot,growthData,generateGrowthReport} from '@/lib/growth-server';
export const dynamic='force-dynamic';
export const runtime='nodejs';
export const maxDuration=60;
export async function GET(request:Request){
 const secret=process.env.CRON_SECRET;
 const supplied=request.headers.get('authorization')||'',expected=secret?'Bearer '+secret:'';
 if(!secret||secret.length<32||Buffer.byteLength(supplied)!==Buffer.byteLength(expected)||!timingSafeEqual(Buffer.from(supplied),Buffer.from(expected)))return Response.json({error:'No autorizado.'},{status:401});
 try{
  const social=await socialData(30),captured=await captureGrowthSnapshot(social);
  const valid=social.accounts.filter(a=>a.status==='connected'&&Object.values(a.metrics).some(v=>v!==null)).length;
  if(!valid)return Response.json({ok:false,captured,networks:valid},{status:503});
  const data=await growthData(30,social);
  let report=Boolean(data.report);if(!report&&data.aiConfigured){try{report=Boolean(await generateGrowthReport(30,data));}catch{/* daily snapshots do not depend on AI */}}
  return Response.json({ok:true,captured,networks:valid,report},{headers:{'Cache-Control':'no-store'}});
 }catch{return Response.json({ok:false},{status:503});}
}
