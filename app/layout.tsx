import type { Metadata } from 'next';
import './globals.css';
const siteUrl=process.env.NEXT_PUBLIC_SITE_URL || 'https://lucber-digital.fabulousfern32768.chatgpt.site';
export const metadata: Metadata = {
 metadataBase: new URL(siteUrl),
 title: { default:'Lucber Digital — Diseño web que mueve tu negocio',template:'%s | Lucber Digital' },
 description:'Estudio de diseño y desarrollo web en Argentina. Landing pages desde $39.000, sitios con CMS y e-commerce. Diseñamos experiencias digitales con estrategia, creatividad y tecnología.',
 icons: { icon: { url:'/assets/lucber-icon.png', type:'image/png', sizes:'64x64' }, apple: { url:'/assets/lucber-apple-icon.png', type:'image/png', sizes:'180x180' } },
 openGraph:{title:'Lucber Digital — Diseño web que mueve tu negocio',description:'Landing pages, CMS y e-commerce para emprendedores y empresas de Argentina.',type:'website',images:[{url:'/assets/hero-chrome.webp',alt:'Diseño y desarrollo web de Lucber Digital'},{url:'/assets/lucber-logo.webp',width:1080,height:1080,alt:'Logo oficial de Lucber Digital'}]},
};
export default function RootLayout({children}:{children:React.ReactNode}){
 return <html lang="es-AR"><body>{children}</body></html>
}
