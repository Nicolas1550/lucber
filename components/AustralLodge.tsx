'use client';
import {useEffect,useState} from 'react';
import {ArrowLeft,ArrowUpRight,ArrowRight,CalendarDays,Users,Mountain,Check,MapPin,Waves,BedDouble,Maximize,Plus,Minus,Sunrise,TreePine,Download,Wallet,CreditCard} from 'lucide-react';
import {stays,experiences,bookingQuote,isoDay,nextDay,type StayId,type ExperienceId} from '@/lib/showcase-booking';

import {AustralRooms,AustralMap,AustralPackages,AustralItinerary,auMoney as usd} from './AustralPro';
import {roomAvailability,normalizeItinerary} from '@/lib/showcase-pro';
import {downloadDemoPdf} from '@/lib/showcase-pdf';
const localDate=(d:string)=>d.split('-').reverse().join('/');
export default function AustralLodge(){
 const [today,setToday]=useState('');
 const [arrival,setArrival]=useState('');
 const [departure,setDeparture]=useState('');
 const [guests,setGuests]=useState(2);
 const [stayId,setStay]=useState<StayId>('suite');
 const [extras,setExtras]=useState<ExperienceId[]>([]);
 const [stage,setStage]=useState(0),[checked,setChecked]=useState(false),[days,setDays]=useState<Partial<Record<ExperienceId,number>>>({}),[method,setMethod]=useState<'demo'|'lodge'>('demo'),[pdfBusy,setPdfBusy]=useState(false),[pdfError,setPdfError]=useState('');
 const stay=stays.find(x=>x.id===stayId)!;
 const quote=bookingQuote(arrival,departure,guests,stayId,extras,today);
 const availability=roomAvailability(today,arrival,departure,guests,stayId);
 const valid=quote.valid&&availability.available;
 const itinerary=normalizeItinerary(extras,days,quote.valid?quote.nights:1);
 async function exportBooking(){if(!quote.valid||!availability.available)return;setPdfBusy(true);setPdfError('');try{await downloadDemoPdf('AUSTRAL-reserva-demo.pdf','AUSTRAL LODGE','Resumen de estadía simulada',[{label:'Alojamiento',value:stay.name},{label:'Llegada y salida',value:localDate(arrival)+' - '+localDate(departure)},{label:'Huéspedes y noches',value:guests+' huéspedes / '+quote.nights+' noches'},{label:'Itinerario',value:itinerary.map(e=>'Día '+e.day+': '+e.name).join(' | ')||'Sin adicionales'},{label:'Importe alojamiento',value:usd(quote.lodging)},{label:'Experiencias',value:usd(quote.activities)},{label:'Total ilustrativo',value:usd(quote.total)},{label:'Método simulado',value:method==='demo'?'Tarjeta de demostración - no se debitó importe':'Pago en alojamiento - no hay reserva real'}])}catch{setPdfError('No se pudo generar el PDF. Intentá nuevamente.')}finally{setPdfBusy(false)}}
 useEffect(()=>{const d=isoDay(new Date());setToday(d);setArrival(nextDay(d,7));setDeparture(nextDay(d,10))},[]);
 function changeArrival(v:string){setArrival(v);if(v&&(!departure||departure<=v))setDeparture(nextDay(v));setStage(0)}
 function changeDeparture(v:string){setDeparture(v);setStage(0)}
 function changeGuests(v:number){const count=Math.min(4,Math.max(1,v));setGuests(count);if(count>stay.capacity)setStay('cabin');setStage(0)}
 function selectStay(id:StayId){if(roomAvailability(today,arrival,departure,guests,id).available){setStay(id);setStage(0)}}
 function toggleExtra(id:ExperienceId){setExtras(prev=>prev.includes(id)?prev.filter(x=>x!==id):[...prev,id]);setStage(0)}
 function setPack(value:ExperienceId[]){setExtras(value);setStage(0)}
 function setDay(id:ExperienceId,value:number){setDays(prev=>({...prev,[id]:value}))}
 return <main className="austral-page" id="au-top">
  <div className="au-demo"><a href="/#proyectos"><ArrowLeft size={14}/> Volver a Lucber Digital</a><span>Concepto hotelero · Reservas de demostración</span></div>
  <section className="au-hero">
   <img className="au-hero-bg" src="/assets/showcase/austral.webp" alt="Refugio de madera a orillas de un lago con montañas patagónicas" width="1500" height="1000" fetchPriority="high"/>
   <div className="au-shell au-hero-inner">
    <header className="au-nav"><a href="#au-top" className="au-brand" aria-label="Austral Lodge inicio"><Mountain size={30} strokeWidth={1.2}/><span>AUSTRAL<small>LODGE &amp; NATURE</small></span></a><nav aria-label="Navegación de Austral"><a href="#au-refugios">Refugios</a><a href="#au-experiencias">Experiencias</a><a href="#au-reserva">Reservas</a></nav><a href="#au-reserva" className="au-hero-cta">Reservar estadía <ArrowUpRight size={16}/></a></header>
    <div className="au-hero-copy"><span className="au-eyebrow"><MapPin size={15}/> Sur de la Patagonia</span><h1>Lejos de todo.<br/><i>Cerca de vos.</i></h1><p>Refugios inmersos en la naturaleza, donde la montaña marca el ritmo y cada mañana empieza junto al lago.</p><a href="#au-refugios" className="au-hero-link">Descubrí tu refugio <ArrowRight size={18}/></a></div>
    <div className="au-hero-foot"><span><Waves size={17}/> A orillas del agua</span><span><TreePine size={17}/> Naturaleza inmersiva</span><span><Sunrise size={17}/> Una pausa del mundo</span></div>
   </div>
  </section>
  <div className="au-shell au-reservation-shortcut">
   <div><span className="au-small">Planificá tu viaje</span><strong>Tu escapada al sur.</strong></div>
   <label><CalendarDays size={19}/><span>Check-in<input type="date" aria-label="Fecha de llegada" min={today} value={arrival} onChange={e=>changeArrival(e.target.value)} /></span></label>
   <label><CalendarDays size={19}/><span>Check-out<input type="date" aria-label="Fecha de salida" min={nextDay(arrival)||today} max={nextDay(arrival,30)||undefined} value={departure} onChange={e=>changeDeparture(e.target.value)}/></span></label>
   <div className="au-guests"><Users size={20}/><div><span>Huéspedes</span><div className="au-stepper"><button type="button" onClick={()=>changeGuests(guests-1)} disabled={guests<=1} aria-label="Quitar huésped"><Minus size={14}/></button><strong aria-live="polite">{guests}</strong><button type="button" onClick={()=>changeGuests(guests+1)} disabled={guests>=4} aria-label="Agregar huésped"><Plus size={14}/></button></div></div></div>
   <a href="#au-refugios" className="au-primary" onClick={()=>setChecked(true)}>Buscar disponibilidad <ArrowRight size={18}/></a>
  </div>
  <AustralRooms today={today} arrival={arrival} departure={departure} guests={guests} stayId={stayId} onPick={selectStay} checked={checked}/>
  <AustralMap/>
  <section className="au-explore" id="au-experiencias"><div className="au-shell au-explore-grid"><div className="au-explore-image"><img src="/assets/showcase/austral-lake.webp" width="768" height="512" alt="Canoa de madera en la orilla de un lago entre montañas" loading="lazy"/><span>El lago al amanecer</span></div><div className="au-explore-content"><div className="au-small">Experiencias</div><h2>El lujo de<br/><i>lo simple.</i></h2><p>Explorá el paisaje a tu ritmo. Sumá actividades al viaje y personalizá tu estadía.</p><div className="au-extras">{experiences.map((e,i)=>{const Icon=[Waves,Mountain,Sunrise,TreePine][i];return <button type="button" key={e.id} aria-pressed={extras.includes(e.id)} onClick={()=>toggleExtra(e.id)}><Icon size={24}/><span><strong>{e.name}</strong><small>{e.description}</small><small>{usd(e.price)} / persona</small></span><span className="au-add">{extras.includes(e.id)?<Check size={18}/>:<Plus size={18}/>}</span></button>})}</div><AustralPackages extras={extras} onChange={setPack} guests={guests}/></div></div></section>
  <section className="au-shell au-booking" id="au-reserva"><div className="au-booking-intro"><div className="au-small">Tu estadía</div><h2>Hacé espacio<br/><i>para viajar.</i></h2><p>Elegí fechas, huéspedes y experiencias. El precio se actualiza al instante, sin intermediarios ni pasos innecesarios.</p><div className="au-notice"><Check size={19}/><span>Simulación · No se solicitan datos personales, no hay disponibilidad real y no se efectúan cargos.</span></div></div>
   <div className="au-order au-order-pro">
    <div className="au-checkout-progress" aria-label={'Etapa '+(stage+1)+' de 4'}>{['Estadía','Itinerario','Pago demo','Resumen'].map((label,i)=><span key={label} className={i<=stage?'active':''}><i>{i<stage?<Check size={12}/>:i+1}</i>{label}</span>)}</div>
    {stage===3&&valid&&quote.valid?<div className="au-success" role="status"><span><Check size={30}/></span><h3>¡Estadía simulada!</h3><p>Finalizaste el recorrido de reserva. No se creó ninguna reserva real, no se capturaron datos y no hubo cargos.</p><dl><div><dt>Alojamiento</dt><dd>{stay.name}</dd></div><div><dt>Fechas</dt><dd>{localDate(arrival)} – {localDate(departure)}</dd></div><div><dt>Huéspedes</dt><dd>{guests}</dd></div><div><dt>Itinerario</dt><dd>{itinerary.length?itinerary.map(e=>'Día '+e.day+': '+e.name).join(' · '):'Sin adicionales'}</dd></div><div><dt>Método de pago</dt><dd>{method==='demo'?'Tarjeta de demostración':'En alojamiento (demo)'}</dd></div><div className="au-total"><dt>Total simulado</dt><dd>{usd(quote.total)}</dd></div></dl><button type="button" className="au-primary" disabled={pdfBusy} onClick={exportBooking}><Download size={18}/>{pdfBusy?'Generando…':'Descargar resumen PDF'}</button><button type="button" className="au-back-btn" onClick={()=>setStage(0)}>Modificar mi estadía <ArrowRight size={18}/></button>{pdfError&&<p role="alert">{pdfError}</p>}</div>:<>
      <div className="au-order-room"><img src={stay.image} alt="" width="115" height="82" loading="lazy"/><div><div className="au-small">Alojamiento elegido</div><h3>{stay.name}</h3><span>{usd(stay.rate)} / noche</span></div></div>
      {stage===0&&<div className="au-booking-fields"><label>Llegada<input type="date" aria-label="Llegada de reserva" min={today} value={arrival} onChange={e=>changeArrival(e.target.value)}/></label><label>Salida<input type="date" aria-label="Salida de reserva" min={nextDay(arrival)||today} max={nextDay(arrival,30)||undefined} value={departure} onChange={e=>changeDeparture(e.target.value)}/></label><label>Huéspedes<select aria-label="Huéspedes de reserva" value={guests} onChange={e=>changeGuests(Number(e.target.value))}>{[1,2,3,4].map(n=><option key={n} value={n}>{n} {n===1?'persona':'personas'}</option>)}</select></label><label>Alojamiento<select aria-label="Alojamiento de reserva" value={stayId} onChange={e=>selectStay(e.target.value as StayId)}>{stays.map(s=><option key={s.id} value={s.id} disabled={s.id!==stayId&&!roomAvailability(today,arrival,departure,guests,s.id).available}>{s.name}</option>)}</select></label></div>}
      {stage===1&&quote.valid&&<AustralItinerary arrival={arrival} nights={quote.nights} extras={extras} days={days} onDay={setDay}/>}
      {stage===2&&<div className="au-payment-demo"><h3>¿Cómo pagarías?</h3><p>Elegí un método ficticio, sin ingresar información bancaria ni realizar una transacción.</p><button type="button" aria-pressed={method==='demo'} onClick={()=>setMethod('demo')}><CreditCard size={23}/><span><strong>Tarjeta de demostración</strong><small>Pago simulado, sin tarjeta real</small></span>{method==='demo'&&<Check size={18}/>}</button><button type="button" aria-pressed={method==='lodge'} onClick={()=>setMethod('lodge')}><Wallet size={23}/><span><strong>Pago en el alojamiento</strong><small>Reserva de ejemplo, sin compromiso</small></span>{method==='lodge'&&<Check size={18}/>}</button></div>}
      {quote.valid?<dl aria-live="polite"><div><dt>{usd(stay.rate)} × {quote.nights} {quote.nights===1?'noche':'noches'}</dt><dd>{usd(quote.lodging)}</dd></div>{experiences.filter(e=>extras.includes(e.id)).map(e=><div key={e.id}><dt>{e.name} × {guests}</dt><dd>{usd(e.price*guests)}</dd></div>)}<div className="au-total"><dt>Total estimado</dt><dd>{usd(quote.total)}</dd></div></dl>:<p className="au-error" role="status">{quote.error}</p>}
      {quote.valid&&!availability.available&&<p className="au-error" role="status">{availability.reason}. Elegí otras fechas o un refugio disponible.</p>}
      <div className="au-checkout-actions">{stage>0&&<button type="button" className="au-back-btn" onClick={()=>setStage(stage-1)}><ArrowLeft size={16}/> Atrás</button>}<button type="button" className="au-primary au-confirm" disabled={!valid} onClick={()=>{if(valid)setStage(n=>Math.min(3,n+1))}}>{stage===0?'Simular reserva':stage===1?'Continuar al pago demo':'Confirmar simulación'} <ArrowRight size={19}/></button></div><p className="au-order-note">Tarifas ilustrativas en USD. No se realiza ninguna operación comercial.</p>
     </>}
   </div>
  </section>
  <footer className="au-footer"><div className="au-shell"><a href="#au-top" className="au-brand"><Mountain size={30} strokeWidth={1.2}/><span>AUSTRAL<small>LODGE &amp; NATURE</small></span></a><p>Un concepto original de Lucber Digital.<br/>Marca, alojamientos, imágenes y tarifas ilustrativos.</p><a href="/#proyectos">Ver otros proyectos <ArrowUpRight size={16}/></a></div></footer>
 </main>
}
