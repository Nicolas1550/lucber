import type { Metadata } from 'next';
import './globals.css';
import {CurrencyProvider} from '@/components/CurrencyProvider';
import WebMetrics from '@/components/WebMetrics';
const siteUrl=process.env.NEXT_PUBLIC_SITE_URL || 'https://www.lucberdigital.com';
export const metadata: Metadata = {
 metadataBase: new URL(siteUrl),
 title: { default:'Lucber Digital — Desarrollo web y marketing digital',template:'%s | Lucber Digital' },
 description:'Estudio de diseño y desarrollo web en Argentina. Landing pages, CMS, e-commerce, gestión de redes sociales y campañas Meta Ads. Soluciones para impulsar tu presencia digital.',
 icons: { icon: { url:'/assets/lucber-icon.png', type:'image/png', sizes:'64x64' }, apple: { url:'/assets/lucber-apple-icon.png', type:'image/png', sizes:'180x180' } },
 openGraph:{title:'Lucber Digital — Desarrollo web y marketing digital',description:'Desarrollo web, gestión de redes sociales y publicidad en Facebook e Instagram para negocios de Argentina.',type:'website',images:[{url:'/assets/hero-chrome.webp',alt:'Diseño y desarrollo web de Lucber Digital'},{url:'/assets/lucber-logo.webp',width:1080,height:1080,alt:'Logo oficial de Lucber Digital'}]},
};
export default function RootLayout({children}:{children:React.ReactNode}){
 return <html lang="es-AR"><body><CurrencyProvider>{children}</CurrencyProvider><WebMetrics/></body></html>
}
