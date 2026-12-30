import {redirect} from 'next/navigation';
import GrowthShell from '@/components/GrowthShell';
import ClientLogin from '@/components/ClientLogin';
import {portalIdentity} from '@/lib/portal-server';
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<{google?:string}>}){if(await portalIdentity())redirect('/clientes/');const query=await searchParams;return <GrowthShell privateView><ClientLogin googleError={query.google==='error'}/></GrowthShell>}
