import {NextResponse} from 'next/server';
import {json,readBody,validOrigin,reserve} from '@/lib/chat-server';
import {registerVisit,trackingDenied} from '@/lib/partners-server';
import {referralCookie,referralSeconds} from '@/lib/partners-shared';
export const dynamic='force-dynamic';
export async function POST(request:Request){
 if(!validOrigin(request))return json({error:'Solicitud no permitida.'},403);
 const body=await readBody(request);if(!body)return json({error:'Datos inválidos.'},400);
 const response=NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}});
 if(body.clear===true||trackingDenied(request)){
  response.cookies.set(referralCookie,'',{maxAge:0,path:'/',httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production'});
  return response;
 }
 try{
  if(!await reserve(request,'partner'))return json({error:'Límite de solicitudes.'},429);
  const saved=await registerVisit(request,body);
  if(saved?.newCookie)response.cookies.set(referralCookie,saved.token,{maxAge:referralSeconds,path:'/',httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production'});
  return response;
 }catch{return json({error:'Seguimiento no disponible.'},503);}
}
