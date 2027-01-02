'use client';
import {useState} from 'react';
import {AristaProjectDetail,AristaDesignLab,AristaAppointment,designSummary,architectureAreaLabel,type DesignConfig} from './AristaPro';
import {downloadDemoPdf} from '@/lib/showcase-pdf';
import {Download} from 'lucide-react';
import {ArrowLeft, ArrowRight, ArrowDownRight, ArrowUpRight, Check, ChevronLeft, ChevronRight, MoveUpRight, Ruler, PanelsTopLeft, House, Leaf, Layers3} from 'lucide-react';

const works=[
 {title:'Casa Horizonte',category:'Arquitectura residencial',location:'Patagonia argentina',area:'280 m²',image:'/assets/showcase/arista.webp',alt:'Residencia moderna frente a la costa patagónica',description:'Un volumen en suspensión disuelve el límite entre el refugio y el paisaje. Hormigón, madera y vidrio dialogan con la topografía.'},
 {title:'Interior Umbral',category:'Interiorismo',location:'Patagonia argentina',area:'145 m²',image:'/assets/showcase/arista-interior.webp',alt:'Sala de estar de madera y hormigón con vista a montañas',description:'Luz natural, texturas honestas y una paleta cálida. Cada material está pensado para recibir el paso del tiempo.'},
 {title:'Patio Norte',category:'Diseño y paisaje',location:'Argentina',area:'360 m²',image:'/assets/showcase/arista-patio.webp',alt:'Patio arquitectónico con piscina y árboles de olivo',description:'El agua y la sombra organizan la experiencia. Una sucesión de espacios abiertos y protegidos invita a permanecer.'}
] as const;
const types=['Residencia nueva','Reforma integral','Interiorismo','Espacio comercial'];
const sizes=['Hasta 100 m²','100–250 m²','250–500 m²','Más de 500 m²'];
const priorities=['Luz natural','Materiales naturales','Eficiencia energética','Conexión exterior','Flexibilidad de espacios'];
const phases=[['01','Escuchar','Entender el lugar, el modo de habitar y lo que querés transformar.'],['02','Proyectar','Traducir la idea en una propuesta espacial clara, con materiales y detalles.'],['03','Materializar','Acompañar el proyecto desde su definición hasta su ejecución.']];

export default function AristaStudio(){
 const [work,setWork]=useState(0);
 const [step,setStep]=useState(0);
 const [type,setType]=useState(types[0]);
 const [size,setSize]=useState(sizes[1]);
 const [focus,setFocus]=useState<string[]>([priorities[0],priorities[3]]);
 const [complete,setComplete]=useState(false);
 const [config,setConfig]=useState<DesignConfig|null>(null),[appointment,setAppointment]=useState(''),[pdfBusy,setPdfBusy]=useState(false),[pdfError,setPdfError]=useState('');
 async function exportBrief(){setPdfBusy(true);setPdfError('');try{await downloadDemoPdf('ARISTA-brief-demo.pdf','ARISTA STUDIO','Brief de proyecto',[{label:'Proyecto',value:type},{label:'Superficie',value:size},{label:'Prioridades',value:focus.join(', ')||'A definir'},...(config?designSummary(config):[]),{label:'Consulta simulada',value:appointment||'Sin seleccionar'}])}catch{setPdfError('No se pudo generar el documento. Probá nuevamente.')}finally{setPdfBusy(false)}}
 const chosen=works[work];
 const move=(delta:number)=>setWork(i=>(i+delta+works.length)%works.length);
 const toggle=(item:string)=>setFocus(prev=>prev.includes(item)?prev.filter(x=>x!==item):[...prev,item]);
 return <main className="arista-page" id="arista-top">
  <div className="ar-demo-bar"><a href="/#proyectos"><ArrowLeft size={14}/> Volver a Lucber Digital</a><span>Concepto de arquitectura · Demo interactiva</span></div>
  <header className="ar-nav ar-shell"><a href="#arista-top" className="ar-wordmark" aria-label="ARISTA Studio inicio">ARISTA<span>STUDIO</span></a><nav aria-label="Navegación de Arista"><a href="#ar-proyectos">Proyectos</a><a href="#ar-laboratorio">Diseñá</a><a href="#ar-brief">Contacto</a></nav><a href="#ar-brief" className="ar-outline">Iniciar proyecto <ArrowUpRight size={17}/></a></header>
  <section className="ar-hero ar-shell">
   <div className="ar-hero-copy"><div className="ar-kicker"><span/> Arquitectura &amp; diseño</div><h1>El espacio<br/>que <i>imaginás.</i></h1><div className="ar-hero-bottom"><p>Diseñamos lugares que dialogan con el paisaje y hacen que lo cotidiano se sienta extraordinario.</p><a href="#ar-proyectos" className="ar-circle" aria-label="Explorar proyectos"><ArrowDownRight size={29} strokeWidth={1.4}/></a></div></div>
   <figure className="ar-hero-image"><img src="/assets/showcase/arista.webp" alt="Casa Horizonte, arquitectura contemporánea en el sur argentino" width="1500" height="1000" fetchPriority="high"/><figcaption><span>Casa Horizonte</span><span>Patagonia · Argentina</span></figcaption></figure>
  </section>
  <div className="ar-line ar-shell"><span>Arquitectura que escucha al territorio.</span><span>Diseño integral · Interiorismo · Paisaje</span></div>
  <section id="ar-proyectos" className="ar-works ar-shell">
   <div className="ar-section-head"><div><div className="ar-kicker"><span/> Obras conceptuales</div><h2>Formas de <i>habitar.</i></h2></div><p>Propuestas que exploran la relación entre materia, luz y entorno. Elegí una obra y recorré su concepto.</p></div>
   <div className="ar-work-grid">
    <div className="ar-work-image" key={chosen.title}><img src={chosen.image} alt={chosen.alt} width="1500" height="1000" loading="lazy"/><span>{chosen.category}</span></div>
    <div className="ar-work-info" aria-live="polite"><div className="ar-work-top"><span>{String(work+1).padStart(2,'0')} / 0{works.length}</span><div className="ar-switch"><button type="button" onClick={()=>move(-1)} aria-label="Obra anterior"><ChevronLeft size={20}/></button><button type="button" onClick={()=>move(1)} aria-label="Obra siguiente"><ChevronRight size={20}/></button></div></div><div><h3>{chosen.title}</h3><p>{chosen.description}</p><dl><div><dt>Ubicación</dt><dd>{chosen.location}</dd></div><div><dt>Superficie</dt><dd>{chosen.area}</dd></div></dl></div><a className="ar-underline" href="#ar-brief">Diseñemos tu espacio <ArrowUpRight size={17}/></a></div>
   </div>
   <div className="ar-work-thumbs" aria-label="Seleccionar obra">{works.map((w,i)=><button key={w.title} type="button" aria-pressed={work===i} onClick={()=>setWork(i)}><img src={w.image} alt="" width="160" height="100" loading="lazy"/><span><strong>{w.title}</strong><small>{w.category}</small></span><ArrowUpRight size={16}/></button>)}</div>
   <AristaProjectDetail work={work}/>
  </section>
  <AristaDesignLab onApply={value=>{setConfig(value);setType(value.type);setSize(architectureAreaLabel(value.area));setStep(0);setComplete(false)}}/>
  <section className="ar-manifesto" id="ar-metodo"><div className="ar-shell ar-method"><div><div className="ar-kicker"><span/> El estudio</div><h2>Menos ruido.<br/><i>Más intención.</i></h2><p>El buen diseño no busca imponerse. Encuentra lo esencial de un lugar y lo transforma en una experiencia propia.</p></div><div className="ar-phases">{phases.map(([n,title,desc])=><article key={title}><span>{n}</span><div><h3>{title}</h3><p>{desc}</p></div><MoveUpRight size={19}/></article>)}</div></div></section>
  <AristaAppointment onSelect={setAppointment}/>
  <section className="ar-brief ar-shell" id="ar-brief">
   <div className="ar-brief-heading"><div className="ar-kicker"><span/> Tu proyecto</div><h2>Todo empieza<br/>con una <i>idea.</i></h2><p>Armá un brief inicial en tres pasos. Probá cómo podría ser la experiencia de consulta de un estudio de arquitectura.</p><span className="ar-disclaimer">Demostración: no se envían datos. El brief descargable y las estimaciones no constituyen un presupuesto comercial.</span></div>
   <div className="ar-form">
    {complete?<div className="ar-complete" role="status"><span className="ar-success"><Check size={28}/></span><h3>Tu brief está listo.</h3><p>Esta es la síntesis de tu idea. En un proyecto real, sería el punto de partida para la primera reunión.</p><dl><div><dt>Proyecto</dt><dd>{type}</dd></div><div><dt>Superficie</dt><dd>{size}</dd></div><div><dt>Prioridades</dt><dd>{focus.length?focus.join(', '):'A definir'}</dd></div></dl>{config&&<div className="ar-brief-config"><strong>Configuración de referencia</strong><p>{designSummary(config)[0].value}</p><p>{designSummary(config)[1].value}</p></div>}{appointment&&<p>Consulta simulada: {appointment}</p>}<div className="ar-pdf-actions"><button type="button" className="ar-solid" disabled={pdfBusy} onClick={exportBrief}><Download size={17}/>{pdfBusy?"Generando…":"Descargar brief PDF"}</button><button type="button" className="ar-back" onClick={()=>{setComplete(false);setStep(0)}}>Editar mi brief <ArrowRight size={18}/></button></div>{pdfError&&<p role="alert">{pdfError}</p>}</div>:<>
     <div className="ar-progress" aria-label={'Paso '+(step+1)+' de 3'}><span>Paso 0{step+1} / 03</span><div>{[0,1,2].map(i=><i key={i} className={i<=step?'active':''}/>)}</div></div>
     {step===0?<><h3>¿Qué imaginás construir?</h3><p>Elegí el tipo de proyecto que tenés en mente.</p><div className="ar-options">{types.map((v,i)=>{const Icon=[House,Layers3,PanelsTopLeft,Leaf][i];return <button type="button" key={v} aria-pressed={type===v} onClick={()=>setType(v)}><Icon size={21}/><span>{v}</span>{type===v&&<Check size={16}/>}</button>})}</div></>:step===1?<><h3>¿Qué superficie necesitás?</h3><p>Una estimación inicial es suficiente.</p><div className="ar-options">{sizes.map(v=><button type="button" key={v} aria-pressed={size===v} onClick={()=>setSize(v)}><Ruler size={21}/><span>{v}</span>{size===v&&<Check size={16}/>}</button>)}</div></>:<><h3>¿Qué es importante para vos?</h3><p>Podés combinar varias prioridades.</p><div className="ar-options ar-priorities">{priorities.map(v=><button type="button" key={v} aria-pressed={focus.includes(v)} onClick={()=>toggle(v)}><span>{v}</span>{focus.includes(v)&&<Check size={16}/>}</button>)}</div></>}
     <div className="ar-form-nav">{step>0?<button type="button" className="ar-back" onClick={()=>setStep(s=>s-1)}><ArrowLeft size={17}/> Atrás</button>:<span/>}<button className="ar-solid" type="button" onClick={()=>step===2?setComplete(true):setStep(s=>s+1)}>{step===2?'Generar brief':'Continuar'} <ArrowRight size={18}/></button></div>
    </>}
   </div>
  </section>
  <footer className="ar-footer"><div className="ar-shell"><a href="#arista-top" className="ar-wordmark">ARISTA<span>STUDIO</span></a><p>Concepto original de Lucber Digital.<br/>Obras, marca y consultas ficticias.</p><a href="/#proyectos">Ver otros proyectos <ArrowUpRight size={17}/></a></div></footer>
 </main>
}
