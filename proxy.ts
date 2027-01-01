import { NextResponse, type NextRequest } from 'next/server';
import { getAuth } from '@/lib/admin-auth';
import {previewBlocked} from '@/lib/preview-guard';
// El SDK debe canjear el verificador del enlace de acceso por la cookie de sesión.
// Las páginas y las APIs vuelven a validar la sesión y el correo de forma independiente.
export async function proxy(request:NextRequest){
 if(request.nextUrl.pathname.startsWith('/api/')){
  if(previewBlocked(request.nextUrl.pathname,request.method))return NextResponse.json({error:'Vista previa de solo lectura. Los datos y los cobros reales están protegidos.'},{status:403,headers:{'Cache-Control':'no-store'}});
  return NextResponse.next();
 }
 if(!request.nextUrl.searchParams.has('neon_auth_session_verifier'))return NextResponse.next();
 const loginUrl=request.nextUrl.pathname.startsWith('/clientes')?'/clientes/login/':'/admin/login/';
 try{return await getAuth().middleware({loginUrl})(request);}
 catch{return NextResponse.redirect(new URL(loginUrl,request.url));}
}
export const config={matcher:['/admin/:path*','/clientes/:path*','/api/:path*']};

