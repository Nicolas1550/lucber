'use client';
import {useEffect,useState,type CSSProperties} from 'react';
import {ArrowRight,ArrowUpRight, CalendarDays,Check, ChevronDown,ChevronLeft,ChevronRight,MoveHorizontal, Ruler,Image as ImageIcon, Layers3,LayoutGrid} from 'lucide-react';
import {architectureTypes,architectureEstimate,architectureAreaLabel,styles,materials,type ArchitectureType,type StyleId,type MaterialId} from '@/lib/showcase-pro';
import {isoDay,nextDay} from '@/lib/showcase-booking';

export type DesignConfig={type:ArchitectureType;area:number;style:StyleId;material:MaterialId};
const money=(n:number)=>'USD '+n.toLocaleString('es-AR');
const projectDetails=[
 {spaces:['Estar y comedor','Cocina abierta','Suite principal','Terraza y terraza cubierta','Acceso y servicios'],areas:[31,18,24,17,10],palette:['Hormigón visto','Madera natural','Vidrio panorámico'],photos:[['/assets/showcase/arista.webp','Fachada suspendida frente al paisaje'],['/assets/showcase/arista-interior.webp','Estar conceptual con vista a la montaña']]},
 {spaces:['Estar principal','Comedor','Cocina','Dormitorio','Circulación'],areas:[32,23,17,18,10],palette:['Roble natural','Textiles de lino','Piedra neutra'],photos:[['/assets/showcase/arista-interior.webp','Espacio interior conceptual'],['/assets/showcase/arista-after.webp','Exploración de una renovación en estilo cálido']]},
 {spaces:['Patio central','Galería','Estar exterior','Jardín','Accesos'],areas:[32,20,17,22,9],palette:['Piedra natural','Vegetación','Agua y madera'],photos:[['/assets/showcase/arista-patio.webp','Patio y espejo de agua'],['/assets/showcase/arista.webp','Referencia de relación con el paisaje']]},
];
export function AristaProjectDetail({work}:{work:number}){
 const [open,setOpen]=useState(false),[tab,setTab]=useState<'gallery'|'plan'|'materials'>('gallery'),[photo,setPhoto]=useState(0);
 const info=projectDetails[work],selected=info.photos[photo%info.photos.length];
 useEffect(()=>{setPhoto(0)},[work]);
 return <div className="ar-pro-detail">
  <button type="button" className="ar-pro-detail-toggle" aria-expanded={open} aria-controls="ar-project-detail" onClick={()=>setOpen(v=>!v)}><span><LayoutGrid size={20}/><span><strong>Explorar la ficha del proyecto</strong><small>Galería, programa espacial y materialidad</small></span></span><ChevronDown size={20} style={{transform:open?'rotate(180deg)':undefined}}/></button>
  {open&&<div id="ar-project-detail" className="ar-pro-detail-body">
   <div className="ar-pro-tabs" aria-label="Información de la obra">{([{id:'gallery',name:'Galería',Icon:ImageIcon},{id:'plan',name:'Programa espacial',Icon:Ruler},{id:'materials',name:'Materiales',Icon:Layers3}] as const).map(({id,name,Icon})=><button type="button" key={id} aria-pressed={tab===id} onClick={()=>setTab(id)}><Icon size={16}/> {name}</button>)}</div>
   {tab==='gallery'?<div className="ar-pro-photo"><img src={selected[0]} alt={selected[1]} width="1000" height="680" loading="lazy"/><div className="ar-pro-photo-nav"><span>{selected[1]} · Imagen conceptual</span><div><button type="button" onClick={()=>setPhoto((photo+info.photos.length-1)%info.photos.length)} aria-label="Foto anterior"><ChevronLeft size={18}/></button><button type="button" onClick={()=>setPhoto((photo+1)%info.photos.length)} aria-label="Foto siguiente"><ChevronRight size={18}/></button></div></div></div>:tab==='plan'?<div className="ar-plan"><div><h3>Organización del espacio</h3><p>Esquema conceptual de zonas y proporciones, no un plano constructivo ni medición real.</p></div><div className="ar-plan-grid" role="img" aria-label={info.spaces.map((n,i)=>n+' '+info.areas[i]+' por ciento').join(', ')}>{info.spaces.map((space,i)=><div key={space} style={{'--zone':i} as CSSProperties}><span>{space}</span><strong>{info.areas[i]}%</strong></div>)}</div></div>:<div className="ar-mat-grid">{info.palette.map((m,i)=><div key={m}><span style={{background:['#a99d8a','#b99c76','#6c785e'][i]}}/><h3>{m}</h3><p>{['Volúmenes y superficies esenciales','Contraste de textura y temperatura','Relación entre espacio y entorno'][i]}</p></div>)}</div>}
  </div>}
 </div>
}

export function AristaDesignLab({onApply}:{onApply:(value:DesignConfig)=>void}){
 const [split,setSplit]=useState(50);
 const [style,setStyle]=useState<StyleId>('minimal'),[material,setMaterial]=useState<MaterialId>('madera'),[area,setArea]=useState(180),[type,setType]=useState<ArchitectureType>('Residencia nueva');
 const config={style,material,area,type};
 const current=styles.find(x=>x.id===style)!,estimate=architectureEstimate(type,area,style,material);
 return <section className="ar-lab" id="ar-laboratorio"><div className="ar-shell">
  <div className="ar-section-head"><div><div className="ar-kicker"><span/> Estudio interactivo</div><h2>Imaginá. <i>Transformá.</i></h2></div><p>Explorá una renovación conceptual y después definí la estética, la materialidad y el tamaño de tu propio espacio.</p></div>
  <div className="ar-renovation"><div className="ar-compare-image" style={{'--split':split+'%'} as CSSProperties}><img src="/assets/showcase/arista-after.webp" alt="Después: sala renovada con madera, tonos neutros y luz natural" loading="lazy" width="800" height="600"/><img className="ar-compare-before" src="/assets/showcase/arista-before.webp" alt="Antes: la misma sala con terminaciones y muebles antiguos" loading="lazy" width="800" height="600"/><span className="ar-before-label">Antes</span><span className="ar-after-label">Después</span><div className="ar-compare-divider"><span><MoveHorizontal size={24}/></span></div><input type="range" min="0" max="100" value={split} aria-label="Comparar antes y después" onChange={e=>setSplit(Number(e.target.value))}/></div><div className="ar-compare-caption"><div><strong>Transformación de un estar</strong><p>Deslizá sobre la imagen para comparar las dos propuestas. Visualizaciones conceptuales.</p></div><span>{split}% antes · {100-split}% después</span></div></div>
  <div className="ar-design-grid">
   <div className="ar-lab-preview"><img key={style} src={current.image} alt={current.alt} width="1000" height="680" loading="lazy"/><div><span>Dirección de arte elegida</span><h3>{current.name}</h3><p>{current.description}</p><span className="ar-lab-material"><i style={{background:materials.find(x=>x.id===material)?.color}}/>{materials.find(x=>x.id===material)?.name}</span></div></div>
   <div className="ar-design-controls"><div className="ar-kicker"><span/> Configurador de diseño</div><h3>Tu espacio, a tu manera.</h3><label>Tipo de proyecto<select value={type} onChange={e=>setType(e.target.value as ArchitectureType)}>{architectureTypes.map(t=><option key={t}>{t}</option>)}</select></label><fieldset><legend>Estilo arquitectónico</legend><div className="ar-style-list">{styles.map(s=><button key={s.id} type="button" aria-pressed={style===s.id} onClick={()=>setStyle(s.id)}><img src={s.image} alt="" width="60" height="45" loading="lazy"/><span>{s.name}</span>{style===s.id&&<Check size={15}/>}</button>)}</div></fieldset><fieldset><legend>Material protagonista</legend><div className="ar-materials">{materials.map(m=><button key={m.id} type="button" aria-pressed={material===m.id} onClick={()=>setMaterial(m.id)}><i style={{background:m.color}}/>{m.name}</button>)}</div></fieldset><label className="ar-area-label"><span>Superficie aproximada <strong>{area} m²</strong></span><input aria-label="Superficie de diseño" type="range" min="40" max="1000" step="10" value={area} onChange={e=>setArea(Number(e.target.value))}/><span className="ar-range-ends"><small>40 m²</small><small>1.000 m²</small></span></label><div className="ar-estimate" aria-live="polite"><span>Honorarios conceptuales de diseño</span><strong>{estimate?money(estimate.min)+' – '+money(estimate.max):'Sin estimación'}</strong><small>Rango ficticio para mostrar el cotizador. No incluye obra, materiales, impuestos ni constituye una oferta.</small></div><a href="#ar-brief" className="ar-solid" onClick={()=>onApply(config)}>Usar configuración en mi brief <ArrowRight size={17}/></a></div>
  </div>
 </div></section>
}
export function AristaAppointment({onSelect}:{onSelect:(slot:string)=>void}){
 const [days,setDays]=useState<string[]>([]),[day,setDay]=useState(''),[time,setTime]=useState('10:00'),[confirmed,setConfirmed]=useState(false);
 useEffect(()=>{const today=isoDay(new Date()),options=[1,3,5].map(n=>nextDay(today,n));setDays(options);setDay(options[0])},[]);
 const dateLabel=(v:string)=>v?new Date(v+'T12:00:00').toLocaleDateString('es-AR',{weekday:'short',day:'numeric',month:'short'}):'';
 return <section className="ar-shell ar-appointment" id="ar-consulta"><div><div className="ar-kicker"><span/> Consulta de proyecto</div><h2>Conversemos<br/>tu <i>idea.</i></h2><p>Elegí un horario de demostración para una primera reunión de 30 minutos, sin enviar nombres, correos ni teléfonos.</p></div><div className="ar-appointment-card">{confirmed?<div role="status"><span className="ar-success"><Check size={26}/></span><h3>Consulta simulada</h3><p>{dateLabel(day)} · {time} h · 30 minutos</p><p>El horario se incluirá en tu brief. No se agendó ninguna cita real.</p><button className="ar-solid" type="button" onClick={()=>{setConfirmed(false);onSelect('')}}>Cambiar horario <ArrowRight size={17}/></button></div>:<><span className="ar-kicker"><CalendarDays size={17}/> Horarios de ejemplo · Argentina</span><h3>Elegí una fecha</h3><div className="ar-date-options">{days.map(d=><button key={d} type="button" aria-pressed={day===d} onClick={()=>setDay(d)}>{dateLabel(d)}</button>)}</div><h3>Elegí un horario</h3><div className="ar-date-options">{['10:00','12:00','16:00','18:00'].map(t=><button type="button" aria-pressed={time===t} key={t} onClick={()=>setTime(t)}>{t} h</button>)}</div><button className="ar-solid" disabled={!day} type="button" onClick={()=>{setConfirmed(true);onSelect(dateLabel(day)+' · '+time+' h (Argentina)')}}>Simular consulta <ArrowUpRight size={17}/></button></>}</div></section>
}
export function designSummary(config:DesignConfig){
 const e=architectureEstimate(config.type,config.area,config.style,config.material);
 return [
 {label:'Configuración de referencia',value:config.type+' · '+config.area+' m² · '+styles.find(s=>s.id===config.style)?.name+' · '+materials.find(m=>m.id===config.material)?.name},
 {label:'Honorarios conceptuales de diseño',value:e?money(e.min)+' a '+money(e.max)+' (simulación, no cotización comercial)':'No calculado'}
 ];
}
export {architectureAreaLabel};
