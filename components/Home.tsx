'use client';
import { useEffect,useRef,useState } from 'react';
import dynamic from 'next/dynamic';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Menu,X,ArrowUpRight,ArrowDown,Check,Plus,Minus,Globe2,Smartphone,PanelTop,ShoppingBag,MessageCircle,Code2,ExternalLink,Layers,MousePointer2,MoveUpRight,Mail,ChevronDown,Monitor,SlidersHorizontal,CheckCircle2,ShieldCheck,UserRound,UsersRound } from 'lucide-react';
import Portfolio from './Portfolio';
import SocialLinks from './SocialLinks';
import SmartCalculator from './SmartCalculator';
import MarketingServices from './MarketingServices';
import GrowthHub from './GrowthHub';
import CrmToggle from './CrmToggle';
import {CurrencySwitch,CurrencyNote,useCurrency} from './CurrencyProvider';
import {marketingTiers,commercialOffers,crmAddon,findOffer,offerPriceLabel,offersFor,offerWithCrm} from '@/lib/offers';
import {LucberLogo} from './LucberLogo';
import { business,plans,projects,wa,faq } from '@/lib/content';
const Orbit=dynamic(()=>import('./Orbit'),{ssr:false});
const nav=[['Proyectos','#proyectos'],['Servicios','#servicios'],['Marketing','#marketing'],['Herramientas','#herramientas'],['Nosotros','#nosotros'],['Contacto','#contacto']];
const serviceIcons=[PanelTop,Layers,ShoppingBag];
function Header(){
 const[open,setOpen]=useState(false);
 useEffect(()=>{if(!open)return;const handler=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false)};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler)},[open]);
 return <header className="header"><div className="shell nav-inner"><LucberLogo/><nav className={open?'nav-links open':'nav-links'} aria-label="Navegación principal">{nav.map(([label,href])=><a href={href} key={href} onClick={()=>setOpen(false)}>{label}</a>)}<a className="nav-mobile-contact" href={wa("¡Hola Lucber Digital! Quiero consultar por sus servicios.")} target="_blank" rel="noopener noreferrer" onClick={()=>setOpen(false)}>WhatsApp</a></nav><CurrencySwitch/><a className="nav-client" href="/clientes/" aria-label="Área de clientes"><UserRound size={17}/><span>Clientes</span></a><a href={wa('¡Hola Lucber Digital! Quiero consultar por sus servicios.')} className="nav-contact" aria-label="Hablemos por WhatsApp" target="_blank" rel="noopener noreferrer"><MessageCircle size={17}/> WhatsApp</a><button type="button" className="mobile-menu" aria-expanded={open} aria-label={open?'Cerrar menú':'Abrir menú'} onClick={()=>setOpen(!open)}>{open?<X size={25}/>:<Menu size={25}/>}</button></div></header>
}
function Hero(){
 const {amount,currency}=useCurrency();
 const [i,setIndex]=useState(0);
 const project=projects[i];
 return <section className="hero" id="inicio">
 <div className="hero-image"><img src="/assets/hero-chrome.webp" width="1500" height="1000" alt="" fetchPriority="high"/><div className="hero-img-overlay"/><Orbit/></div>
 <div className="shell hero-inner"><div className="hero-copy"><div className="section-label hero-label"><span/> ESTUDIO DIGITAL INDEPENDIENTE · ARGENTINA</div>
 <h1 className="hero-title"><span>Tu negocio.</span><span>Más visible,</span><span className="accent-title">más digital<span className="period">.</span></span></h1>
 <p>Creamos páginas web, tiendas online y contenido para redes. Sumamos publicidad digital para conectar tu negocio con más personas.</p>
 <div className="hero-actions"><a className="button button-accent" href="#servicios">Ver servicios y precios <ArrowDown size={17}/></a><a className="button button-outline" href="#marketing">Ver marketing</a></div>
 <div className="hero-price"><div><span>DESARROLLO WEB</span><b>Desde {amount(plans[0].price)} <small>{currency}</small></b><small>Pago único</small></div><div><span>MARKETING</span><b>Desde {amount(marketingTiers[0].price)} <small>{currency}</small></b><small>Por mes</small></div></div><CurrencyNote/></div>
 <div className="spotlight">
 <a href={'/proyectos/'+project.slug+'/'} aria-live="polite"><img key={project.slug} src={project.image} alt=""/><span><small>{project.type}</small><strong>{project.name} {project.subtitle} <ArrowUpRight size={14}/></strong></span></a>
 <button aria-label="Mostrar otro proyecto" onClick={()=>setIndex((i+1)%projects.length)}><ArrowDown style={{transform:'rotate(-90deg)'}} size={20}/></button></div>
 <div className="hero-scroll"><a href="#proyectos"><span className="scroll-circle"><ArrowDown size={20}/></span> Deslizá para explorar</a><span>RÍO GRANDE · TIERRA DEL FUEGO</span></div></div>
 </section>}
function Services({choose,withCrm,onCrmChange}:{choose:(id:string)=>void;withCrm:boolean;onCrmChange:(value:boolean)=>void}){
 const {amount,price,currency}=useCurrency();
 const offers=offersFor('web',false,withCrm);
 return <section id="servicios" className="services-section"><div className="shell">
 <div className="section-label"><span/> SOLUCIONES DIGITALES</div>
 <div className="heading-row"><h2>Desarrollo web<br/><em>a tu medida.</em></h2><p>Pago único por el desarrollo de tu web.<br/><a className="text-action" href="#marketing">Conocé los packs con marketing <ArrowDown size={16}/></a></p></div>
 <section className={'service-crm-panel'+(withCrm?' crm-enabled':'')} aria-labelledby="service-crm-title">
  <div className="service-crm-head"><span className="service-crm-icon"><UsersRound size={26}/></span><div><h3 id="service-crm-title">Tu web y tus clientes, conectados.</h3><p>Sumá un CRM privado a cualquiera de los tres servicios y organizá tu negocio desde un solo lugar.</p></div><CrmToggle checked={withCrm} onChange={onCrmChange}/></div>
  <ul className="service-crm-features">{crmAddon.features.map(f=><li key={f}><Check size={15}/>{f}</li>)}</ul>
  <p className="service-crm-scope">{crmAddon.conditions}</p>
 </section>
 <div className="service-list">{plans.map((p,i)=>{const Icon=serviceIcons[i],offer=offers[i];return <article className={'service-row service-'+i} key={p.id}>
 <div className="service-icon"><Icon size={35} strokeWidth={1.4}/></div><div className="service-name"><span>{p.label}</span><h3>{p.name}</h3><p>{p.description}</p></div>
 <ul className="service-features">{p.features.map(f=><li key={f}><Check size={16}/>{f}</li>)}{withCrm&&<li className="service-crm-included"><UsersRound size={16}/> CRM integrado incluido</li>}</ul>
 <div className="service-price"><div className="service-price-main" aria-live="polite"><b>{amount(offer.price)}</b><small>{currency}</small></div>{withCrm&&<div className="service-crm-breakdown"><span>Web: {price(p.price)}</span><span>CRM: +{price(crmAddon.price)}</span></div>}<button className={'button '+(i===1?'button-dark':'button-dark-outline')} onClick={()=>choose(offer.id)}>Personalizar <ArrowDown size={15}/></button></div>
 </article>})}</div>
 <p className="service-terms">Confirmamos las funcionalidades, plazos, dominio, hosting y condiciones comerciales en una propuesta antes de iniciar.</p>
 </div></section>
}
function Benefits(){
 return <section className="benefit-section"><div className="shell">
 <div className="section-label"><span/> DISEÑO QUE FUNCIONA</div><div className="heading-row"><h2>Lo que está detrás<br/>de una buena web<span className="period">.</span></h2><p>La forma importa. Pero el valor real está en una experiencia clara, funcional y alineada con tu negocio.</p></div>
 <div className="bento-grid">
 <article className="bento bento-mobile"><div><Smartphone size={25}/><h3>En cada pantalla.</h3><p>Diseño adaptable, jerarquía clara y experiencias cómodas desde cualquier pantalla.</p></div><div className="responsive-graphic"><div className="responsive-desktop"><div className="mini-top"><i/><i/><i/></div><img src="/assets/stores/veta/hero.webp" alt="Vista de tienda online VETA" loading="lazy"/></div><div className="responsive-phone"><span/><img src="/assets/stores/veta/hero.webp" alt="" loading="lazy"/></div></div></article>
 <article className="bento bento-brand"><div><Layers size={25}/><h3>Una identidad propia.</h3><p>Elegimos tipografías, colores y formas que tus clientes reconozcan.</p></div><div className="brand-graphic"><span>Aa.</span><div><i/><i/><i/></div><small>TIPOGRAFÍA / COLOR / SISTEMA</small></div></article>
 <article className="bento bento-cms"><div><SlidersHorizontal size={24}/><h3>Contenido que controlás.</h3><p>Probá un CMS inmobiliario: editá propiedades, precios y fotos sin programar.</p><a className="text-action" href="/demos/cms/">Probar demo CMS <ExternalLink size={16}/></a></div><div className="cms-graphic"><div className="cms-mini-sidebar"><span/><i/><i/><i/><i/></div><div className="cms-mini-main"><b>Editar propiedad</b><span>Título</span><div>Departamento luminoso</div><span>Precio (USD)</span><div>80.000</div><small>Guardar cambios</small></div></div></article>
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
 const {price,currency,note}=useCurrency();
 useEffect(()=>setService(planId),[planId]);
 function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();let d=new FormData(e.currentTarget);const plan=findOffer(d.get('service'));const text=['¡Hola Lucber Digital! Quiero consultar por sus servicios.','Nombre: '+d.get('name'),'Negocio: '+(d.get('business')||'Sin definir'),'Servicio: '+(plan?.name||'Todavía no sé'),plan?'Precio orientativo: '+offerPriceLabel(plan,price):'',currency==='USD'?note:'','Proyecto: '+d.get('idea')].join('\n');window.dispatchEvent(new CustomEvent('lucber:analytics',{detail:{event:'whatsapp_contact',service:plan?.id||'unknown'}}));window.open(wa(text),'_blank','noopener,noreferrer')}
 return <section id="contacto" className="contact-section"><div className="shell contact-grid"><div><div className="section-label"><span/> TU PRÓXIMO PASO</div><h2>Hablemos de<br/><em>tu negocio<span>.</span></em></h2><p>Contanos tu idea. Nos encargamos de transformar tus objetivos en una experiencia que proyecte tu negocio.</p><div className="contact-methods"><a href={wa('Hola Lucber Digital, quiero consultar por sus servicios.')} target="_blank" rel="noopener noreferrer"><MessageCircle size={20}/><span><small>WHATSAPP</small>{business.displayPhone}</span></a><a href={'mailto:'+business.email}><Mail size={20}/><span><small>EMAIL</small>{business.email}</span></a></div><SocialLinks/></div>
 <form className="contact-form" onSubmit={submit}><h3>Contanos tu idea.</h3><div className="form-row"><label>Tu nombre<input name="name" required placeholder="Nombre y apellido" autoComplete="name"/></label><label>Tu negocio<input name="business" placeholder="Nombre de tu marca" autoComplete="organization"/></label></div><label>Servicio de interés<select name="service" value={service} onChange={e=>setService(e.target.value)}><option value="">Todavía no sé</option>{commercialOffers.map(p=><option value={p.id} key={p.id}>{p.name} — {offerPriceLabel(p,price)}</option>)}</select></label><label>Tu idea<textarea rows={4} name="idea" placeholder="¿Qué necesitás: web, redes o publicidad?" required/></label><button data-track="ignore" className="button button-accent" type="submit"><MessageCircle size={19}/> Enviar consulta por WhatsApp</button><small className="form-help">Abrimos WhatsApp con el mensaje preparado. Vos decidís cuándo enviarlo.</small></form></div></section>
}
function Footer(){return <footer className="footer"><div className="shell footer-top"><LucberLogo footer/><div className="footer-nav">{nav.map(([s,h])=><a key={h} href={h}>{s}</a>)}</div><a href={business.portfolio} target="_blank" rel="noopener noreferrer">Portfolio profesional <ExternalLink size={15}/></a></div><div className="shell footer-social"><SocialLinks footer/></div><div className="shell footer-bottom"><span>© {new Date().getFullYear()} Lucber Digital. {business.location}.</span><a href="/clientes/">Área de clientes</a><a href="/privacidad/">Privacidad y estadísticas</a><a href="#inicio">Volver arriba</a></div></footer>}
export default function Home(){
 const [plan,setPlanId]=useState('landing'),[withCrm,setWithCrm]=useState(false),main=useRef<HTMLElement>(null);
 function setPlan(id:string){const offer=findOffer(id);if(!offer)return;if(offer.webPrice)setWithCrm(offer.crm);setPlanId(id)}
 function toggleCrm(value:boolean,kind:'web'|'pack'){setWithCrm(value);setPlanId(current=>{const offer=findOffer(current);return offer?.webPrice?offerWithCrm(offer,value).id:offersFor(kind,false,value)[0].id})}
 function choose(id:string){setPlan(id);document.querySelector('#cotizador')?.scrollIntoView({behavior:'smooth',block:'start'});}
 useEffect(()=>{const mainEl=main.current;if(!mainEl)return;gsap.registerPlugin(ScrollTrigger);const mm=gsap.matchMedia();mm.add('(prefers-reduced-motion: no-preference)',()=>{const ctx=gsap.context(()=>{gsap.from('.hero-title > span',{y:56,opacity:0,stagger:.12,duration:.85,ease:'power3.out'});gsap.from('.hero-copy > p, .hero-actions, .hero-price',{opacity:0,y:20,stagger:.1,duration:.65,delay:.45});gsap.to('.process-track > div',{scaleX:1,ease:'none',scrollTrigger:{trigger:'.process-grid',start:'top 86%',end:'bottom 58%',scrub:true}});gsap.utils.toArray<HTMLElement>('.service-row, .bento, .process-step').forEach(el=>gsap.from(el,{y:26,opacity:0,duration:.6,ease:'power2.out',scrollTrigger:{trigger:el,start:'top 92%',once:true}}))},mainEl);return()=>ctx.revert()});return()=>mm.revert()},[]);
 return <><a href="#main" className="skip-link">Saltar al contenido</a><Header/><main id="main" ref={main}><Hero/><div className="capability-strip"><div className="shell"><span><Globe2 size={19}/> DISEÑO WEB</span><span><ShoppingBag size={19}/> E-COMMERCE Y CMS</span><span><Layers size={19}/> MARKETING DIGITAL</span><span><MousePointer2 size={19}/> META ADS</span></div></div><Portfolio/><Services choose={choose} withCrm={withCrm} onCrmChange={value=>toggleCrm(value,'web')}/><MarketingServices choose={choose} withCrm={withCrm} onCrmChange={value=>toggleCrm(value,'pack')}/><SmartCalculator planId={plan} setPlan={setPlan} withCrm={withCrm}/><GrowthHub/><Benefits/><About/><Process/><Faq/><Contact planId={plan}/></main><Footer/></>
}
