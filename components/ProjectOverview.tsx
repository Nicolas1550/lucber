import {ArrowUpRight,CalendarDays,Check,CheckCircle2,Clock,FileText,MessageCircle,Target} from 'lucide-react';
import {phases,niceDate,states,kinds,type Item,type Project} from '@/lib/portal-shared';

type SummaryProject=Pick<Project,'title'|'business_name'|'service'|'phase'|'progress'|'summary'|'next_step'> & {updated_at?:string};
type OverviewAction='review'|'calendar'|'documents'|'messages';
const phaseKeys=Object.keys(phases);
export const percent=(value:number)=>Math.min(100,Math.max(0,Number.isFinite(value)?value:0));
export function ProjectOverview({project,items,unread=0,onNavigate,preview=false}:{project:SummaryProject;items:Item[];unread?:number;onNavigate?:(view:OverviewAction)=>void;preview?:boolean}){
 const progress=percent(project.progress),phaseIndex=phaseKeys.indexOf(project.phase);
 const pending=items.filter(i=>i.state==='pending'&&(i.kind==='content'||i.kind==='design'));
 // Sort a copy; don't mutate the response shared by the review and calendar screens.
 const upcoming=items.filter(i=>i.due_on&&i.state!=='published').slice().sort((a,b)=>(a.due_on||'').localeCompare(b.due_on||''));
 const recent=items.filter(i=>i.updated_at).slice().sort((a,b)=>String(b.updated_at).localeCompare(String(a.updated_at))).slice(0,4);
 const documents=items.filter(i=>i.kind==='document'||i.kind==='report');
 const metrics=[
  {label:'Revisiones pendientes',value:pending.length,Icon:CheckCircle2,view:'review'},
  {label:'Documentos emitidos',value:documents.length,Icon:FileText,view:'documents'},
  {label:'Mensajes sin leer',value:unread,Icon:MessageCircle,view:'messages'},
 ] as const;
 return <div className="ld-overview">
  <section className="ld-progress-card" aria-label="Estado del proyecto">
   <div className="ld-progress-copy">
    <span className="ld-eyebrow"><Target size={15}/> Avance del proyecto</span>
    <h2>{preview?(project.title||'Nombre del proyecto'):'Seguimiento del proyecto'}</h2>
    {preview&&<><p className="ld-muted">{project.service||'Servicio'} · {project.business_name||'Empresa'}</p><span className="ld-stage"><i/> {phases[project.phase]}</span></>}
    <div className="ld-progress-text"><span>Avance informado por Lucber</span></div>
    <div className="ld-progress-track" role="progressbar" aria-label="Avance del proyecto" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><i style={{width:progress+'%'}}/></div>
   </div>
   <div className="ld-ring" style={{background:`conic-gradient(from -90deg,#8f9cff ${progress}%,#26334c ${progress}% 100%)`}} aria-hidden="true"><div><strong>{progress}<small>%</small></strong><span>completado</span></div></div>
   <div className="ld-timeline" aria-label="Etapas del proyecto">{Object.entries(phases).map(([id,name],index)=><div key={id} className={index<phaseIndex||progress===100&&id==='live'?'complete':index===phaseIndex?'current':''} aria-current={index===phaseIndex?'step':undefined}><span>{index<phaseIndex||progress===100&&id==='live'?<Check size={15}/>:index+1}</span><b>{name}</b></div>)}</div>
  </section>
  <section className="ld-next-card">
   <span className="ld-eyebrow"><Clock size={16}/> Próximo paso</span>
   <h3>{project.next_step||'En preparación'}</h3>
   {!project.next_step&&<p>El equipo compartirá la próxima actividad acá.</p>}
   <div className="ld-next-delivery"><CalendarDays size={19}/><div><small>Entrega pendiente</small><b>{upcoming[0]?.title||'Sin fecha programada'}</b>{upcoming[0]&&<span>{niceDate(upcoming[0].due_on)}</span>}</div></div>
   {onNavigate&&<button className="ld-inline-action" type="button" onClick={()=>onNavigate('calendar')}>Ver calendario <ArrowUpRight size={16}/></button>}
  </section>
  <section className="ld-overview-metrics" aria-label="Resumen">{metrics.filter(m=>!preview||m.view!=='messages').map(({label,value,Icon,view})=><div key={view} className="ld-metric"><span className="ld-metric-icon"><Icon size={20}/></span><div><strong>{value}</strong><span>{label}</span></div>{onNavigate&&<button type="button" className="ld-metric-link" aria-label={'Ver '+label.toLowerCase()} onClick={()=>onNavigate(view)}><ArrowUpRight size={19}/></button>}</div>)}</section>
  <section className="growth-panel ld-update">
   <div className="ld-section-head"><div><span className="ld-eyebrow">Última actualización</span><h3>Lo que estamos haciendo</h3></div>{project.updated_at&&<span className="ld-muted">{niceDate(project.updated_at)}</span>}</div>
   <p>{project.summary||'Todavía no hay actualizaciones del equipo.'}</p>
  </section>
  <section className="growth-panel ld-priority">
   <div className="ld-section-head"><div><span className="ld-eyebrow">Tu participación</span><h3>{pending.length?'Revisiones por resolver':'Estás al día'}</h3></div><CheckCircle2 size={22}/></div>
   {pending.length?<div className="ld-priority-list">{pending.slice(0,3).map(i=><div key={i.id}><span className="ld-dot"/><b>{i.title}</b>{i.due_on&&<small>{niceDate(i.due_on)}</small>}</div>)}</div>:<p className="ld-muted">No tenés entregas pendientes de aprobación.</p>}
   {onNavigate&&<button type="button" className="growth-secondary" onClick={()=>onNavigate('review')}>Ver revisiones <ArrowUpRight size={16}/></button>}
  </section>
  <section className="growth-panel ld-recent"><div className="ld-section-head"><div><span className="ld-eyebrow">Actividad</span><h3>Últimas entregas actualizadas</h3></div><Clock size={21}/></div>
   {recent.length?<div className="ld-recent-list">{recent.map(item=><div key={item.id}><span className="ld-metric-icon"><FileText size={18}/></span><div><b>{item.title}</b><small>{kinds[item.kind]} · {states[item.state]}</small></div><time>{niceDate(item.updated_at)}</time></div>)}</div>:<p className="ld-muted">Las novedades de las entregas aparecerán aquí.</p>}
  </section>
 </div>
}
