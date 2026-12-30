'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {Check,Download,Eye,EyeOff,FileText,LockKeyhole,MessageCircle,Paperclip,RefreshCw,Send,Trash2,UploadCloud} from 'lucide-react';
import {FILE_ACCEPT,FILE_LIMIT,PROJECT_FILE_LIMIT,fileSize,messageTime,type ProjectMessage,type SharedFile,type Unreads} from '@/lib/workspace-shared';

const endpoint=(admin:boolean,feature:'mensajes'|'archivos')=>'/api/'+(admin?'admin/':'')+'clientes/'+feature+'/';
async function jsonResponse(r:Response){const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'No pudimos completar la operación.');return d;}
export function useProjectUnreads(admin:boolean,enabled=true){
 const [unreads,setUnreads]=useState<Unreads>({});
 const running=useRef(false);
 const reload=useCallback(async()=>{if(!enabled||running.current||document.visibilityState!=='visible')return;running.current=true;try{const d=await jsonResponse(await fetch(endpoint(admin,'mensajes'),{cache:'no-store'}));setUnreads(d.unreads||{});}catch{/* keep last known count */}finally{running.current=false}},[admin,enabled]);
 useEffect(()=>{if(!enabled)return;void reload();const timer=window.setInterval(()=>void reload(),30000);document.addEventListener('visibilitychange',reload);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',reload)}},[reload,enabled]);
 return {unreads,reload};
}
export function UnreadBadge({count}:{count:number}){return count>0?<span className="workspace-unread" aria-label={count+' mensajes sin leer'}>{count>99?'99+':count}</span>:null;}
export function ProjectChat({project,title,admin=false,active=true,onRead}:{project:string;title:string;admin?:boolean;active?:boolean;onRead?:()=>void}){
 const [messages,setMessages]=useState<ProjectMessage[]>([]),[draft,setDraft]=useState(''),[loading,setLoading]=useState(true),[sending,setSending]=useState(false),[error,setError]=useState(''),[more,setMore]=useState(false);
 const history=useRef<HTMLDivElement>(null),inFlight=useRef(false),latest=useRef<ProjectMessage[]>([]),olderLoaded=useRef(false),sendId=useRef(''),stick=useRef(true);
 const role=admin?'admin':'client',url=endpoint(admin,'mensajes');
 const merge=useCallback((incoming:ProjectMessage[])=>{
  const map=new Map(latest.current.map(m=>[m.id,m]));for(const m of incoming)map.set(m.id,m);
  const result=[...map.values()].sort((a,b)=>a.id.length-b.id.length||a.id.localeCompare(b.id));
  latest.current=result;setMessages(result);
 },[]);
 const load=useCallback(async(older=false)=>{
  if(inFlight.current||(!older&&document.visibilityState!=='visible'))return;
  const el=history.current,oldHeight=el?.scrollHeight||0,oldTop=el?.scrollTop||0;
  inFlight.current=true;
  try{
   const before=older&&latest.current[0]?.id;
   const q=new URLSearchParams({project});if(before)q.set('before',before);
   const d=await jsonResponse(await fetch(url+'?'+q,{cache:'no-store'}));
   const incoming=(d.messages||[]) as ProjectMessage[];
   if(older){stick.current=false;olderLoaded.current=true;setMore(Boolean(d.more));}
   else if(!olderLoaded.current)setMore(Boolean(d.more));
   merge(incoming);
   if(older)requestAnimationFrame(()=>{if(el)el.scrollTop=oldTop+el.scrollHeight-oldHeight});
   if(!older&&document.visibilityState==='visible'&&incoming.some(m=>m.sender_role!==role&&!m.read_at)){
    const through=incoming.at(-1)?.id;
    if(through){const r=await fetch(url,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({project,through})});if(r.ok)onRead?.();}
   }
   setError('');
  }catch(e){setError(e instanceof Error?e.message:'No pudimos conectar.');}
  finally{inFlight.current=false;setLoading(false)}
 },[project,url,merge,role,onRead]);
 useEffect(()=>{void load();const timer=window.setInterval(()=>void load(),12000);const visible=()=>{if(document.visibilityState==='visible')void load()};document.addEventListener('visibilitychange',visible);return()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',visible)}},[load]);
 useEffect(()=>{const el=history.current;if(el&&stick.current)el.scrollTop=el.scrollHeight},[messages]);
 async function send(e:React.FormEvent){
  e.preventDefault();if(sending||!active||!draft.trim())return;setSending(true);setError('');
  const request_id=sendId.current||crypto.randomUUID();sendId.current=request_id;
  try{
   const d=await jsonResponse(await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({project,body:draft.trim(),request_id})}));
   stick.current=true;merge([d.message]);setDraft('');sendId.current='';void load();
  }catch(e){setError(e instanceof Error?e.message:'No pudimos enviar el mensaje.');}finally{setSending(false);}
 }
 return <section className="growth-panel workspace-chat"><div className="workspace-heading"><div className="workspace-feature-icon"><MessageCircle size={23}/></div><div><h2>Mensajes</h2><p className="growth-muted">{title} · {admin?'Conversación con el cliente':'Conversación con el equipo de Lucber'}</p></div><button type="button" className="growth-icon" aria-label="Actualizar conversación" onClick={()=>void load()}><RefreshCw size={18}/></button></div>
 <div className="workspace-chat-history" ref={history} onScroll={()=>{const el=history.current;if(el)stick.current=el.scrollHeight-el.scrollTop-el.clientHeight<90}} aria-label="Historial de mensajes" aria-live="polite">
 {more&&<button type="button" className="workspace-older growth-secondary" onClick={()=>void load(true)}>Ver mensajes anteriores</button>}
 {loading&&!messages.length?<div className="growth-empty"><MessageCircle size={32}/><p>Cargando conversación…</p></div>:!messages.length?<div className="workspace-chat-empty"><span className="workspace-feature-icon"><MessageCircle size={28}/></span><h3>Empezá una conversación</h3><p>Consultas, decisiones y novedades de este proyecto, en un solo lugar.</p></div>:messages.map(m=><div key={m.id} className={'workspace-message '+(m.sender_role===role?'mine':'theirs')}><div className="workspace-message-meta"><strong>{m.sender_role===role?(admin?m.sender_name+' · Equipo':'Vos'):(m.sender_role==='admin'?m.sender_name+' · Lucber':m.sender_name)}</strong><time dateTime={m.created_at}>{messageTime(m.created_at)}</time></div><p>{m.body}</p>{m.sender_role===role&&<small><Check size={13}/>{m.read_at?'Leído':'Enviado'}</small>}</div>)}
 </div>{error&&<p className="growth-error" role="alert">{error}</p>}
 {active?<form className="workspace-composer" onSubmit={send}><label className="workspace-compose-label">Escribí tu mensaje<textarea value={draft} onChange={e=>{setDraft(e.target.value);sendId.current=''}} maxLength={2000} rows={2} disabled={sending} placeholder="Escribí tu mensaje…" onKeyDown={e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();e.currentTarget.form?.requestSubmit()}}}/></label><button type="submit" className="growth-primary" disabled={sending||!draft.trim()}><Send size={17}/>{sending?'Enviando…':'Enviar'}</button></form>:<div className="growth-tip"><LockKeyhole size={16}/> Proyecto suspendido. El historial permanece disponible para el equipo.</div>}<div className="workspace-chat-footer"><LockKeyhole size={13}/> Conversación privada del proyecto <span>Actualización automática</span></div></section>
}
export function ProjectFiles({project,admin=false}:{project:string;admin?:boolean}){
 const [files,setFiles]=useState<SharedFile[]>([]),[used,setUsed]=useState(0),[loading,setLoading]=useState(true),[busy,setBusy]=useState(''),[error,setError]=useState(''),[note,setNote]=useState(''),[upload,setUpload]=useState(false),[file,setFile]=useState<File|null>(null),[title,setTitle]=useState(''),[visible,setVisible]=useState(true);
 const url=endpoint(admin,'archivos');
 const load=useCallback(async()=>{try{const d=await jsonResponse(await fetch(url+'?project='+encodeURIComponent(project),{cache:'no-store'}));setFiles(d.files||[]);setUsed(d.used||0);return true;}catch(e){setError(e instanceof Error?e.message:'No pudimos cargar los archivos.');return false;}finally{setLoading(false)}},[project,url]);
 useEffect(()=>{void load()},[load]);
 async function send(e:React.FormEvent){e.preventDefault();if(!file||busy)return;if(file.size>FILE_LIMIT){setError('El archivo supera los 3 MB.');return;}setBusy('upload');setError('');setNote('');try{const form=new FormData();form.append('project',project);form.append('title',title.trim()||file.name);form.append('visible',String(visible));form.append('file',file);await jsonResponse(await fetch(url,{method:'POST',body:form}));setFile(null);setTitle('');setUpload(false);setVisible(true);setNote('Archivo guardado.');await load();}catch(e){setError(e instanceof Error?e.message:'No pudimos subir el archivo.')}finally{setBusy('')}}
 async function action(f:SharedFile,remove=false){if(busy)return;if(remove&&!confirm('¿Eliminar definitivamente este archivo? El cliente ya no podrá descargarlo.'))return;setBusy(f.id);setError('');setNote('');try{await jsonResponse(await fetch(url,{method:remove?'DELETE':'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:f.id,project,visible:!f.visible})}));setNote(remove?'Archivo eliminado.':'Visibilidad actualizada.');await load();}catch(e){setError(e instanceof Error?e.message:'No pudimos modificar el archivo.')}finally{setBusy('')}}
 return <section className="growth-panel workspace-files"><div className="workspace-heading"><div className="workspace-feature-icon"><Paperclip size={23}/></div><div><h2>{admin?'Archivos adjuntos':'Archivos compartidos'}</h2><p className="growth-muted">{admin?'Subí presupuestos, contratos, informes o imágenes.':'Descargá los archivos que compartió el equipo.'}</p></div><div className="portal-actions"><button type="button" className="growth-icon" aria-label="Actualizar archivos" onClick={()=>{setError('');void load()}}><RefreshCw size={18}/></button>{admin&&<button type="button" className="growth-primary" onClick={()=>setUpload(v=>!v)}><UploadCloud size={17}/>{upload?'Cancelar':'Subir archivo'}</button>}</div></div>
 {admin&&<div className="workspace-storage"><div><span>Almacenamiento del proyecto</span><strong>{fileSize(used)} / 25 MB</strong></div><div className="growth-progress"><i style={{width:Math.min(100,used/PROJECT_FILE_LIMIT*100)+'%'}}/></div><small>Hasta 3 MB por archivo · 100 MB compartidos entre proyectos</small></div>}
 {upload&&admin&&<form className="growth-form workspace-upload" onSubmit={send}><label>Título del documento<input value={title} onChange={e=>setTitle(e.target.value)} maxLength={120} placeholder="Ej. Presupuesto de diseño web" required/></label><label className="workspace-file-picker"><UploadCloud size={26}/><span>{file?file.name:'Seleccioná un archivo'}</span><small>{file?fileSize(file.size):'PDF, DOCX, XLSX, JPG, PNG o WEBP · hasta 3 MB'}</small><input aria-label="Seleccionar archivo" type="file" accept={FILE_ACCEPT} required onChange={e=>{const v=e.target.files?.[0]||null;setFile(v);if(v&&!title)setTitle(v.name.slice(0,120));setError(v&&v.size>FILE_LIMIT?'El archivo supera los 3 MB.':'')}}/></label><label className="growth-checkbox"><input type="checkbox" checked={visible} onChange={e=>setVisible(e.target.checked)}/> Visible para el cliente</label><button type="submit" className="growth-primary" disabled={!!busy||!file||file.size>FILE_LIMIT||!title.trim()}><UploadCloud size={17}/>{busy==='upload'?'Subiendo…':'Guardar archivo'}</button></form>}
 {error&&<p className="growth-error" role="alert">{error}</p>}{note&&<p className="growth-success-banner" role="status">{note}</p>}
 {loading?<div className="growth-empty"><FileText size={30}/><p>Cargando archivos…</p></div>:!files.length?<div className="growth-empty"><Paperclip size={32}/><p>{admin?'Todavía no subiste archivos para este proyecto.':'Todavía no hay archivos compartidos.'}</p></div>:<div className="workspace-file-list">{files.map(f=><article className="workspace-file-row" key={f.id}><div className="workspace-file-icon"><FileText size={22}/><small>{f.filename.split('.').at(-1)?.toUpperCase().slice(0,5)}</small></div><div className="workspace-file-info"><h3>{f.title}</h3><p>{f.filename} · {fileSize(f.size_bytes)} · {messageTime(f.created_at)}</p>{admin&&<span className="growth-tag">{f.visible?'Visible':'Oculto'}</span>}</div><div className="workspace-file-actions"><a className="growth-secondary" href={url+'?id='+encodeURIComponent(f.id)}><Download size={16}/> Descargar</a>{admin&&<><button type="button" className="growth-icon" title={f.visible?'Ocultar al cliente':'Mostrar al cliente'} aria-label={f.visible?'Ocultar '+f.title:'Mostrar '+f.title} disabled={!!busy} onClick={()=>void action(f)}>{f.visible?<EyeOff size={18}/>:<Eye size={18}/>}</button><button type="button" className="growth-icon workspace-danger" aria-label={'Eliminar '+f.title} disabled={!!busy} onClick={()=>void action(f,true)}><Trash2 size={18}/></button></>}</div></article>)}</div>}</section>
}
