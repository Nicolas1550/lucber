'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUpRight, Bot, CheckCircle2, LoaderCircle, MessageCircle, Send, Sparkles, X, RotateCcw, ClipboardList } from 'lucide-react';
import {preparePartnerTracking} from '@/lib/partners-client';
import { clientAttribution } from '@/lib/attribution-client';
import { wa } from '@/lib/content';
import './lucber-chat.css';
import {useCurrency} from './CurrencyProvider';

type Message = {role:'user'|'assistant';content:string};
const welcome: Message = { role:'assistant', content:'¡Hola! Soy el asistente virtual de Lucber Digital. Te ayudo a elegir una web, un plan de marketing o campañas para tu negocio. ¿Qué necesitás?' };
const suggestions = ['¿Cuánto cuesta una landing page?', 'Quiero una tienda online', '¿Qué incluyen los planes de marketing?', '¿Cómo funcionan las campañas de Meta Ads?'];

export default function LucberChat() {
  const {currency}=useCurrency();
  const [open,setOpen] = useState(false);
  const [messages,setMessages] = useState<Message[]>([welcome]);
  const [input,setInput] = useState('');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [showLead,setShowLead] = useState(false);
  const [leadBusy,setLeadBusy] = useState(false);
  const [leadError,setLeadError] = useState('');
  const [leadSent,setLeadSent] = useState(false);
  const logRef=useRef<HTMLDivElement>(null);
  const inputRef=useRef<HTMLTextAreaElement>(null);
  const launchRef=useRef<HTMLButtonElement>(null);
  const sending=useRef(false);
  const saving=useRef(false);

  useEffect(() => { if(open) inputRef.current?.focus(); },[open]);
  useEffect(() => { if(open&&!showLead&&logRef.current) logRef.current.scrollTop=logRef.current.scrollHeight; },[open,messages,busy,error,showLead]);
  useEffect(() => {
    if (!open) return;
    const handle=(e:KeyboardEvent)=>{if(e.key==='Escape'){setOpen(false);launchRef.current?.focus();}};
    document.addEventListener('keydown',handle);
    return ()=>document.removeEventListener('keydown',handle);
  },[open]);

  const close=()=>{setOpen(false);launchRef.current?.focus();};
  async function send(text:string) {
    const content=text.trim();
    if(!content||content.length>500||sending.current) return;
    sending.current=true; setBusy(true);setError('');setInput('');
    const next:Message[]=[...messages,{role:'user',content}];
    setMessages(next);
    const context=next.filter(m=>m!==welcome).slice(-6);
    try {
      const response=await fetch('/api/chat/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:context,currency}),signal:AbortSignal.timeout(26000)});
      const data=await response.json();
      if(!response.ok||typeof data.reply!=='string') {setError(data.error||'No pudimos responder. Probá de nuevo o escribinos por WhatsApp.');return;}
      setMessages([...next,{role:'assistant',content:data.reply}]);
    } catch {setError('No pudimos conectar con el asistente. Podés continuar por WhatsApp.');}
    finally {sending.current=false;setBusy(false);inputRef.current?.focus();}
  }
  async function submitLead(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(saving.current||sending.current)return;
    const data=new FormData(event.currentTarget);
    saving.current=true;setLeadBusy(true);setLeadError('');
    try {
      await preparePartnerTracking();const response=await fetch('/api/chat/lead/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:data.get('name'),contact:data.get('contact'),inquiry:data.get('inquiry'),consent:data.get('consent')==='on',channel:'chat',messages:messages.filter(m=>m!==welcome).slice(-40),attribution:clientAttribution()}),signal:AbortSignal.timeout(15000)});
      const result=await response.json();
      if(!response.ok||!result.ok){setLeadError(result.error||'No pudimos guardar tu solicitud.');return;}
      setLeadSent(true);
    } catch {setLeadError('No pudimos guardar tu solicitud. Podés escribirnos por WhatsApp.');}
    finally {saving.current=false;setLeadBusy(false);}
  }

  return <div className="lc-chat">
    {open&&<section className="lc-panel" role="region" aria-label="Asistente virtual de Lucber Digital">
      <header className="lc-header">
        <div className="lc-avatar"><Bot size={25} strokeWidth={1.8}/><span/></div>
        <div className="lc-heading"><strong>Lucber AI</strong><small>Asistente virtual</small></div>
        <button title="Reiniciar conversación" aria-label="Reiniciar conversación" disabled={busy||leadBusy} data-track="chat_reset" className="lc-icon" onClick={()=>{setMessages([welcome]);setError('');setInput('');setShowLead(false);setLeadSent(false);setLeadError('');}}><RotateCcw size={16}/></button>
        <button className="lc-icon" data-track="chat_close" aria-label="Cerrar chat" onClick={close}><X size={21}/></button>
      </header>
      <div className="lc-content">
        {!showLead ? <>
          <div className="lc-log" ref={logRef} role="log" aria-live="polite" aria-relevant="additions text">
            {messages.map((message,i)=><div key={i} className={'lc-message '+(message.role==='user'?'lc-user':'lc-assistant')}>
              {message.role==='assistant'&&<Bot size={16} className="lc-message-icon" aria-hidden="true"/>}
              <p>{message.content}</p>
            </div>)}
            {messages.length===1&&!busy&&<div className="lc-suggest">{suggestions.map(s=><button key={s} onClick={()=>void send(s)}>{s}<ArrowUpRight size={14}/></button>)}</div>}
            {busy&&<div className="lc-message lc-assistant lc-thinking" role="status"><LoaderCircle size={17} className="lc-spin"/>Preparando respuesta…</div>}
            {error&&<div className="lc-error" role="alert">{error}</div>}
          </div>
          <div className="lc-actions">
            <button data-track="chat_quote" disabled={busy} onClick={()=>{setShowLead(true);setLeadError('');}}><ClipboardList size={15}/> Solicitar presupuesto</button>
            <a href={wa('Hola Lucber Digital, quiero consultar sobre sus servicios.')} target="_blank" rel="noopener noreferrer"><MessageCircle size={15}/> WhatsApp <ArrowUpRight size={13}/></a>
          </div>
          <form className="lc-composer" onSubmit={e=>{e.preventDefault();void send(input);}}>
            <textarea ref={inputRef} rows={1} value={input} onChange={e=>setInput(e.target.value)} placeholder="Escribí tu consulta..." aria-label="Tu consulta" maxLength={500} disabled={busy} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void send(input);}}}/>
            <button className="lc-send" type="submit" disabled={busy||!input.trim()} data-track="chat_send" aria-label="Enviar consulta">{busy?<LoaderCircle size={18} className="lc-spin"/>:<Send size={18}/>}</button>
          </form>
          <p className="lc-disclaimer">IA · Puede equivocarse. No compartas datos sensibles.</p>
        </>:<div className="lc-lead">
          <button className="lc-back" onClick={()=>setShowLead(false)}>← Volver al chat</button>
          {leadSent?<div className="lc-success" role="status"><CheckCircle2 size={36}/><h3>¡Solicitud recibida!</h3><p>Guardamos tu consulta para que Lucber Digital pueda ponerse en contacto con vos.</p><button onClick={()=>setShowLead(false)}>Volver al chat</button></div>:<>
            <h3>Contanos tu proyecto.</h3><p>Dejanos tus datos para preparar una propuesta.</p>
            <form className="lc-lead-form" onSubmit={submitLead}>
              <label>Nombre <input name="name" placeholder="Tu nombre" required minLength={2} maxLength={100} autoComplete="name"/></label>
              <label>Email o teléfono <input name="contact" placeholder="Cómo podemos contactarte" required minLength={5} maxLength={160}/></label>
              <label>¿Qué necesitás? <textarea name="inquiry" rows={3} placeholder="Ej.: una tienda de indumentaria..." required minLength={3} maxLength={1200}/></label>
              <label className="lc-check"><input type="checkbox" name="consent" required/> <span>Autorizo a Lucber Digital a guardar estos datos junto con los últimos 40 mensajes del chat y contactarme por esta consulta.</span></label>
              <p className="lc-disclaimer">La conversación se adjunta automáticamente al presupuesto para que el equipo conozca tu consulta. <a href="/privacidad/" target="_blank" rel="noreferrer">Privacidad</a></p>
              {leadError&&<div role="alert" className="lc-error">{leadError}</div>}
              <button data-track="quote_send" className="lc-submit" type="submit" disabled={leadBusy}>{leadBusy?'Guardando…':'Enviar solicitud'} <Send size={16}/></button>
            </form>
            <a className="lc-alternate" href={wa('Hola Lucber Digital, quiero solicitar un presupuesto.')} target="_blank" rel="noopener noreferrer">Prefiero escribir por WhatsApp <ArrowUpRight size={14}/></a>
          </>}
        </div>}
      </div>
    </section>}
    <button ref={launchRef} data-track={open?"chat_close":"chat"} className="lc-launch" aria-label={open?'Cerrar asistente virtual':'Abrir asistente virtual'} aria-expanded={open} onClick={()=>open?close():setOpen(true)}>
      {open?<X size={25}/>:<><Sparkles size={22}/><span>Consultanos</span></>}
    </button>
  </div>;
}
