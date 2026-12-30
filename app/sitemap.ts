import type { MetadataRoute } from 'next';
import { projects } from '@/lib/content';
export const dynamic='force-static';
export default function sitemap():MetadataRoute.Sitemap {
 const base=(process.env.NEXT_PUBLIC_SITE_URL || 'https://www.lucberdigital.com').replace(/\/$/,'');
 return [{url:base+'/',changeFrequency:'monthly',priority:1},...['/herramientas/diagnostico/','/herramientas/auditoria/','/demos/marketing/','/demos/cms/'].map(url=>({url:base+url,changeFrequency:'monthly' as const,priority:.7})),...projects.map(p=>({url:base+'/proyectos/'+p.slug+'/',changeFrequency:'monthly' as const,priority:.8}))];
}
