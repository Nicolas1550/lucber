// Vercel previews can inherit production environment variables. Require an
// explicit operator opt-in (isolated database AND test-only providers) for writes.
export const previewReadOnly=()=>process.env.VERCEL_ENV==='preview'&&process.env.LUCBER_PREVIEW_WRITES!=='true';
export function previewBlocked(path:string,method:string){
 if(!previewReadOnly()||!path.startsWith('/api/'))return false;
 if(path.startsWith('/api/auth/'))return false; // Existing verified sign-in/session flows.
 if(path.startsWith('/api/cron/')||/^\/api\/admin\/(?:paypal|mercadopago)\/prueba(?:\/|$)/.test(path))return true;
 return !['GET','HEAD','OPTIONS'].includes(method);
}
