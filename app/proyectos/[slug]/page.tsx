import {notFound} from 'next/navigation';
import {ArrowLeft,ExternalLink,MessageCircle,Monitor,Layers,ShoppingBag,CheckCircle2} from 'lucide-react';
import {projects,wa} from '@/lib/content';
import type {Metadata} from 'next';
import './case.css';
import {LucberMark,LucberLogo} from '@/components/LucberLogo';
export function generateStaticParams(){return projects.map(p=>({slug:p.slug}))}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{const {slug}=await params;const p=projects.find(x=>x.slug===slug);return {title:p? p.name+' '+p.subtitle:'Proyecto',description:p?.description}}
export default async function Project({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;const p=projects.find(x=>x.slug===slug);if(!p)notFound();
 return <main className="case-page">
  <header className="case-nav shell"><a href="/#proyectos" className="case-back" aria-label="Volver a proyectos de Lucber Digital"><ArrowLeft size={18}/><LucberMark/> <span className="case-brand-name">Lucber Digital</span></a><a className="button button-outline" href={wa('Hola Lucber Digital, quiero una web como '+p.name)} target="_blank" rel="noopener noreferrer"><MessageCircle size={17}/> Quiero un proyecto</a></header>
  <section className="case-hero shell" style={{'--case-color':p.color,'--case-background':p.background} as React.CSSProperties}>
    <div className="case-text"><div className="section-label"><span/>{p.type} / {p.kind}</div><h1>{p.name}<br/><em>{p.subtitle}.</em></h1><p>{p.description}</p><a className="button button-light" href={p.href} target={p.demo?undefined:'_blank'} rel={p.demo?undefined:'noopener noreferrer'}>{p.demo?'Probar tienda online':'Visitar proyecto'} <ExternalLink size={16}/></a>{p.slug==='botic'&&<a className="button button-outline" href="/demos/cms/">Probar un CMS</a>}</div>
    <div className="case-visual">
     <div className="case-browser"><div className="browser-top"><span className="traffic"><i/><i/><i/></span><span>{p.name.toLowerCase()} / experiencia web</span><ExternalLink size={12}/></div>{p.slug==='north'?<div className="case-shop"><img src={p.image} alt={p.alt}/><h2>BEYOND<br/>THE<br/>ORDINARY.</h2><span>NØRTH.</span></div>:<img src={p.image} alt={p.alt}/>}</div>
     <div className="case-caption">{p.note}</div>
    </div>
  </section>
  <section className="shell case-details"><div><div className="section-label"><span/> LA EXPERIENCIA</div><h2>{p.slug==='speed'?'Una narrativa que acompaña el scroll.':p.slug==='botic'?'Contenido flexible, diseño consistente.':'De la colección al carrito.'}</h2></div><div className="case-features">{p.features.map((f,i)=><div key={f}><CheckCircle2 size={23}/><span>{f}</span></div>)}<p>{p.slug==='speed'?'Proyecto creativo desarrollado como exploración independiente de landing de producto. Su propuesta combina narrativa visual, efectos de desplazamiento y transiciones de interfaz.':p.slug==='botic'?'Experiencia profesional de Nicolás Luciuk en desarrollo y mantenimiento de aplicaciones con Next.js y Payload CMS. La demostración de CMS es independiente de Botic Partners.':'Una marca ficticia creada por Lucber Digital para demostrar una experiencia de tienda. Podés filtrar productos, elegir variantes, agregar al carrito y simular una compra sin pagos reales.'}</p></div></section>
  <section className="shell case-more"><h2>Seguí explorando.</h2><div>{projects.filter(x=>x.slug!==slug).map(x=><a key={x.slug} href={'/proyectos/'+x.slug+'/'}><img src={x.image} alt={x.alt}/><b>{x.name} {x.subtitle}</b><span>{x.type}</span></a>)}</div></section>
  <footer className="case-footer shell"><LucberLogo/><span>Lucber Digital · Argentina</span><a href="/#contacto">Hablemos de tu idea</a></footer>
 </main>
}
