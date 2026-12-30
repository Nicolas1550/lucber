import {redirect} from 'next/navigation';
import GrowthShell from '@/components/GrowthShell';
import ClientPortal from '@/components/ClientPortal';
import {clientData,portalIdentity} from '@/lib/portal-server';
import type {Project,Item} from '@/lib/portal-shared';
export const dynamic='force-dynamic';
export default async function Page(){
 const user=await portalIdentity();if(!user)redirect('/clientes/login/');
 let data:{projects:Project[];items:Item[]}={projects:[],items:[]},unavailable=false;
 try{data=await clientData(user.email) as unknown as typeof data;}catch{unavailable=true;}
 return <GrowthShell privateView><ClientPortal email={user.email} initialProjects={data.projects} initialItems={data.items} unavailable={unavailable}/></GrowthShell>
}
