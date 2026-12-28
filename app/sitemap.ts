import type { MetadataRoute } from 'next';
import { projects } from '@/lib/content';
export const dynamic='force-static';
export default function sitemap():MetadataRoute.Sitemap {
 const base=(process.env.NEXT_PUBLIC_SITE_URL || 'https://lucber-digital.fabulousfern32768.chatgpt.site').replace(/\/$/,'');
 return [{url:base+'/',changeFrequency:'monthly',priority:1},...projects.map(p=>({url:base+'/proyectos/'+p.slug+'/',changeFrequency:'monthly' as const,priority:.8}))];
}
