'use client';
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import {ArrowUpRight, ExternalLink, ChevronLeft, ChevronRight, MoveRight} from 'lucide-react';
import {projects} from '@/lib/content';
import {quoteHref} from '@/lib/service-pages';
import './portfolio-gallery.css';

const projectHref = (p: typeof projects[number]) => p.href;
const projectAction = (p: typeof projects[number]) => !p.demo?'Visitar sitio':p.type==='E-commerce'?'Probar tienda':'Explorar demo';
const order = ['arista','austral','veta','pulso','botic'];
const gallery = [...projects].sort((a,b)=>(order.indexOf(a.slug)<0?order.length:order.indexOf(a.slug))-(order.indexOf(b.slug)<0?order.length:order.indexOf(b.slug)));
function offset(index:number,active:number,count:number) {
  return ((index-active+Math.floor(count/2)+count)%count)-Math.floor(count/2);
}

export default function Portfolio(){
 const [active,setActive]=useState(0);
 const selector=useRef<HTMLDivElement>(null);
 const gesture=useRef<{x:number;y:number}|null>(null);
 const dragged=useRef(false);
 const project=gallery[active];
 useEffect(()=>{const track=selector.current,button=track?.children[active] as HTMLElement|undefined;if(!track||!button)return;const a=track.getBoundingClientRect(),b=button.getBoundingClientRect();if(b.left<a.left||b.right>a.right){const delta=b.left<a.left?b.left-a.left:b.right-a.right;track.scrollBy({left:delta,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}},[active]);
 const move=(direction:number)=>setActive(i=>(i+direction+gallery.length)%gallery.length);
 const onKey=(e:KeyboardEvent<HTMLElement>)=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}
  else if(e.key==='Home'||e.key==='End'){e.preventDefault();setActive(e.key==='Home'?0:gallery.length-1)}
 };
 const start=(e:PointerEvent)=>{dragged.current=false;if(e.pointerType==='touch'||e.pointerType==='pen')gesture.current={x:e.clientX,y:e.clientY}};
 const end=(e:PointerEvent)=>{if(!gesture.current)return;const dx=e.clientX-gesture.current.x,dy=e.clientY-gesture.current.y;gesture.current=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.3){dragged.current=true;move(dx<0?1:-1)}};
 return <section id="proyectos" className="works-section portfolio-cinema">
  <div className="shell">
   <div className="section-label"><span/> PORTFOLIO SELECCIONADO</div>
   <div className="heading-row"><h2>Experiencia real.<br/><em>Probalo vos mismo.</em></h2><p>Una experiencia profesional y cuatro conceptos originales que podés explorar de principio a fin. Las operaciones en las demos son simuladas.</p></div>
   <div className="pc-gallery" role="region" aria-roledescription="galería de proyectos" aria-label="Explorar proyectos" onKeyDown={onKey}>
    <div className="pc-top"><div className="pc-count"><strong>{String(active+1).padStart(2,'0')}</strong><span>/ {String(gallery.length).padStart(2,'0')}</span></div><span className="pc-hint">Deslizá o elegí un proyecto</span><div className="pc-arrows"><button type="button" onClick={()=>move(-1)} aria-label="Proyecto anterior"><ChevronLeft size={22}/></button><button type="button" onClick={()=>move(1)} aria-label="Proyecto siguiente"><ChevronRight size={22}/></button></div></div>
    <div className="pc-stage" onPointerDown={start} onPointerUp={end} onPointerCancel={()=>{gesture.current=null}} onClickCapture={e=>{if(dragged.current){e.preventDefault();e.stopPropagation();dragged.current=false}}} style={{'--pc-glow':project.background} as CSSProperties}>
     <div className="pc-halo" aria-hidden="true"/>
     {gallery.map((p,i)=>{
       const d=offset(i,active,gallery.length),selected=d===0;
       return <article key={p.slug} className={'pc-card pc-card-'+p.slug} data-position={Math.max(-2,Math.min(2,d))} aria-hidden={Math.abs(d)>1} style={{'--pc-accent':p.color,'--pc-card-bg':p.background} as CSSProperties}>
        <div className="pc-browser" aria-hidden="true"><span><i/><i/><i/></span><span>{p.name.toLowerCase()} / {p.demo?'demo':'proyecto'}</span><ExternalLink size={12}/></div>
        <div className="pc-screen">
         <img src={p.image} alt={p.alt} loading="lazy" decoding="async" draggable={false} width="1500" height="1000"/>
         {p.slug!=='botic'&&<div className="pc-art-label" aria-hidden="true"><small>{p.type}</small><b>{p.name}<span>{p.subtitle}</span></b></div>}
         {selected?<a className="pc-open" href={projectHref(p)} target={p.demo?undefined:"_blank"} rel={p.demo?undefined:"noopener noreferrer"} aria-label={'Abrir '+p.name+' '+p.subtitle}><span><ArrowUpRight size={26}/></span></a>:<button type="button" className="pc-side-select" aria-hidden="true" tabIndex={-1} onClick={()=>setActive(i)} aria-label={'Seleccionar '+p.name+' '+p.subtitle}/>}
        </div>
       </article>
      })}
    </div>
    <div className="pc-details" aria-live="polite" aria-atomic="true">
     <div className="pc-project-intro"><span className="pc-kind"><i style={{background:project.color}}/>{project.kind} · {project.type}</span><h3 key={project.slug}>{project.name} <em>{project.subtitle}.</em></h3></div>
     <div className="pc-description"><p>{project.description}</p><div className="pc-features">{project.features.map(f=><span key={f}>{f}</span>)}</div><p className="pc-note">{project.note}</p></div>
     <div className="pc-actions"><a className="button button-light" href={projectHref(project)} target={project.demo?undefined:"_blank"} rel={project.demo?undefined:"noopener noreferrer"}>{projectAction(project)} <ArrowUpRight size={17}/></a><a className="pc-case" href={'/proyectos/'+project.slug+'/'}>Detalles del proyecto <MoveRight size={15}/></a><a className="pc-case" href={project.demo?quoteHref(project.type==='E-commerce'?'commerce':'landing'):'/demos/cms/'}>{project.demo?'Quiero algo así':'Probar CMS'} <MoveRight size={15}/></a></div>
    </div>
    <div className="pc-selector" ref={selector} aria-label="Elegí un proyecto">{gallery.map((p,i)=><button type="button" key={p.slug} aria-pressed={active===i} onClick={()=>setActive(i)}><img src={p.image} alt="" width="100" height="68" loading="lazy"/><span><strong>{p.name} {p.subtitle}</strong><small>{p.type}</small></span><ArrowUpRight className="pc-selected-icon" size={15}/></button>)}</div>
   </div>
   <div className="portfolio-bottom"><span>22 proyectos documentados en el portfolio profesional.</span><a className="text-action" href="https://portafolio-web-phi-five.vercel.app/" target="_blank" rel="noopener noreferrer">Explorar portfolio completo <ExternalLink size={16}/></a></div>
  </div>
 </section>
}
