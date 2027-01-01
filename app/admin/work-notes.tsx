'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {Archive,ArrowUpRight,Check,ClipboardPlus,Lock,Pin,Plus,RefreshCw,Search,StickyNote,Users,X} from 'lucide-react';
import {noteColors} from '@/lib/admin-workspace';

type Note={id:string;title:string;body:string;owner_email:string;visibility:string;color:string;pinned:boolean;archived:boolean;project_id:string|null;task_id:string|null;revision:number;updated_at:string};
type Draft=Pick<Note,'title'|'body'|'visibility'|'color'|'pinned'|'project_id'> & Partial<Note>;
const colors:Record<string,string>={neutral:'Blanco',amber:'Amarillo',blue:'Azul',green:'Verde',rose:'Rosa'};
const fresh=():Draft=>({title:'',body:'',visibility:'private',color:'neutral',pinned:false,project_id:null});
export default function WorkNotes({projects,onTask}:{projects:{id:string;title:string}[];onTask:()=>void}){
 const [notes,setNotes]=useState<Note[]>([]),[email,setEmail]=useState(''),[query,setQuery]=useState(''),[scope,setScope]=useState('all'),[draft,setDraft]=useState<Draft|null>(null),[error,setError]=useState(''),[message,setMessage]=useState(''),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false);
 const lock=useRef(false),serial=useRef(0);
 const load=useCallback(async()=>{const n=++serial.current;setLoading(true);try{const r=await fetch('/api/admin/workspace/',{cache:'no-store'}),j=await r.json();if(!r.ok)throw Error(j.error);if(n===serial.current){setNotes(j.notes);setEmail(j.email);setError('')}}catch(e){if(n===serial.current)setError(e instanceof Error?e.message:'No pudimos cargar.')}finally{if(n===serial.current)setLoading(false)}},[]);
 useEffect(()=>{void load();const timer=setInterval(()=>{if(!document.hidden&&!lock.current)void load()},45000);return()=>{clearInterval(timer);serial.current++}},[load]);
 async function mutate(payload:Record<string,unknown>,close=false){
  if(lock.current)return;lock.current=true;setBusy(true);setError('');setMessage('');
  try{const r=await fetch('/api/admin/workspace/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}),j=await r.json();if(!r.ok)throw Error(j.error);if(close)setDraft(null);await load();setMessage(payload.action==='convert'?'Tarea creada en Pendientes.':'Cambios guardados.');}
  catch(e){setError(e instanceof Error?e.message:'No pudimos guardar.')}finally{lock.current=false;setBusy(false)}
 }
 const filtered=notes.filter(n=>(scope==='archived'?n.archived:!n.archived)&&(scope!=='private'||n.visibility==='private')&&(scope!=='team'||n.visibility==='team')&&(!query.trim()||(n.title+' '+n.body).toLowerCase().includes(query.trim().toLowerCase())));
 const change=(v:Partial<Draft>)=>setDraft(d=>d?{...d,...v}:d);
 return <section className="aw-notes">
  <div className="ao-heading"><div><h2>Notas y apuntes</h2><p>Guardá ideas, acuerdos y recordatorios. Las notas privadas solo las ve su autor.</p></div><button className="la-primary" disabled={busy||!email} onClick={()=>{setError('');setDraft(fresh())}}><Plus size={17}/> Nueva nota</button></div>
  <div className="aw-note-tools"><div className="aw-scope" aria-label="Filtrar notas">{[['all','Todas'],['private','Privadas'],['team','Compartidas'],['archived','Archivadas']].map(([key,label])=><button key={key} aria-pressed={scope===key} className={scope===key?'active':''} onClick={()=>setScope(key)}>{label}</button>)}</div><div className="aw-search"><Search size={16}/><input aria-label="Buscar notas" placeholder="Buscar notas…" value={query} onChange={e=>setQuery(e.target.value)}/><button className="la-icon-button" aria-label="Actualizar notas" disabled={loading||busy} onClick={()=>void load()}><RefreshCw size={16}/></button></div></div>
  {error&&<div className="la-alert" role="alert">{error}</div>}{message&&<div className="ao-success" role="status"><Check size={16}/>{message}</div>}
  <div className="aw-note-grid">{filtered.map(n=><article className={'aw-note aw-'+n.color} key={n.id}>
   <div className="aw-note-top"><span>{n.visibility==='private'?<Lock size={14}/>:<Users size={14}/>} {n.visibility==='private'?'Privada':'Compartida'}</span>{n.pinned&&<Pin size={16} aria-label="Fijada"/>}</div>
   <h3>{n.title}</h3><p className="aw-note-body">{n.body||'Sin apuntes adicionales.'}</p>
   {n.project_id&&<small>{projects.find(p=>p.id===n.project_id)?.title||'Proyecto vinculado'}</small>}
   <small>{n.owner_email.split('@')[0]} · {new Date(n.updated_at).toLocaleDateString('es-AR',{timeZone:'America/Argentina/Buenos_Aires'})}</small>
   <div className="aw-note-actions">{!n.archived&&<button className="la-secondary" disabled={busy} onClick={()=>{setError('');setDraft({...n})}}>Editar</button>}
   {!n.archived&&(n.task_id?<button className="la-secondary" onClick={onTask}>Ver tablero <ArrowUpRight size={14}/></button>:<button className="la-secondary" disabled={busy} onClick={()=>{if(confirm(n.visibility==='private'?'La tarea será visible para ambos administradores. Se copiarán el título y hasta 2.000 caracteres de tu nota. ¿Continuar?':'¿Crear una tarea con el título y hasta 2.000 caracteres de esta nota?'))void mutate({action:'convert',id:n.id,revision:n.revision})}}><ClipboardPlus size={15}/> Crear tarea</button>)}
   <button className="la-icon-button" disabled={busy} aria-label={n.archived?'Restaurar nota':'Archivar nota'} title={n.archived?'Restaurar nota':'Archivar nota'} onClick={()=>void mutate({action:'archive',id:n.id,revision:n.revision,archived:!n.archived})}>{n.archived?<RefreshCw size={16}/>:<Archive size={16}/>}</button></div>
  </article>)}</div>
  {!filtered.length&&<div className="aw-empty"><StickyNote size={30}/><h3>{loading?'Cargando notas…':query?'Sin resultados':scope==='archived'?'No hay notas archivadas':'Todavía no hay notas aquí'}</h3>{!loading&&!query&&scope!=='archived'&&<button className="la-secondary" disabled={!email||busy} onClick={()=>setDraft(fresh())}>Crear nota</button>}</div>}
  {draft&&<div className="la-overlay" onClick={()=>!busy&&setDraft(null)}><section className="la-detail ao-form aw-note-editor" role="dialog" aria-modal="true" aria-label="Editar nota" onClick={e=>e.stopPropagation()} onKeyDown={e=>{if(e.key==='Escape'&&!busy)setDraft(null)}}>
   <div className="ao-heading"><h2>{draft.id?'Editar nota':'Nueva nota'}</h2><button className="la-icon-button" aria-label="Cerrar nota" disabled={busy} onClick={()=>setDraft(null)}><X size={20}/></button></div>
   {error&&<div className="la-alert" role="alert">{error}</div>}
   <form onSubmit={e=>{e.preventDefault();void mutate({action:'save',id:draft.id,revision:draft.revision,title:draft.title,body:draft.body,visibility:draft.visibility,color:draft.color,pinned:draft.pinned,project_id:draft.project_id},true)}}>
    <label>Título<input autoFocus required minLength={2} maxLength={150} value={draft.title} onChange={e=>change({title:e.target.value})}/></label>
    <label>Apuntes<textarea rows={8} maxLength={5000} value={draft.body} onChange={e=>change({body:e.target.value})}/></label><small>{draft.body.length}/5000 caracteres</small>
    <label>Visibilidad<select disabled={!!draft.id&&draft.owner_email!==email} value={draft.visibility} onChange={e=>change({visibility:e.target.value})}><option value="private">Privada · solo yo</option><option value="team">Compartida · equipo administrador</option></select></label>
    <label>Proyecto<select value={draft.project_id||''} onChange={e=>change({project_id:e.target.value||null})}><option value="">Sin proyecto · general</option>{projects.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label>
    <fieldset className="aw-color-field"><legend>Color</legend><div>{noteColors.map(color=><button key={color} type="button" aria-label={colors[color]} aria-pressed={draft.color===color} className={'aw-swatch aw-'+color} onClick={()=>change({color})}>{draft.color===color&&<Check size={18}/>}</button>)}</div></fieldset>
    <label className="aw-checkbox"><input type="checkbox" checked={draft.pinned} onChange={e=>change({pinned:e.target.checked})}/> Fijar arriba</label>
    <button className="la-primary" disabled={busy} type="submit">{busy?'Guardando…':'Guardar nota'}</button>
   </form>
  </section></div>}
 </section>
}
