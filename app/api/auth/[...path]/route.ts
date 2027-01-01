import {adminAllowed,getAuth} from '@/lib/admin-auth';
import {partnerAllowed} from '@/lib/partners-server';
import {clientAllowed} from '@/lib/portal-server';
import {json,readBody,validOrigin} from '@/lib/chat-server';
type Context={params:Promise<{path:string[]}>};
export const dynamic='force-dynamic';
export const runtime='nodejs';
export async function GET(request:Request,context:Context){
 const {path}=await context.params;
 if(!['get-session','magic-link/verify'].includes(path.join('/')))return json({error:'No disponible.'},404);
 try{return await getAuth().handler().GET(request,context);}catch{return json({error:'Acceso no configurado.'},503);}
}
export async function POST(request:Request,context:Context){
 if(!validOrigin(request)||request.headers.get('sec-fetch-site')==='cross-site')return json({error:'Solicitud no permitida.'},403);
 const {path}=await context.params;
 const action=path.join('/');
 if(!['email-otp/send-verification-otp','sign-in/email-otp','sign-in/magic-link','sign-in/social','sign-out'].includes(action))return json({error:'No disponible.'},404);
 if(action!=='sign-out'){
  const body=await readBody(request.clone());
  if(!body)return json({error:'Datos inválidos.'},400);
  if(action==='sign-in/social'){
   // Only Google, an existing client email, and server-owned callback destinations.
   // The authenticated provider identity (not this hint) is checked in the portal.
   if(body.provider!=='google'||!await clientAllowed(body.loginHint).catch(()=>false))return json({error:'Usá el correo habilitado para el proyecto.'},403);
   const origin=new URL(request.url).origin;
   const headers=new Headers(request.headers);headers.delete('content-length');
   const payload={provider:'google',loginHint:String(body.loginHint).trim().toLowerCase(),requestSignUp:false,callbackURL:new URL('/clientes/',origin).toString(),errorCallbackURL:new URL('/clientes/login/?google=error',origin).toString()};
   try{return await getAuth().handler().POST(new Request(request.url,{method:'POST',headers,body:JSON.stringify(payload)}),context);}catch{return json({error:'No pudimos iniciar sesión con Google.'},503);}
  }
  const allowed=adminAllowed(body.email)||(action!=='sign-in/magic-link'&&(await clientAllowed(body.email).catch(()=>false)||await partnerAllowed(body.email).catch(()=>false)));
  if(!allowed)return json({error:'Este correo no está autorizado.'},403);
  const email=String(body.email).trim().toLowerCase();
  let payload:Record<string,string>={email};
  if(action==='email-otp/send-verification-otp'){
   // Solo inicio de sesión de un correo previamente autorizado.
   if(body.type!=='sign-in')return json({error:'Operación no permitida.'},403);
   payload={email,type:'sign-in'};
  }else if(action==='sign-in/email-otp'){
   if(typeof body.otp!=='string'||!/^\d{6}$/.test(body.otp))return json({error:'Ingresá el código de 6 dígitos.'},400);
   payload={email,otp:body.otp};
  }else{
   const origin=request.headers.get('origin')||new URL(request.url).origin;
   payload={email,callbackURL:new URL('/admin/',origin).toString(),errorCallbackURL:new URL('/admin/login/',origin).toString()};
  }
  const headers=new Headers(request.headers);headers.delete('content-length');
  request=new Request(request.url,{method:'POST',headers,body:JSON.stringify(payload)});
 }
 try{return await getAuth().handler().POST(request,context);}catch{return json({error:'Acceso no configurado.'},503);}
}
