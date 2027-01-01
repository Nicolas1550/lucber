import type { MetadataRoute } from 'next';
import {industryPages,industryHref} from '@/lib/industry-pages';
import { projects } from '@/lib/content';
import {servicePages,serviceHref} from '@/lib/service-pages';
export const dynamic='force-static';
export default function sitemap():MetadataRoute.Sitemap {
 const base=(process.env.NEXT_PUBLIC_SITE_URL || 'https://www.lucberdigital.com').replace(/\/$/,'');
 return [{url:base+'/',changeFrequency:'monthly',priority:1},...['/herramientas/diagnostico/','/herramientas/auditoria/','/demos/marketing/'].map(url=>({url:base+url,changeFrequency:'monthly' as const,priority:.7})),...industryPages.map(s=>({url:base+industryHref(s.slug),changeFrequency:'monthly' as const,priority:.7})),...servicePages.map(s=>({url:base+serviceHref(s.slug),changeFrequency:'monthly' as const,priority:.8})),...projects.map(p=>({url:base+'/proyectos/'+p.slug+'/',changeFrequency:'monthly' as const,priority:.8}))];
}

