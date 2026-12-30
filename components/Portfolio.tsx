'use client';
import {useEffect,useRef,useState} from 'react';
import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import { ArrowUpRight,ChevronLeft,ChevronRight,ExternalLink } from 'lucide-react';
import {projects,wa} from '@/lib/content';

function WorkVisual({index}:{index:number}) {
 const p=projects[index];
 if(p.demo)return <div className={'preview demo-preview '+p.slug+'-preview'}><div className="browser-top"><span className="traffic"><i/><i/><i/></span><span>{p.slug==='veta'?'veta / casa y objetos':'pulso / tecnología'}</span><ExternalLink size={12}/></div><div className="portfolio-shop-preview"><div className="portfolio-shop-navbar"><b>{p.slug==='veta'?'veta.':'PULSO'}</b><span>Catálogo &nbsp; Carrito (0)</span></div><div className="portfolio-shop-hero"><img src={p.image} alt={p.alt}/><div><strong>{p.slug==='veta'?'Habitar con calma.':'Tu setup. Otro nivel.'}</strong><span>{p.slug==='veta'?'Descubrir colección':'Explorar productos'}</span></div></div></div></div>;
 return <div className="preview botic-preview"><div className="browser-top"><span className="traffic"><i/><i/><i/></span><span>boticpartners.com</span><ExternalLink size={12}/></div><div className="preview-image"><img src={p.image} alt={p.alt}/></div></div>
}
export default function Portfolio(){
 const rail=useRef<HTMLDivElement>(null);
 const [slide,setSlide]=useState(0);
 const root=useRef<HTMLElement>(null),stage=useRef<HTMLDivElement>(null),track=useRef<HTMLDivElement>(null),panels=useRef<HTMLDivElement[]>([]),progress=useRef<HTMLDivElement>(null);
 const [active,setActive]=useState(0);const activeRef=useRef(0),triggerRef=useRef<ScrollTrigger|null>(null);
 useEffect(()=>{
 const rootEl=root.current,trackEl=track.current,progressEl=progress.current,cardEls=panels.current.filter(Boolean);
 if(!rootEl || !trackEl || !progressEl || cardEls.length!==3)return;
 gsap.registerPlugin(ScrollTrigger);
 const ctx=gsap.context(()=>{
 const mm=gsap.matchMedia();
 mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)',()=>{
  const change=(position:number)=>{
   cardEls.forEach((el,i)=>{
    const t=i-position,angle=t*.92,abs=Math.abs(t);
    gsap.set(el,{xPercent:Math.sin(angle)*29,yPercent:Math.sin(angle)*65,z:-abs*245,rotateX:-t*24,rotateY:t*-15,rotateZ:-t*8,scale:Math.max(.70,1-abs*.15),opacity:Math.max(0,1-abs*.47),zIndex:Math.round(100-abs*15),pointerEvents:Math.round(position)===i?'auto':'none'});
   });
   gsap.set(progressEl,{scaleX:(position+1)/3});
   const index=Math.round(position);if(activeRef.current!==index){activeRef.current=index;setActive(index);}
  };
  change(0);
  const tween=gsap.to({value:0},{value:2,duration:1,ease:'none',scrollTrigger:{trigger:trackEl,start:'top top+=74',end:()=>'+='+Math.round(window.innerHeight*1.8),pin:trackEl,pinSpacing:true,scrub:.45,invalidateOnRefresh:true},onUpdate:function(){const obj=this.targets()[0] as {value:number};change(obj.value)}});
  triggerRef.current=tween.scrollTrigger||null;
  return()=>{triggerRef.current=null;gsap.set(cardEls,{clearProps:'all'});gsap.set(progressEl,{clearProps:'all'});activeRef.current=0;setActive(0)};
 });
 return()=>mm.revert();
 },rootEl);
 return()=>ctx.revert();
 },[]);
 const jump=(i:number)=>{
 const st=triggerRef.current;
 if(st){window.scrollTo({top:st.start+Math.max(1,Math.min(st.end-st.start-1,(st.end-st.start)*(i/2))),behavior:'smooth'})}
 else{activeRef.current=i;setActive(i);panels.current[i]?.scrollIntoView({block:'center',behavior:'smooth'})}
 };
 const p=projects[active];
 return <section id="proyectos" className="works-section" ref={root}>
 <div className="shell works-heading">
  <div className="section-label"><span/>PORTFOLIO SELECCIONADO</div>
  <div className="heading-row"><h2>Experiencia real.<br/><em>Tiendas que podés probar.</em></h2><p>Conocé la experiencia en desarrollo de Botic Partners y probá dos tiendas online interactivas con carrito y medios de pago de demostración.</p></div>
 </div>
 <div ref={track} className="work-pin">
 <div ref={stage} className="shell desktop-work">
  <div className="work-copy" key={p.slug}>
   <div className="work-label"><span style={{background:p.color}}/> {p.type.toUpperCase()} <span className="work-divider"/> {p.kind}</div>
   <h3>{p.name}<span>{p.subtitle}.</span></h3><p>{p.description}</p>
   <div className="work-features">{p.features.map(f=><span key={f}>{f}</span>)}</div>
   <div className="work-ctas"><a className="button button-light" href={p.demo?p.href:'/proyectos/'+p.slug+'/'}>{p.demo?'Probar tienda online':'Explorar proyecto'} <ArrowUpRight size={17}/></a><a className="work-link" href={wa('Hola Lucber Digital, me interesa una web como '+p.name+'.')} target="_blank" rel="noopener noreferrer">Quiero algo así</a></div>
   <a className="text-action" href={p.demo?'/proyectos/'+p.slug+'/':'/demos/cms/'}>{p.demo?'Ver detalles del proyecto':'Probar el editor CMS'} <ArrowUpRight size={16}/></a><span className="work-note">{p.note}</span>
  </div>
  <div className="work-stage">
   <div className="stage-orbit stage-orbit-one"/><div className="stage-orbit stage-orbit-two"/>
   {projects.map((project,i)=><div key={project.slug} ref={el=>{if(el)panels.current[i]=el;}} className={'work-panel work-panel-'+i} aria-hidden={active!==i} style={{'--project-bg':project.background,'--project-glow':project.color} as React.CSSProperties}>
     <a href={project.demo?project.href:'/proyectos/'+project.slug+'/'} tabIndex={active===i?0:-1} aria-label={'Explorar '+project.name}><WorkVisual index={i}/></a>
     <div className="panel-bottom"><b>{project.name} {project.subtitle}</b><span>{project.type}</span></div>
   </div>)}
  </div>
  <div className="work-navigation"><div className="work-count"><b>0{active+1}</b><span>/ 03</span></div><div className="work-progress"><div ref={progress}/></div><div className="work-tabs">{projects.map((pr,i)=><button className={active===i?'chosen':''} aria-pressed={active===i} onClick={()=>jump(i)} key={pr.slug}>{pr.name}</button>)}</div><div className="work-arrows"><button aria-label="Proyecto anterior" onClick={()=>jump(Math.max(0,active-1))} disabled={active===0}><ChevronLeft size={20}/></button><button aria-label="Proyecto siguiente" onClick={()=>jump(Math.min(2,active+1))} disabled={active===2}><ChevronRight size={20}/></button></div></div>
 </div>
 </div>
 <div className="shell rail-controls">{projects.map((pr,i)=><button key={pr.slug} aria-pressed={i===slide} onClick={()=>{const row=rail.current;if(row)row.scrollTo({left:i*(row.clientWidth+20),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}}>{pr.name}</button>)}</div>
 <div className="shell mobile-work" ref={rail} onScroll={e=>{const row=e.currentTarget;setSlide(Math.round(row.scrollLeft/(row.clientWidth+20)))}}>{projects.map((pr,i)=><article key={pr.slug}><div className="mobile-work-visual" style={{background:pr.background}}><a href={pr.demo?pr.href:'/proyectos/'+pr.slug+'/'}><WorkVisual index={i}/></a></div><div className="mobile-work-copy"><div className="work-label">{pr.type} · {pr.kind}</div><h3>{pr.name} {pr.subtitle}.</h3><p>{pr.description}</p><a className="button button-light" href={pr.demo?pr.href:'/proyectos/'+pr.slug+'/'}>{pr.demo?'Probar tienda online':'Ver proyecto'} <ArrowUpRight size={16}/></a><a className="text-action" href={pr.demo?'/proyectos/'+pr.slug+'/':'/demos/cms/'}>{pr.demo?'Ver detalles del proyecto':'Probar el editor CMS'} <ArrowUpRight size={15}/></a><p className="work-note">{pr.note}</p></div></article>)}</div>
 <div className="shell portfolio-bottom"><span>22 proyectos documentados en el portfolio profesional.</span><a className="text-action" href="https://portafolio-web-phi-five.vercel.app/" target="_blank" rel="noopener noreferrer">Explorar portfolio completo <ExternalLink size={17}/></a></div>
 </section>
}
