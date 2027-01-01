'use client';
import {useEffect,useRef,useState} from 'react';
import {Bell,Search,X,Users,FolderKanban,FileText,ArrowUpRight,CalendarClock,MessageCircle,CreditCard,Headphones} from 'lucide-react';
type Result={id:string;title:string;subtitle:string;project_id?:string;active?:boolean;status?:string};
type Results={leads:Result[];projects:Result[];quotes:Result[]};
type Counts={unread:number;due:number;expired:number;messages:number;tickets:number;payments:number};
export default function CommandCenter({onLead,onFilter,onFinance}:{onLead:(id:string)=>void;onFilter:(filter:string)=>void;onFinance:()=>void}){
 const [pendingProjects,setPendingProjects]=useState<(Result&{kind:string;total:number})[]>([]);
 const [mode,setMode]=useState<'search'|'notifications'|null>(null),[query,setQuery]=useState(''),[results,setResults]=useState<Results|null>(null),[counts,setCounts]=useState<Counts|null>(null),[error,setError]=useState(''),[loading,setLoading]=useState(false);
 const trigger=useRef<HTMLButtonElement>(null),bell=useRef<HTMLButtonElement>(null),input=useRef<HTMLInputElement>(null),panel=useRef<HTMLDivElement>(null);
 function close(){const ref=mode==='search'?trigger:bell;setMode(null);setError('');ref.current?.focus()}
 useEffect(()=>{if(mode==='search')input.current?.focus();if(mode==='notifications')panel.current?.focus();},[mode]);
 useEffect(()=>{if(!mode)return;const listener=(e:KeyboardEvent)=>{if(e.key==='Escape'){setMode(null);(mode==='search'?trigger:bell).current?.focus()}};document.addEventListener('keydown',listener);return()=>document.removeEventListener('keydown',listener)},[mode]);
 useEffect(()=>{
  if(!mode)return;setError('');setLoading(false);const c=new AbortController();
  if(mode==='search'){setResults(null);if(query.trim().length<2)return;}
  const timer=setTimeout(async()=>{setLoading(true);try{const r=await fetch('/api/admin/centro/'+(mode==='search'?'?q='+encodeURIComponent(query.trim()):''),{signal:c.signal,cache:'no-store'});const d=await r.json();if(!r.ok)throw Error(d.error||'No pudimos cargar los datos.');if(!c.signal.aborted){if(mode==='search')setResults(d);else {setCounts(d.counts);setPendingProjects(d.targets||[])}}}catch(e){if(!c.signal.aborted)setError(e instanceof Error?e.message:'No pudimos conectar.')}finally{if(!c.signal.aborted)setLoading(false)}},mode==='search'?250:0);
  return()=>{clearTimeout(timer);c.abort()};
 },[mode,query]);
 const toggle=(v:'search'|'notifications')=>{setMode(prev=>prev===v?null:v);setQuery('');setCounts(null);setResults(null);setError('')};
 const items=counts?[
  {label:'Consultas sin leer',value:counts.unread,Icon:Users,action:()=>onFilter('unread')},
  {label:'Seguimientos pendientes',value:counts.due,Icon:CalendarClock,action:()=>onFilter('due')},
  {label:'Presupuestos vencidos',value:counts.expired,Icon:FileText,action:()=>onFilter('expired')},
  {label:'Mensajes de clientes sin leer',value:counts.messages,Icon:MessageCircle,href:'/admin/clientes/'},
  {label:'Soporte abierto o en curso',value:counts.tickets,Icon:Headphones,href:'/admin/clientes/'},
  {label:'Pagos que requieren revisión',value:counts.payments,Icon:CreditCard,action:onFinance},
 ]:[];
 return <div className="la-command-wrap">
  <button ref={trigger} className="la-secondary la-command-trigger" aria-label="Buscar en el negocio" aria-expanded={mode==='search'} onClick={()=>toggle('search')}><Search size={18}/><span>Buscar</span></button>
  <button ref={bell} className="la-icon-button" aria-label="Centro de notificaciones" aria-expanded={mode==='notifications'} onClick={()=>toggle('notifications')}><Bell size={19}/></button>
  {mode&&<div ref={panel} tabIndex={-1} className="la-command-panel" role="region" aria-label={mode==='search'?'Búsqueda global':'Centro de notificaciones'}>
   <header><div><h2>{mode==='search'?'Buscar en Lucber':'Centro de atención'}</h2><p>{mode==='search'?'Consultas, proyectos y presupuestos':'Pendientes reales de tus módulos'}</p></div><button className="la-icon-button" aria-label="Cerrar" onClick={close}><X size={18}/></button></header>
   {mode==='search'&&<label className="la-field"><Search size={17}/><input ref={input} value={query} maxLength={100} placeholder="Nombre, correo o proyecto…" aria-label="Buscar consultas, proyectos y presupuestos" onChange={e=>setQuery(e.target.value)}/></label>}
   {loading&&<p role="status" className="la-muted">Cargando…</p>}{error&&<p role="alert" className="la-alert">{error}</p>}
   {mode==='search'&&!loading&&!error&&(query.trim().length<2?<p className="la-muted">Escribí al menos dos caracteres.</p>:results&&<div className="la-command-results">
    {([{key:'leads',label:'Consultas',Icon:Users},{key:'projects',label:'Proyectos',Icon:FolderKanban},{key:'quotes',label:'Presupuestos',Icon:FileText}] as const).map(({key,label,Icon})=><section key={key}><h3>{label}</h3>{results[key].length?results[key].map(r=>key==='leads'?<button key={r.id} onClick={()=>{close();onLead(r.id)}}><Icon size={18}/><span><b>{r.title}</b><small>{r.subtitle||'Consulta #'+r.id}</small></span><ArrowUpRight size={15}/></button>:<a key={r.id} href={'/admin/clientes/?proyecto='+encodeURIComponent(r.project_id||r.id)+(key==='quotes'?'&seccion=operations&gestion=quotes':'')}><Icon size={18}/><span><b>{r.title}</b><small>{r.subtitle}{r.active===false?' · Acceso suspendido':''}</small></span><ArrowUpRight size={15}/></a>):<p className="la-muted">Sin resultados</p>}</section>)}
   </div>)}
   {mode==='notifications'&&!loading&&!error&&counts&&<div className="la-command-results">{items.map(({label,value,Icon,action,href})=>href?<a key={label} href={href}><Icon size={18}/><span>{label}</span><b className={value?'la-command-count':''}>{value}</b></a>:<button key={label} onClick={()=>{close();action?.()}}><Icon size={18}/><span>{label}</span><b className={value?'la-command-count':''}>{value}</b></button>)} {pendingProjects.length>0&&<section><h3>Ir al pendiente por proyecto</h3>{pendingProjects.map(r=><a key={r.id+':'+r.kind} href={'/admin/clientes/?proyecto='+encodeURIComponent(r.id)+(r.kind==='messages'?'&seccion=messages':'&seccion=operations&gestion='+encodeURIComponent(r.kind))}><FolderKanban size={18}/><span><b>{r.title}</b><small>{r.kind==='messages'?'Mensajes':r.kind==='support'?'Soporte':'Pagos'}</small></span><b className="la-command-count">{r.total}</b></a>)}</section>}<p className="la-muted">Un mismo cliente puede tener varios pendientes. Los pagos incluyen revisiones y transferencias informadas, no cobros confirmados.</p></div>}
  </div>}
 </div>
}
