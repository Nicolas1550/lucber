import {adminSession} from '@/lib/admin-auth';
import {socialComments,errorMessage} from '@/lib/social-server';
import {socialPlatforms,type SocialPlatform,type Provider} from '@/lib/social-shared';
export const dynamic='force-dynamic';
export const runtime='nodejs';
const headers={'Cache-Control':'private, no-store'};
export async function GET(request:Request){
 if(!await adminSession())return Response.json({error:'Iniciá sesión.'},{status:401,headers});
 const q=new URL(request.url).searchParams,provider=q.get('provider') as Provider,platform=q.get('platform') as SocialPlatform;
 if(!['upload','zernio'].includes(provider)||!socialPlatforms.includes(platform))return Response.json({error:'Solicitud inválida.'},{status:400,headers});
 try{return Response.json({comments:await socialComments(provider,platform,q.get('postId')||'',q.get('accountId')||'')},{headers});}catch(e){return Response.json({error:errorMessage(e)},{status:503,headers});}
}
