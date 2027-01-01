import {redirect} from 'next/navigation';
import GrowthShell from '@/components/GrowthShell';
import PartnerLogin from '@/components/PartnerLogin';
import {partnerIdentity} from '@/lib/partners-server';
export const dynamic='force-dynamic';
export default async function Page(){if(await partnerIdentity().catch(()=>null))redirect('/partners/');return <GrowthShell privateView><PartnerLogin/></GrowthShell>}
