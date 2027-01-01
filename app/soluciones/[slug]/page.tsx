import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {ArrowUpRight,CheckCircle2,MapPin} from 'lucide-react';
import PublicNav from '@/components/PublicNav';
import {industryPages,industryHref} from '@/lib/industry-pages';
import {quoteHref,serviceHref} from '@/lib/service-pages';
import {business} from '@/lib/content';
export const dynamicParams=false;
export function generateStaticParams(){return industryPages.map(s=>({slug:s.slug}))}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{
 const {slug}=await params,s=industryPages.find(x=>x.slug===slug);return s?{title:s.title,description:s.intro,alternates:{canonical:industryHref(s.slug)},openGraph:{title:s.title+' | Lucber Digital',description:s.intro}}:{};
}
export default async function Page({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params,s=industryPages.find(x=>x.slug===slug);if(!s)notFound();
 const schema={'@context':'https://schema.org','@type':'Service',name:s.title,description:s.intro,provider:{'@type':'Organization',name:business.name,url:'https://www.lucberdigital.com/'},areaServed:{'@type':s.slug==='rio-grande'?'City':'Country',name:s.slug==='rio-grande'?'Río Grande, Tierra del Fuego':'Argentina'}};
 return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema)}}/><a className="skip-link" href="#main">Saltar al contenido</a><PublicNav/><main id="main" className="ld-solution"><div className="shell">
  <nav aria-label="Ruta de navegación" className="ld-crumb"><a href="/">Inicio</a><span>/</span><a href="/#rubros">Soluciones</a><span>/</span><span aria-current="page">{s.name}</span></nav>
  <section className="ld-solution-hero"><div><span className="section-label"><MapPin size={15}/> {s.slug==='rio-grande'?'Río Grande · Tierra del Fuego':'Soluciones por rubro'}</span><h1>{s.title}<span>.</span></h1><p>{s.intro}</p><div className="hero-actions"><a className="button button-accent" href={quoteHref(s.offer)}>Personalizar mi propuesta <ArrowUpRight size={17}/></a><a className="button button-outline" href={serviceHref(s.service)}>Ver servicio y precios</a></div></div><div className="ld-solution-benefits"><h2>Qué podemos resolver</h2>{s.benefits.map(b=><div key={b}><CheckCircle2 size={22}/><span>{b}</span></div>)}</div></section>
  <section className="ld-solution-detail"><div><h2>Una propuesta pensada para tu negocio</h2><p>{s.scope}</p><p>Antes de iniciar, definimos objetivos, funcionalidades, presupuesto y entregas. Si necesitás una integración especial, la revisamos juntos.</p></div><div>{s.demo&&<a className="button button-outline" href={s.demo}>Explorar una demostración <ArrowUpRight size={17}/></a>}<a className="button button-accent" href="/#contacto">Hablar con Lucber <ArrowUpRight size={17}/></a></div></section>
  <section className="ld-solution-related"><h2>Explorá otras soluciones</h2><div>{industryPages.filter(x=>x.slug!==slug).map(x=><a key={x.slug} href={industryHref(x.slug)}>{x.name} <ArrowUpRight size={15}/></a>)}</div></section>
 </div></main><footer className="ld-solution-footer"><div className="shell"><span>Lucber Digital · Río Grande, Tierra del Fuego</span><a href="/privacidad/">Privacidad</a><a href="/clientes/">Área de clientes</a></div></footer></>
}
