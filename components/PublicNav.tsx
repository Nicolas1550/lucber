'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowDownRight,ArrowUpRight,CalendarDays,ChevronDown,Globe2,Layers,LayoutDashboard,Menu,MousePointer2,ShoppingBag,Store,UserRound,X} from 'lucide-react';
import {servicePages,serviceHref} from '@/lib/service-pages';
import {CurrencySwitch} from './CurrencyProvider';
import {LucberLogo} from './LucberLogo';
const serviceIcons=[Globe2,Layers,ShoppingBag,LayoutDashboard,CalendarDays,MousePointer2];
const demos=[
 {name:'Hábitat · CMS',desc:'Administrá propiedades y contenido',href:'/demos/cms/',icon:Layers},
 {name:'VETA Casa',desc:'Tienda de decoración',href:'/demos/veta/',icon:Store},
 {name:'PULSO Tech',desc:'Tienda de tecnología',href:'/demos/pulso/',icon:ShoppingBag},
 {name:'CRM interactivo',desc:'Probá el flujo comercial',href:'/demos/crm/',icon:LayoutDashboard},
 {name:'Marketing digital',desc:'Calendario e informe de ejemplo',href:'/demos/marketing/',icon:CalendarDays},
];
export default function PublicNav({home=false}:{home?:boolean}){
 const [open,setOpen]=useState(false),[expanded,setExpanded]=useState<'services'|'demos'|null>(null);
 const ref=useRef<HTMLElement>(null),serviceRef=useRef<HTMLButtonElement>(null),demoRef=useRef<HTMLButtonElement>(null);
 function close(){setOpen(false);setExpanded(null)}
 useEffect(()=>{function outside(e:PointerEvent){if(!ref.current?.contains(e.target as Node)){setExpanded(null);setOpen(false)}}function escape(e:KeyboardEvent){if(e.key==='Escape'){if(expanded){(expanded==='services'?serviceRef:demoRef).current?.focus();setExpanded(null)}else setOpen(false)}}document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape)}},[expanded]);
 const anchor=(id:string)=>(home?'':'/')+'#'+id;
 return <header ref={ref} className="header public-nav-v3"><div className="shell nav-inner"><LucberLogo/><nav className={open?'nav-links open':'nav-links'} aria-label="Navegación principal">
 <div className="public-nav-group"><button type="button" ref={serviceRef} aria-expanded={expanded==='services'} aria-controls="menu-servicios" className="public-nav-trigger" onClick={()=>setExpanded(expanded==='services'?null:'services')}>Servicios <ChevronDown size={15}/></button>
 <div id="menu-servicios" className="public-nav-menu" hidden={expanded!=='services'}><div className="public-nav-menu-head"><b>Elegí tu servicio</b><a onClick={close} href={anchor('servicios')}>Comparar precios <ArrowDownRight size={14}/></a></div>
 <div className="public-nav-menu-grid">{servicePages.map((s,i)=>{const Icon=serviceIcons[i];return <a className="public-nav-option" key={s.slug} href={serviceHref(s.slug)} onClick={close}><span className="public-nav-icon"><Icon size={20}/></span><span><b>{s.name}</b><small>{['Presentá tu negocio','Editá tu web sin programar','Tu tienda online','Gestioná consultas y clientes','Contenido para tus redes','Campañas publicitarias'][i]}</small></span><ArrowUpRight size={14}/></a>})}</div></div></div>
 <div className="public-nav-group"><button type="button" ref={demoRef} aria-expanded={expanded==='demos'} aria-controls="menu-demos" className="public-nav-trigger" onClick={()=>setExpanded(expanded==='demos'?null:'demos')}>Demostraciones <ChevronDown size={15}/></button><div id="menu-demos" className="public-nav-menu" hidden={expanded!=='demos'}><div className="public-nav-menu-head"><b>Probalo vos mismo</b><a href={anchor('proyectos')} onClick={close}>Ver portfolio <ArrowDownRight size={14}/></a></div><div className="public-nav-menu-grid">{demos.map(({name,desc,href,icon:Icon})=><a className="public-nav-option" key={href} href={href} onClick={close}><span className="public-nav-icon"><Icon size={20}/></span><span><b>{name}</b><small>{desc}</small></span><ArrowUpRight size={14}/></a>)}</div><p>Entornos de prueba: sin datos reales ni cobros.</p></div></div>
 <a href={anchor('marketing')} onClick={close}>Marketing</a><a href={anchor('herramientas')} onClick={close}>Herramientas</a><a href={anchor('nosotros')} onClick={close}>Nosotros</a><a href="/partners/" onClick={close}>Partners</a><a className="nav-mobile-contact" href={anchor('cotizador')} onClick={close}>Cotizar proyecto</a><a className="nav-mobile-contact" href={anchor('contacto')} onClick={close}>Contacto</a>
 </nav><CurrencySwitch/><a className="nav-client" href="/clientes/" aria-label="Área de clientes"><UserRound size={17}/><span>Clientes</span></a><a href={anchor('cotizador')} className="nav-contact nav-quote" data-track="quote">Cotizar <ArrowUpRight size={16}/></a><button type="button" className="mobile-menu" aria-expanded={open} aria-label={open?'Cerrar menú':'Abrir menú'} onClick={()=>{if(open)close();else setOpen(true)}}>{open?<X size={25}/>:<Menu size={25}/>}</button></div></header>
}
