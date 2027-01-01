import type { MetadataRoute } from 'next';
export const dynamic = 'force-static';
export default function robots():MetadataRoute.Robots{
 const base=(process.env.NEXT_PUBLIC_SITE_URL || 'https://www.lucberdigital.com').replace(/\/$/,'');
 if(process.env.VERCEL_ENV==='preview')return {rules:{userAgent:'*',disallow:'/'} };
 return {rules:{userAgent:'*',allow:'/',disallow:['/admin/','/api/','/clientes/','/partners/','/r/']},sitemap:base+'/sitemap.xml'}
}

