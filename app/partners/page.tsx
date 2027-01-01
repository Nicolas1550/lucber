import {redirect} from 'next/navigation';
import GrowthShell from '@/components/GrowthShell';
import PartnerDashboard from '@/components/PartnerDashboard';
import {partnerIdentity} from '@/lib/partners-server';
export const dynamic='force-dynamic';
export default async function Page(){
 const user=await partnerIdentity().catch(()=>null);
 if(!user)redirect('/partners/login/');
 return <GrowthShell privateView><PartnerDashboard admin={false}/></GrowthShell>;
}
