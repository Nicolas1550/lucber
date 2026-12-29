import {createNeonAuth} from '@neon/auth/next/server';
export function adminAllowed(email:unknown){
 if(typeof email!=='string')return false;
 return (process.env.ADMIN_EMAILS||'').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean).includes(email.trim().toLowerCase());
}
export function getAuth(){
 const {NEON_AUTH_BASE_URL:baseUrl,NEON_AUTH_COOKIE_SECRET:secret}=process.env;
 if(!baseUrl||!secret||secret.length<32)throw new Error('auth_not_configured');
 return createNeonAuth({baseUrl,cookies:{secret,sessionDataTtl:60}});
}
export async function adminSession(){
 try{
  const {data}=await getAuth().getSession();
  const user=data?.user;
  if(!user||user.emailVerified!==true||!adminAllowed(user.email))return null;
  return {email:user.email,name:user.name};
 }catch{return null;}
}
