import { NextResponse, type NextRequest } from 'next/server';
import { getAuth } from '@/lib/admin-auth';
// El SDK debe canjear el verificador del enlace de acceso por la cookie de sesión.
// Las páginas y las APIs vuelven a validar la sesión y el correo de forma independiente.
export async function proxy(request:NextRequest){
 if(!request.nextUrl.searchParams.has('neon_auth_session_verifier'))return NextResponse.next();
 const loginUrl=request.nextUrl.pathname.startsWith('/clientes')?'/clientes/login/':'/admin/login/';
 try{return await getAuth().middleware({loginUrl})(request);}
 catch{return NextResponse.redirect(new URL(loginUrl,request.url));}
}
export const config={matcher:['/admin/:path*','/clientes/:path*']};
