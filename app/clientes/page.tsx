import {redirect} from 'next/navigation';
import GrowthShell from '@/components/GrowthShell';
import ClientPortal from '@/components/ClientPortal';
import {clientData,portalIdentity} from '@/lib/portal-server';
import {isId} from '@/lib/portal-shared';
import type {Project,Item} from '@/lib/portal-shared';
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const user=await portalIdentity();if(!user)redirect('/clientes/login/');
 let data:{projects:Project[];items:Item[]}={projects:[],items:[]},unavailable=false;
 try{data=await clientData(user.email) as unknown as typeof data;}catch{unavailable=true;}
 const query=await searchParams;
 const returnProject=(query.pago==='mp'||query.pago==='paypal')&&isId(query.proyecto)&&data.projects.some(p=>p.id===query.proyecto)?query.proyecto:undefined;
 const returnCharge=returnProject&&isId(query.cobro)?query.cobro:undefined;
 return <GrowthShell privateView><ClientPortal email={user.email} initialProjects={data.projects} initialItems={data.items} unavailable={unavailable} returnProject={returnProject} returnCharge={returnCharge} returnPayPal={query.pago==='paypal'} returnPayPalCancelled={query.pago==='paypal'&&query.resultado==='cancelado'}/></GrowthShell>
}

