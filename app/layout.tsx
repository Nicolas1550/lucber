import type { Metadata } from 'next';
import './globals.css';
import '@/components/growth.css';
import '@/components/version2.css';
import {CurrencyProvider} from '@/components/CurrencyProvider';
import PartnerTracker from '@/components/PartnerTracker';
import WebMetrics from '@/components/WebMetrics';
const siteUrl=process.env.NEXT_PUBLIC_SITE_URL || 'https://www.lucberdigital.com';
export const metadata: Metadata = {
 metadataBase: new URL(siteUrl),
 title: { default:'Lucber Digital — Estudio de tecnología y estrategia digital',template:'%s | Lucber Digital' },
 description:'Estudio de tecnología y estrategia digital en Argentina. Desarrollo web, CMS, e-commerce, CRM, marketing y Meta Ads para hacer crecer y organizar tu negocio.',
 icons: { icon: { url:'/assets/lucber-icon.png', type:'image/png', sizes:'64x64' }, apple: { url:'/assets/lucber-apple-icon.png', type:'image/png', sizes:'180x180' } },
 openGraph:{title:'Lucber Digital — Estudio de tecnología y estrategia digital',description:'Desarrollo web, CRM, marketing y publicidad para negocios de Argentina.',type:'website',images:[{url:'/assets/hero-chrome.webp',alt:'Diseño y desarrollo web de Lucber Digital'},{url:'/assets/lucber-logo.webp',width:1080,height:1080,alt:'Logo oficial de Lucber Digital'}]},
};
export default function RootLayout({children}:{children:React.ReactNode}){
 return <html lang="es-AR"><body><CurrencyProvider>{children}</CurrencyProvider><WebMetrics/><PartnerTracker/></body></html>
}
