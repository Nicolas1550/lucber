'use client';
import {useState,type FormEvent} from 'react';
import {PanelTop,Layers,ShoppingBag,CheckCircle2,MessageCircle,ArrowUpRight,Send,Check,Megaphone,Monitor,Globe2} from 'lucide-react';
import {useCurrency,CurrencyNote} from './CurrencyProvider';
import {wa} from '@/lib/content';
import {advertising,crmAddon,baseWebPrice,offerWithCrm,findOffer,offersFor,offerConditions,offerPriceLabel,type OfferKind} from '@/lib/offers';
import {optionLabels,type QuoteOption} from '@/lib/commercial-shared';
import {preparePartnerTracking} from '@/lib/partners-client';
import {clientAttribution} from '@/lib/attribution-client';
import CrmToggle from './CrmToggle';
const categories=[{id:'web',title:'Web',icon:Globe2},{id:'marketing',title:'Redes',icon:Megaphone},{id:'pack',title:'Web + redes',icon:Monitor},{id:'ads',title:'Publicidad',icon:ShoppingBag}] as const;
const webIcons=[PanelTop,Layers,ShoppingBag];
export default function SmartCalculator({planId,setPlan,withCrm}:{planId:string,setPlan:(v:string)=>void;withCrm:boolean}){
 const {price,amount,currency,note}=useCurrency();
 const plan=findOffer(planId)||offersFor('web')[0];
 const kind=plan.kind;
 const [options,setOptions]=useState<QuoteOption[]>([]),[brand,setBrand]=useState(''),[idea,setIdea]=useState(''),[name,setName]=useState(''),[contact,setContact]=useState(''),[consent,setConsent]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[sentPlan,setSentPlan]=useState('');
 const sent=sentPlan===plan.id;
 const validOptions=plan.webPrice?options:[];
 const selected=validOptions.map(x=>optionLabels[x]);
 const choices=offersFor(kind,plan.advertising,plan.crm);
 const message=['¡Hola Lucber Digital! Me interesa '+plan.name+'.','Precio orientativo: '+offerPriceLabel(plan,price)+'.',offerConditions(plan,price),currency==='USD'?note:'',brand?'Negocio: '+brand:'',selected.length?'Necesito también: '+selected.join(', '):'',idea].filter(Boolean).join('\n');
 function select(id:string){setPlan(id);setSentPlan('');setError('')}
 function category(k:OfferKind){select(offersFor(k,false,withCrm)[0].id)}
 function addAds(){if(plan.tierIndex==null)return;select(offersFor(kind,!plan.advertising,plan.crm)[plan.tierIndex].id)}
 function toggle(x:QuoteOption){setOptions(prev=>prev.includes(x)?prev.filter(v=>v!==x):[...prev,x]);}
 async function submit(event:FormEvent){event.preventDefault();if(busy||!consent)return;setBusy(true);setError('');const requestedId=plan.id;
  try{
   await preparePartnerTracking();const r=await fetch('/api/chat/lead/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,contact,business:brand,inquiry:idea.trim()||'Solicito una propuesta para '+plan.name+'.',service:requestedId,options:validOptions,consent,channel:'calculator',attribution:clientAttribution()}),signal:AbortSignal.timeout(15000)});
   const data=await r.json();if(!r.ok||!data.ok){setError(data.error||'No pudimos guardar tu consulta. Intentá de nuevo.');return;}setSentPlan(requestedId);
  }catch{setError('No pudimos conectar. Probá nuevamente o escribinos por WhatsApp.');}finally{setBusy(false);}
 }
 return <section className="quote-section" id="cotizador"><div className="shell quote-grid smart-quote-grid">
 <div className="quote-copy"><div className="section-label"><span/> COTIZADOR</div><h2>Armá tu<br/>proyecto<span className="period">.</span></h2><p>Elegí el servicio que necesitás. Calculá el costo orientativo y envianos tu consulta para preparar una propuesta.</p>
 <div className="quote-categories" role="group" aria-label="Tipo de servicio">{categories.map(c=>{const Icon=c.icon;return <button key={c.id} type="button" disabled={busy} aria-pressed={kind===c.id} onClick={()=>category(c.id)}><Icon size={18}/>{c.title}</button>})}</div>
 <div className="quote-options" role="group" aria-label="Elegí un plan">{choices.map((p,i)=>{const Icon=kind==='web'?webIcons[i]:kind==='pack'?Monitor:Megaphone;return <button key={p.id} type="button" disabled={busy} onClick={()=>select(p.id)} className={p.id===plan.id?'selected':''} aria-pressed={p.id===plan.id}><Icon size={21}/><span>{p.name.replace(' + Meta Ads','').replace(' + CRM','')}{p.pieces&&<small>{p.pieces} contenidos/mes</small>}</span>{p.id===plan.id?<CheckCircle2 size={20}/>:<span className="radio-icon"/>}</button>})}</div>
 {(kind==='marketing'||kind==='pack')&&<div className="quote-ad-option"><label><input type="checkbox" checked={plan.advertising} onChange={addAds} disabled={busy}/><span><strong>Sumar gestión de Meta Ads</strong><small>+{price(advertising.bundledPrice)}/mes · inversión publicitaria aparte</small></span></label></div>}
 {plan.webPrice>0&&<div className="quote-crm-option"><CrmToggle checked={plan.crm} onChange={value=>select(offerWithCrm(plan,value).id)} disabled={busy}/><p>Centralizá consultas, clientes, seguimiento, presupuestos y avances del proyecto.</p></div>}
 {plan.webPrice>0&&<div className="smart-scope"><h3>¿Qué más necesitás?</h3><div className="smart-options">{(Object.keys(optionLabels) as QuoteOption[]).map(key=><button type="button" key={key} data-track="quote" className={options.includes(key)?'selected':''} aria-pressed={options.includes(key)} onClick={()=>toggle(key)}><span className="smart-check">{options.includes(key)&&<Check size={14}/>}</span>{optionLabels[key]}</button>)}</div><p>Los extras se cotizan por separado según el alcance.</p></div>}</div>
 <div className="quote-result"><header aria-live="polite"><span className="quote-caption">TU PROPUESTA</span><h3>{plan.name}</h3><span className="smart-from">{kind==='pack'?'Primer mes (desarrollo + abono mensual)':plan.monthly?'Abono mensual':'Precio de desarrollo · pago único'}</span><b>{amount(plan.price)} <small>{currency}{plan.monthly&&kind!=='pack'?'/mes':''}</small></b>
 {(kind==='pack'||plan.crm)&&<div className="quote-recurring"><span>Web (pago único): {price(baseWebPrice(plan))}</span>{plan.crm&&<span>CRM integrado (pago único): {price(crmAddon.price)}</span>}{kind==='pack'&&<><span>Marketing{plan.advertising?' + Meta Ads':''} (mensual): {price(plan.monthly)}/mes</span><strong>Desde el segundo mes: {price(plan.monthly)}/mes</strong><span>Contratación mínima de 3 meses de marketing.</span></>}</div>}
 <CurrencyNote/><p>{plan.use}{plan.advertising&&kind!=='ads'?' La inversión publicitaria se paga aparte.':''}</p></header>
 <ul className="smart-features">{plan.features.map(x=><li key={x}><Check size={15}/>{x}</li>)}</ul>{plan.crm&&<p className="quote-crm-terms">{crmAddon.conditions}</p>}{selected.length>0&&<div className="smart-extras"><strong>Funcionalidades a cotizar</strong><span>{selected.join(' · ')}</span></div>}
 {sent?<div className="smart-success" role="status"><CheckCircle2 size={28}/><h3>¡Solicitud recibida!</h3><p>Guardamos tu pedido. Te contactaremos para confirmar los detalles y el presupuesto.</p><button className="button button-outline" onClick={()=>{setSentPlan('');setName('');setContact('');setConsent(false);}}>Nueva consulta</button></div>:<form className="smart-form" onSubmit={submit}><label>Tu nombre<input required minLength={2} maxLength={100} value={name} onChange={e=>setName(e.target.value)} autoComplete="name" placeholder="Nombre y apellido"/></label><label>Correo o teléfono<input required minLength={5} maxLength={160} value={contact} onChange={e=>setContact(e.target.value)} placeholder="¿Cómo podemos contactarte?"/></label><label>Tu negocio <small>(opcional)</small><input value={brand} maxLength={100} onChange={e=>setBrand(e.target.value)} placeholder="Nombre o rubro"/></label><label>Contanos tu idea <small>(opcional)</small><textarea maxLength={1200} rows={3} value={idea} onChange={e=>setIdea(e.target.value)} placeholder="¿Qué objetivo querés lograr?"/></label><label className="smart-consent"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} required/> Autorizo a Lucber Digital a contactarme por esta solicitud.</label>{error&&<p className="smart-error" role="alert">{error}</p>}<button type="submit" data-track="quote_send" className="button button-accent" disabled={!consent||busy}><Send size={18}/>{busy?'Guardando…':'Solicitar presupuesto'}</button><a className="smart-whatsapp" href={wa(message)} target="_blank" rel="noreferrer"><MessageCircle size={17}/> Prefiero WhatsApp <ArrowUpRight size={15}/></a></form>}
 <small>El importe final, los plazos y los servicios adicionales se confirman en una propuesta comercial.</small></div></div></section>;
}
