import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {servicePages,serviceHref} from '@/lib/service-pages';
import ServiceDetail from '@/components/ServiceDetail';
export const dynamicParams=false;
export function generateStaticParams(){return servicePages.map(s=>({slug:s.slug}))}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{
 const {slug}=await params;const service=servicePages.find(s=>s.slug===slug);if(!service)return {};
 return {title:service.name+' en Argentina',description:service.description,alternates:{canonical:serviceHref(service.slug)},openGraph:{title:service.name+' | Lucber Digital',description:service.description,images:[service.image||'/assets/hero-chrome.webp']}};
}
export default async function Page({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params,service=servicePages.find(s=>s.slug===slug);if(!service)notFound();return <ServiceDetail slug={service.slug}/>;
}
