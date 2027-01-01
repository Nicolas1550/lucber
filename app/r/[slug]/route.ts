import {NextResponse} from 'next/server';
import {validPartnerSlug} from '@/lib/partners-shared';
export const dynamic='force-dynamic';
// No click is counted by the redirect itself (unfurl bots and previews).
export async function GET(request:Request,{params}:{params:Promise<{slug:string}>}){
 const {slug}=await params,url=new URL('/',request.url);
 if(validPartnerSlug(slug))url.searchParams.set('partner',slug);
 const response=NextResponse.redirect(url,302);response.headers.set('Cache-Control','no-store');return response;
}
