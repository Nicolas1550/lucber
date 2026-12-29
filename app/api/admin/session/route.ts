import {adminSession} from '@/lib/admin-auth';
import {json} from '@/lib/chat-server';
export const dynamic='force-dynamic';
export async function GET(){
 return await adminSession()?json({ok:true}):json({error:'No autorizado.'},401);
}
