'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {ArrowUpRight,CalendarClock,ChevronDown,LayoutDashboard,RefreshCw,Search,Wallet} from 'lucide-react';
import {argentinaToday,serviceName} from '@/lib/commercial-shared';
import {crmStatuses,type CrmStatus,isCrmStatus} from '@/lib/crm-v2';
import {money} from '@/lib/content';
type Row={id:string,name:string,business_name:string,contact:string,status:CrmStatus,created_at:string,read_at:string|null,follow_up_on:string|null,proposal_amount:number|null,proposal_valid_until:string|null,requested_service:string|null,project_id:string|null,total:number};
const stages=Object.keys(crmStatuses) as CrmStatus[];
const color:Record<CrmStatus,string>={new:'#6388f1',contacted:'#8b71d7',quoted:'#d99e36',won:'#23966c',lost:'#df6b65'};
const date=(s:string)=>s.split('-').reverse().join('/');
export default function Pipeline({version,onOpen,onChanged}:{version:number,onOpen:(id:string)=>void,onChanged:()=>void}){
 const [query,setQuery]=useState(''),[rows,setRows]=useState<Row[]>([]),[pages,setPages]=useState<Record<string,number>>({}),[loading,setLoading]=useState(true),[busy,setBusy]=useState(''),[error,setError]=useState(''),[drag,setDrag]=useState(''),[over,setOver]=useState<CrmStatus|null>(null),[search,setSearch]=useState('');
 const serial=useRef(0);
 useEffect(()=>{const t=setTimeout(()=>setSearch(query.trim()),260);return()=>clearTimeout(t)},[query]);
 const load=useCallback(async(signal?:AbortSignal)=>{
  const seq=++serial.current;setLoading(true);setError('');
  try{const r=await fetch('/api/admin/pipeline/?q='+encodeURIComponent(search),{cache:'no-store',signal});const d=await r.json();if(!r.ok)throw Error(d.error||'No pudimos actualizar el tablero.');if(seq===serial.current){setRows(d.rows);setPages({})}}
  catch(e){if(!signal?.aborted&&seq===serial.current)setError(e instanceof Error?e.message:'Error de conexión.')}
  finally{if(seq===serial.current)setLoading(false)}
 },[search]);
 useEffect(()=>{const c=new AbortController();void load(c.signal);return()=>c.abort()},[load,version]);
 async function more(stage:CrmStatus){
  if(busy||loading)return;const seq=serial.current;setBusy(stage);setError('');
  try{const page=(pages[stage]||1)+1,r=await fetch('/api/admin/pipeline/?status='+stage+'&page='+page+'&q='+encodeURIComponent(search),{cache:'no-store'}),d=await r.json();if(!r.ok)throw Error(d.error||'No se pudo cargar.');if(seq===serial.current){setRows(prev=>[...prev,...(d.rows as Row[]).filter(x=>!prev.some(p=>p.id===x.id))]);setPages(p=>({...p,[stage]:page}))}}
  catch(e){setError(e instanceof Error?e.message:'Error de conexión.')}finally{setBusy('')}
 }
 async function move(id:string,status:CrmStatus){
  const previous=rows.find(x=>x.id===id);if(!previous||previous.status===status||busy||loading)return;
  setBusy(id);setError('');
  try{const r=await fetch('/api/admin/leads/'+id+'/',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({status})}),d=await r.json();if(!r.ok||!d.ok)throw Error(d.error||'No se pudo guardar el estado.');await load();onChanged()}
  catch(e){setError(e instanceof Error?e.message:'No pudimos cambiar el estado.')}finally{setBusy('');setDrag('');setOver(null)}
 }
 return <section className="la-card la-board-card"><div className="la-section-head"><div><h2><LayoutDashboard size={20}/> Pipeline de oportunidades</h2><p>Arrastrá una tarjeta o elegí una etapa. El cambio queda guardado en el CRM.</p></div><button className="la-secondary" disabled={loading||!!busy} onClick={()=>void load()}><RefreshCw size={16}/> Actualizar</button></div>
 <div className="la-board-tools"><div className="la-field"><Search size={17}/><input aria-label="Buscar en todo el CRM" placeholder="Buscar por negocio, persona, contacto o consulta" value={query} onChange={e=>setQuery(e.target.value)} maxLength={100}/></div><span className="la-muted">{loading?'Actualizando…':'20 tarjetas por etapa · cargá más cuando lo necesites'}</span></div>
 {error&&<div className="la-alert" role="alert">{error}</div>}
 <div className="la-board" aria-busy={loading}>{stages.map(stage=>{
  const visible=rows.filter(x=>x.status===stage),total=visible[0]?.total||0;
  return <div key={stage} className={'la-board-column '+(over===stage?'drop-target':'')} onDragOver={e=>{if(drag&&!busy&&!loading){e.preventDefault();e.dataTransfer.dropEffect='move';setOver(stage)}}} onDragLeave={e=>{if(!(e.relatedTarget instanceof Node)||!e.currentTarget.contains(e.relatedTarget))setOver(null)}} onDrop={e=>{e.preventDefault();if(drag)void move(drag,stage);setOver(null)}}>
   <div className="la-board-column-head"><i style={{background:color[stage]}}/><b>{crmStatuses[stage]}</b><span>{total}</span></div>
   <div className="la-board-cards">{visible.map(l=>{
    const isOpen=['new','contacted','quoted'].includes(l.status),due=isOpen&&l.follow_up_on&&l.follow_up_on<=argentinaToday(),expired=isOpen&&l.proposal_valid_until&&l.proposal_valid_until<argentinaToday();
    return <article key={l.id} draggable={!busy&&!loading} onDragStart={e=>{setDrag(l.id);e.dataTransfer.setData('text/plain',l.id);e.dataTransfer.effectAllowed='move'}} onDragEnd={()=>{setDrag('');setOver(null)}} className={'la-board-lead '+(drag===l.id?'dragging':'')}>
     <button className="la-board-title" onClick={()=>onOpen(l.id)} disabled={!!busy}><span>{!l.read_at&&<i className="la-board-unread"/>}<b>{l.business_name||l.name}</b></span><ArrowUpRight size={15}/></button>
     <small>{l.business_name?l.name:serviceName(l.requested_service)}</small>{l.business_name&&<small>{serviceName(l.requested_service)}</small>}
     {l.proposal_amount!=null&&<div className="la-board-value"><Wallet size={15}/>{money(l.proposal_amount)} ARS</div>}
     {isOpen&&l.follow_up_on&&<div className={'la-board-date '+(due?'due':'')}><CalendarClock size={14}/>{due?'Seguimiento pendiente':date(l.follow_up_on)}</div>}
     {expired&&<span className="la-board-expired">Presupuesto vencido</span>}{l.project_id&&<a className="la-board-link" href={'/admin/clientes/?proyecto='+l.project_id}>Proyecto vinculado <ArrowUpRight size={13}/></a>}
     <label className="la-board-select"><span className="sr-only">Cambiar estado de {l.name}</span><select value={stage} disabled={!!busy||loading} onChange={e=>{if(isCrmStatus(e.target.value))void move(l.id,e.target.value)}}>{stages.map(s=><option key={s} value={s}>{crmStatuses[s]}</option>)}</select><ChevronDown size={13}/></label>
    </article>})}
    {!visible.length&&<p className="la-board-empty">{loading?'Cargando…':'Sin oportunidades'}</p>}
   </div>{visible.length<total&&<button className="la-board-more" disabled={!!busy||loading} onClick={()=>void more(stage)}>{busy===stage?'Cargando…':'Cargar más ('+(total-visible.length)+')'}</button>}</div>
 })}</div>
 <p className="la-commercial-hint">Las búsquedas abarcan todas las consultas. Mover una tarjeta no envía presupuestos, no cobra dinero ni habilita el portal automáticamente.</p>
 </section>
}
