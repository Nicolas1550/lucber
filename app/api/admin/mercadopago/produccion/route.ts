import {adminSession} from '@/lib/admin-auth';
import {json} from '@/lib/chat-server';
import {mpEnabled,mpRequest,mpSeller} from '@/lib/mp-server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=20;
export async function GET(){
 if(!await adminSession())return json({error:'Iniciá sesión.'},401);
 if(process.env.MP_MODE!=='production'||!process.env.MP_ACCESS_TOKEN||!process.env.MP_WEBHOOK_SECRET)return json({error:'Faltan credenciales de producción o firma de notificaciones.'},503);
 try{
  const seller=await mpRequest('/users/me'),id=String(seller.id||'');
  if(!/^\d+$/.test(id)||seller.site_id!=='MLA')return json({error:'La cuenta no corresponde a Mercado Pago Argentina.'},409);
  const matches=mpSeller()===id;
  return json({ok:true,seller_id:id,site:'MLA',seller_matches:matches,enabled:mpEnabled()&&matches,webhook_configured:true});
 }catch{return json({error:'No pudimos verificar la cuenta receptora.'},502)}
}
