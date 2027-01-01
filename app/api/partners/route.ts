import {partnerData,partnerIdentity,createPartnerLink} from '@/lib/partners-server';
import {json,readBody,validOrigin} from '@/lib/chat-server';
import {partnerPage} from '@/lib/partners-shared';
export const dynamic='force-dynamic';
export async function GET(request?:Request){
 try{const user=await partnerIdentity();if(!user)return json({error:'Acceso no habilitado.'},401);const params=request?new URL(request.url).searchParams:null;return json(await partnerData(user.id,false,partnerPage(params?.get('refPage')),partnerPage(params?.get('payPage'))));}
 catch{return json({error:'No pudimos cargar tu cuenta.'},503);}
}
export async function POST(request:Request){
 if(!validOrigin(request))return json({error:'Solicitud no permitida.'},403);
 try{const user=await partnerIdentity();if(!user)return json({error:'Acceso no habilitado.'},401);
 const body=await readBody(request);if(!body||body.action!=='link')return json({error:'Datos inválidos.'},400);
 const link=await createPartnerLink(user.id,body.channel,body.label,user.email);
 return link?json({ok:true,link}):json({error:'No pudimos crear el enlace (máximo 40).'},400);
 }catch{return json({error:'No pudimos guardar el enlace.'},503);}
}
