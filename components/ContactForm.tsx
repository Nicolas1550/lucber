'use client';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import {ArrowUpRight,CheckCircle2,MessageCircle,Send} from 'lucide-react';
import {wa} from '@/lib/content';
import {commercialOffers,findOffer,offerPriceLabel} from '@/lib/offers';
import {preparePartnerTracking} from '@/lib/partners-client';
import {clientAttribution} from '@/lib/attribution-client';
import {useCurrency} from './CurrencyProvider';

export default function ContactForm({planId}:{planId:string}){
 const [service,setService]=useState(planId),[busy,setBusy]=useState(false),[error,setError]=useState(''),[sent,setSent]=useState(false),[consent,setConsent]=useState(false);
 const form=useRef<HTMLFormElement>(null),inFlight=useRef(false);
 const {price,currency,note}=useCurrency();
 useEffect(()=>{if(!inFlight.current&&!sent)setService(planId)},[planId,sent]);
 function whatsapp(){
  const d=form.current?new FormData(form.current):new FormData(),plan=findOffer(service);
  const message=['¡Hola Lucber Digital! Quiero consultar por sus servicios.',d.get('name')?'Nombre: '+d.get('name'):'',d.get('business')?'Negocio: '+d.get('business'):'',plan?'Servicio: '+plan.name:'',plan?'Precio orientativo: '+offerPriceLabel(plan,price):'',currency==='USD'?note:'',d.get('idea')?'Proyecto: '+d.get('idea'):''].filter(Boolean).join('\n');
  window.open(wa(message),'_blank','noopener,noreferrer');
 }
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(inFlight.current||!consent||sent)return;
  inFlight.current=true;setBusy(true);setError('');
  const d=new FormData(e.currentTarget);
  try{
   await preparePartnerTracking();const response=await fetch('/api/chat/lead/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:d.get('name'),contact:d.get('contact'),business:d.get('business'),inquiry:d.get('idea'),service,consent,channel:'contact',attribution:clientAttribution()}),signal:AbortSignal.timeout(15000)});
   const data=await response.json();
   if(!response.ok||data.ok!==true){setError(typeof data.error==='string'?data.error:'No pudimos guardar tu consulta.');return;}
   setSent(true);
  }catch{setError('No pudimos confirmar el envío. Reintentá o escribinos por WhatsApp.');}
  finally{inFlight.current=false;setBusy(false)}
 }
 return <form ref={form} className="contact-form ld-contact-form" onSubmit={submit}>
  <h3>Contanos tu idea.</h3>
  {sent?<div role="status" className="ld-contact-confirm"><CheckCircle2 size={30}/><h4>Consulta recibida</h4><p>Guardamos tu solicitud. El equipo de Lucber te contactará para conversar sobre tu proyecto.</p><button className="button button-outline" type="button" onClick={()=>{setSent(false);setConsent(false);setError('')}}>Nueva consulta</button><a className="ld-contact-wa" href={wa('Hola Lucber Digital, ya envié mi consulta desde la web.')} target="_blank" rel="noopener noreferrer">Continuar en WhatsApp <ArrowUpRight size={16}/></a></div>:<>
  <fieldset disabled={busy}>
   <div className="form-row"><label>Tu nombre<input name="name" required minLength={2} maxLength={100} placeholder="Nombre y apellido" autoComplete="name"/></label><label>Tu negocio <small>(opcional)</small><input name="business" maxLength={100} placeholder="Nombre de tu marca" autoComplete="organization"/></label></div>
   <label>Correo o teléfono<input name="contact" required maxLength={160} minLength={5} placeholder="¿Cómo podemos contactarte?"/></label>
   <label>Servicio de interés<select name="service" value={service} onChange={e=>setService(e.target.value)}><option value="">Todavía no sé</option>{commercialOffers.filter(p=>p.id===planId||p.id===service||(!p.crm&&!p.advertising&&p.kind!=='pack')||p.id==='meta-ads').map(p=><option value={p.id} key={p.id}>{p.name} — {offerPriceLabel(p,price)}</option>)}</select></label>
   <label>Tu idea<textarea rows={4} name="idea" placeholder="¿Qué necesitás: web, redes o publicidad?" required minLength={3} maxLength={1200}/></label>
   <label className="ld-contact-consent"><input type="checkbox" required checked={consent} onChange={e=>setConsent(e.target.checked)}/><span>Autorizo a Lucber Digital a guardar mis datos para responder esta consulta. <a href="/privacidad/">Política de privacidad</a>.</span></label>
  </fieldset>
  {error&&<p role="alert" className="ld-contact-error">{error}</p>}
  <button className="button button-accent" type="submit" data-track="quote_send" disabled={busy||!consent}><Send size={18}/>{busy?'Guardando consulta…':'Enviar consulta'}</button>
  <button className="ld-contact-wa" type="button" data-track="whatsapp" onClick={whatsapp} disabled={busy}><MessageCircle size={18}/> Prefiero WhatsApp <ArrowUpRight size={15}/></button>
  <small className="form-help">Si elegís WhatsApp, abrimos el mensaje preparado sin registrar tus datos en el formulario.</small>
  </>}
 </form>
}
