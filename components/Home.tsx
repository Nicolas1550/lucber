'use client';
import { useEffect,useRef,useState } from 'react';
import dynamic from 'next/dynamic';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Menu,X,ArrowUpRight,ArrowDown,Check,Plus,Minus,Globe2,Smartphone,PanelTop,ShoppingBag,MessageCircle,Code2,ExternalLink,Layers,MousePointer2,MoveUpRight,Mail,ChevronDown,Monitor,SlidersHorizontal,CheckCircle2,ShieldCheck } from 'lucide-react';
import Portfolio from './Portfolio';
import { business,plans,projects,money,wa,faq } from '@/lib/content';
const Orbit=dynamic(()=>import('./Orbit'),{ssr:false});
const nav=[['Proyectos','#proyectos'],['Servicios','#servicios'],['Nosotros','#nosotros'],['Contacto','#contacto']];
function Brand({footer=false}:{footer?:boolean}){return <a href="#inicio" className={'brand '+(footer?'brand-footer':'')} aria-label="Lucber Digital, inicio"><span className="brand-symbol" aria-hidden="true"><i/><i/><i/></span><span>lucber<span className="brand-period">.</span><small>DIGITAL STUDIO</small></span></a>}
const serviceIcons=[PanelTop,Layers,ShoppingBag];
function Header(){
 const[open,setOpen]=useState(false);
 useEffect(()=>{if(!open)return;const handler=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false)};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler)},[open]);
 return <header className="header"><div className="shell nav-inner"><Brand/><nav className={open?'nav-links open':'nav-links'} aria-label="Navegación principal">{nav.map(([label,href])=><a href={href} key={href} onClick={()=>setOpen(false)}>{label}</a>)}</nav><a href={wa('¡Hola Lucber Digital! Quiero consultar por una web.')} className="nav-contact" aria-label="Hablemos por WhatsApp" target="_blank" rel="noopener noreferrer"><MessageCircle size={17}/> WhatsApp</a><button type="button" className="mobile-menu" aria-expanded={open} aria-label={open?'Cerrar menú':'Abrir menú'} onClick={()=>setOpen(!open)}>{open?<X size={25}/>:<Menu size={25}/>}</button></div></header>
}
function Hero(){
 const [i,setIndex]=useState(0);
 const project=projects[i];
 return <section className="hero" id="inicio">
 <div className="hero-image"><img src="/assets/hero-chrome.webp" width="1500" height="1000" alt="" fetchPriority="high"/><div className="hero-img-overlay"/><Orbit/></div>
 <div className="shell hero-inner"><div className="hero-copy"><div className="section-label hero-label"><span/> ESTUDIO DIGITAL INDEPENDIENTE · ARGENTINA</div>
 <h1 className="hero-title"><span>Tu web para</span><span>mostrar y</span><span className="accent-title">vender<span className="period">.</span></span></h1>
 <p>Creamos páginas y tiendas online para que tus clientes conozcan lo que hacés, te escriban o compren en el momento.</p>
 <div className="hero-actions"><a className="button button-accent" href="#servicios">Ver servicios y precios <ArrowDown size={17}/></a><a className="button button-outline" href="#proyectos">Ver proyectos</a></div>
 <div className="hero-price"><span>DISEÑO WEB PROFESIONAL</span><b>Desde $39.000 <small>ARS</small></b></div></div>
 <div className="spotlight">
 <a href={'/proyectos/'+project.slug+'/'} aria-live="polite"><img key={project.slug} src={project.image} alt=""/><span><small>{project.type}</small><strong>{project.name} {project.subtitle} <ArrowUpRight size={14}/></strong></span></a>
 <button aria-label="Mostrar otro proyecto" onClick={()=>setIndex((i+1)%projects.length)}><ArrowDown style={{transform:'rotate(-90deg)'}} size={20}/></button></div>
 <div className="hero-scroll"><a href="#proyectos"><span className="scroll-circle"><ArrowDown size={20}/></span> Deslizá para explorar</a><span>RÍO GRANDE · TIERRA DEL FUEGO</span></div></div>
 </section>}
function Services({choose}:{choose:(id:string)=>void}){
 return <section id="servicios" className="services-section"><div className="shell">
 <div className="section-label"><span/> SOLUCIONES DIGITALES</div>
 <div className="heading-row"><h2>Servicios y<br/><em>precios.</em></h2><p>¿Todavía no sabés cuál elegir?<br/><a className="text-action" href="#cotizador">Encontrá tu plan <ArrowDown size={16}/></a></p></div>
 <div className="service-list">{plans.map((p,i)=>{const Icon=serviceIcons[i];return <article className={'service-row service-'+i} key={p.id}>
 <div className="service-icon"><Icon size={35} strokeWidth={1.4}/></div><div className="service-name"><span>{p.label}</span><h3>{p.name}</h3><p>{p.description}</p></div>
 <ul className="service-features">{p.features.map(f=><li key={f}><Check size={16}/>{f}</li>)}</ul>
 <div className="service-price"><div><b>{money(p.price)}</b><small>ARS</small></div><button className={'button '+(i===1?'button-dark':'button-dark-outline')} onClick={()=>choose(p.id)}>Personalizar <ArrowDown size={15}/></button></div>
 </article>})}</div>
 <p className="service-terms">Confirmamos las funcionalidades, plazos, dominio, hosting y condiciones comerciales en una propuesta antes de iniciar.</p>
 </div></section>
}
function Calculator({planId,setPlan}:{planId:string,setPlan:(v:string)=>void}){
 const [brand,setBrand]=useState('');
 const [idea,setIdea]=useState('');
 const index=Math.max(0,plans.findIndex(p=>p.id===planId));
 const selected=plans[index];
 const goals=['Recibir consultas','Editar mi contenido','Vender productos'];
 const examples=['Por ejemplo, mostrar mis trabajos y recibir pedidos por WhatsApp','Por ejemplo, publicar novedades y actualizar fotos','Por ejemplo, vender ropa por talle y color'];
 const message=['¡Hola Lucber Digital!'+(brand.trim()?' Mi negocio es '+brand.trim()+'.':''),'Quiero '+goals[index].toLowerCase()+'.','Me interesa '+selected.name+' ('+money(selected.price)+' ARS).',idea.trim(),'¿Qué necesitan para empezar?'].filter(Boolean).join('\n');
 return <section className="quote-section" id="cotizador"><div className="shell quote-grid">
 <div className="quote-copy"><div className="section-label"><span/> ARMÁ TU CONSULTA</div><h2>¿Qué querés<br/>lograr<span className="period">?</span></h2>
 <div className="quote-options" role="group" aria-label="Objetivo de la web">{plans.map((p,i)=>{const Icon=serviceIcons[i];return <button key={p.id} onClick={()=>setPlan(p.id)} className={i===index?'selected':''} aria-pressed={i===index}><Icon size={21}/>{goals[i]}{i===index?<CheckCircle2 size={20}/>:<span className="radio-icon"/>}</button>})}</div></div>
 <div className="quote-result"><header aria-live="polite"><span className="quote-caption">TE RECOMENDAMOS</span><h3>{selected.name}</h3><b>{money(selected.price)} <small>ARS</small></b><p>{selected.use}</p></header>
 <label>Tu negocio <small>(opcional)</small><input value={brand} maxLength={75} onChange={e=>setBrand(e.target.value)} placeholder="Nombre o rubro"/></label>
 <label>¿Qué tenés en mente? <small>(opcional)</small><textarea value={idea} maxLength={400} onChange={e=>setIdea(e.target.value)} rows={2} placeholder={examples[index]}/></label>
 <details><summary>Ver mensaje antes de enviarlo</summary><p>{message}</p></details>
 <a className="button button-accent" href={wa(message)} target="_blank" rel="noopener noreferrer"><MessageCircle size={19}/> Abrir WhatsApp</a></div>
 </div></section>
}
function Benefits(){
 return <section className="benefit-section"><div className="shell">
 <div className="section-label"><span/> DISEÑO QUE FUNCIONA</div><div className="heading-row"><h2>Lo que está detrás<br/>de una buena web<span className="period">.</span></h2><p>La forma importa. Pero el valor real está en una experiencia clara, funcional y alineada con tu negocio.</p></div>
 <div className="bento-grid">
 <article className="bento bento-mobile"><div><Smartphone size={25}/><h3>En cada pantalla.</h3><p>Diseño adaptable, jerarquía clara y experiencias cómodas desde cualquier pantalla.</p></div><div className="responsive-graphic"><div className="responsive-desktop"><div className="mini-top"><i/><i/><i/></div><img src="/assets/speed.webp" alt="Vista de escritorio de SPEED" loading="lazy"/></div><div className="responsive-phone"><span/><img src="/assets/speed.webp" alt="" loading="lazy"/></div></div></article>
 <article className="bento bento-brand"><div><Layers size={25}/><h3>Una identidad propia.</h3><p>Elegimos tipografías, colores y formas que tus clientes reconozcan.</p></div><div className="brand-graphic"><span>Aa.</span><div><i/><i/><i/></div><small>TIPOGRAFÍA / COLOR / SISTEMA</small></div></article>
 <article className="bento bento-cms"><div><SlidersHorizontal size={24}/><h3>Contenido que controlás.</h3><p>Probá cómo funciona un panel de gestión, con una demo editable en vivo.</p><a className="text-action" href="/demos/cms/">Probar demo CMS <ExternalLink size={16}/></a></div><div className="cms-graphic"><div className="cms-mini-sidebar"><span/><i/><i/><i/><i/></div><div className="cms-mini-main"><b>Editar página</b><span>Título principal</span><div>Espacios para vivir mejor.</div><span>Descripción</span><div className="fake-field"><i/><i/></div><small>Guardar cambios</small></div></div></article>
 <article className="bento bento-technical"><div><Code2 size={25}/><h3>Tecnología con criterio.</h3><p>Buenas prácticas de rendimiento, accesibilidad y SEO desde la base del proyecto.</p></div><div className="code-graphic"><span><i/> diseño</span><span><i/> desarrollo</span><span><i/> calidad</span><span><i/> publicación</span></div></article>
 <article className="bento bento-conversion"><div><MousePointer2 size={25}/><h3>Diseñamos para la acción.</h3><p>Recorridos comerciales claros, con menos fricción para consultar o comprar.</p></div><div className="conversion-graphic"><span>DESCUBRIR</span><span>EXPLORAR</span><b>CONTACTAR <MessageCircle size={17}/></b></div></article>
 </div></div></section>
}
function About(){return <section id="nosotros" className="about-section"><div className="shell about-grid"><div className="about-photo"><img src="/assets/photo-profile.webp" alt="Nicolás Luciuk, desarrollador Full Stack" loading="lazy" width="720" height="960"/><div className="portrait-caption"><b>Nicolás Luciuk</b><span>Full Stack Developer · Product Engineer</span></div></div><div className="about-copy"><div className="section-label"><span/> DETRÁS DEL CÓDIGO</div><h2>Ingeniería.<br/><em>Visión creativa.</em></h2><p>Lucber Digital es un estudio independiente que une diseño, estrategia y tecnología. Queremos que tu negocio tenga una presencia digital que se sienta tan profesional como lo que ofrecés.</p><p>Detrás de Lucber está Nicolás Luciuk, desarrollador Full Stack orientado a producto, con experiencia en e-commerce, CMS, plataformas digitales y automatización de pruebas, colaborando con equipos de Argentina, Canadá, España y Francia.</p><div className="about-stats"><div><b>4+</b><span>Años de experiencia</span></div><div><b>22</b><span>Proyectos documentados</span></div><div><b>4</b><span>Países en su trayectoria</span></div></div><div className="tech-list">{['React','Next.js','Payload CMS','TypeScript','FastAPI','Cypress'].map(t=><span key={t}>{t}</span>)}</div><a className="button button-outline" href={business.portfolio} target="_blank" rel="noopener noreferrer">Conocé mi portfolio profesional <ExternalLink size={16}/></a></div></div></section>}
const steps=[['Descubrimiento','Conocemos tu negocio, tu público y los objetivos del proyecto.'],['Diseño','Definimos una propuesta visual y una experiencia alineada a tu identidad.'],['Desarrollo','Construimos la solución funcional y revisamos sus flujos principales.'],['Lanzamiento','Preparamos la publicación y revisamos el resultado con vos.']];
function Process(){return <section className="process-section"><div className="shell"><div className="section-label"><span/> NUESTRO PROCESO</div><div className="heading-row"><h2>Una idea.<br/><em>Una dirección.</em></h2><p>Un recorrido claro y cercano, de la primera conversación al lanzamiento.</p></div><div className="process-grid"><div className="process-track"><div/></div>{steps.map(([name,desc],i)=><article key={name} className="process-step"><span className="step-num">0{i+1}</span><h3>{name}</h3><p>{desc}</p></article>)}</div></div></section>}
function Faq(){return <section id="faq" className="faq-section"><div className="shell faq-grid"><div><div className="section-label"><span/> PREGUNTAS FRECUENTES</div><h2>Todo claro<br/>desde el<br/><em>principio.</em></h2><p>¿Tenés otra consulta? Hablemos.</p><a className="button button-dark" href={wa('Hola Lucber Digital, tengo una consulta.')} target="_blank" rel="noopener noreferrer"><MessageCircle size={19}/> Consultar por WhatsApp</a></div><div className="faq-list">{faq.map(([q,a])=><details key={q}><summary>{q}<span><Plus size={20}/><Minus size={20}/></span></summary><p>{a}</p></details>)}</div></div></section>}
function Contact({planId}:{planId:string}) {
 const [service,setService]=useState(planId);
 useEffect(()=>setService(planId),[planId]);
 function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();let d=new FormData(e.currentTarget);const plan=plans.find(p=>p.id===d.get('service'));const text=['¡Hola Lucber Digital! Quiero consultar por una web.','Nombre: '+d.get('name'),'Negocio: '+(d.get('business')||'Sin definir'),'Servicio: '+(plan?.name||'Todavía no sé'),'Proyecto: '+d.get('idea')].join('\n');window.dispatchEvent(new CustomEvent('lucber:analytics',{detail:{event:'whatsapp_contact',service:plan?.id||'unknown'}}));window.open(wa(text),'_blank','noopener,noreferrer')}
 return <section id="contacto" className="contact-section"><div className="shell contact-grid"><div><div className="section-label"><span/> TU PRÓXIMO PASO</div><h2>Hablemos de<br/><em>tu web<span>.</span></em></h2><p>Contanos tu idea. Nos encargamos de transformar tus objetivos en una experiencia que proyecte tu negocio.</p><div className="contact-methods"><a href={wa('Hola Lucber Digital, quiero consultar por una web.')} target="_blank" rel="noopener noreferrer"><MessageCircle size={20}/><span><small>WHATSAPP</small>{business.displayPhone}</span></a><a href={'mailto:'+business.email}><Mail size={20}/><span><small>EMAIL</small>{business.email}</span></a></div></div>
 <form className="contact-form" onSubmit={submit}><h3>Contanos tu idea.</h3><div className="form-row"><label>Tu nombre<input name="name" required placeholder="Nombre y apellido" autoComplete="name"/></label><label>Tu negocio<input name="business" placeholder="Nombre de tu marca" autoComplete="organization"/></label></div><label>Servicio de interés<select name="service" value={service} onChange={e=>setService(e.target.value)}><option value="">Todavía no sé</option>{plans.map(p=><option value={p.id} key={p.id}>{p.name} — {money(p.price)}</option>)}</select></label><label>Tu idea<textarea rows={4} name="idea" placeholder="¿Qué te gustaría construir?" required/></label><button className="button button-accent" type="submit"><MessageCircle size={19}/> Enviar consulta por WhatsApp</button><small className="form-help">Abrimos WhatsApp con el mensaje preparado. Vos decidís cuándo enviarlo.</small></form></div></section>
}
function Footer(){return <footer className="footer"><div className="shell footer-top"><Brand footer/><div className="footer-nav">{nav.map(([s,h])=><a key={h} href={h}>{s}</a>)}</div><a href={business.portfolio} target="_blank" rel="noopener noreferrer">Portfolio profesional <ExternalLink size={15}/></a></div><div className="shell footer-word" aria-hidden="true">LUCBER<span>.</span>DIGITAL</div><div className="shell footer-bottom"><span>© {new Date().getFullYear()} Lucber Digital. {business.location}.</span><a href="#inicio">Volver arriba</a></div></footer>}
export default function Home(){
 const [plan,setPlan]=useState('landing'),main=useRef<HTMLElement>(null);
 function choose(id:string){setPlan(id);document.querySelector('#cotizador')?.scrollIntoView({behavior:'smooth',block:'start'});}
 useEffect(()=>{const mainEl=main.current;if(!mainEl)return;gsap.registerPlugin(ScrollTrigger);const mm=gsap.matchMedia();mm.add('(prefers-reduced-motion: no-preference)',()=>{const ctx=gsap.context(()=>{gsap.from('.hero-title > span',{y:56,opacity:0,stagger:.12,duration:.85,ease:'power3.out'});gsap.from('.hero-copy > p, .hero-actions, .hero-price',{opacity:0,y:20,stagger:.1,duration:.65,delay:.45});gsap.to('.process-track > div',{scaleX:1,ease:'none',scrollTrigger:{trigger:'.process-grid',start:'top 86%',end:'bottom 58%',scrub:true}});gsap.utils.toArray<HTMLElement>('.service-row, .bento, .process-step').forEach(el=>gsap.from(el,{y:26,opacity:0,duration:.6,ease:'power2.out',scrollTrigger:{trigger:el,start:'top 92%',once:true}}))},mainEl);return()=>ctx.revert()});return()=>mm.revert()},[]);
 return <><a href="#main" className="skip-link">Saltar al contenido</a><Header/><main id="main" ref={main}><Hero/><div className="capability-strip"><div className="shell"><span><Globe2 size={19}/> DISEÑO WEB</span><span><Code2 size={19}/> DESARROLLO FULL STACK</span><span><Layers size={19}/> CMS</span><span><ShoppingBag size={19}/> E-COMMERCE</span></div></div><Portfolio/><Services choose={choose}/><Calculator planId={plan} setPlan={setPlan}/><Benefits/><About/><Process/><Faq/><Contact planId={plan}/></main><Footer/></>
}
