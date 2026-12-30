import {redirect} from 'next/navigation';
import GrowthShell from '@/components/GrowthShell';
import ClientLogin from '@/components/ClientLogin';
import {portalIdentity} from '@/lib/portal-server';
export const dynamic='force-dynamic';
export default async function Page(){if(await portalIdentity())redirect('/clientes/');return <GrowthShell privateView><ClientLogin/></GrowthShell>}
