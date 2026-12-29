'use client';
import {useState} from 'react';
import {createAuthClient} from '@neon/auth/next';
import {ArrowLeft,ArrowRight,LockKeyhole,MailCheck,Mail,KeyRound} from 'lucide-react';
const authClient=createAuthClient();
export default function Login(){
 const [email,setEmail]=useState(''),[otp,setOtp]=useState(''),[busy,setBusy]=useState(false),[sent,setSent]=useState(false),[error,setError]=useState('');
 async function sendCode(event?:React.FormEvent){
  event?.preventDefault();if(busy)return;setBusy(true);setError('');
  try{
   const result=await authClient.emailOtp.sendVerificationOtp({email:email.trim().toLowerCase(),type:'sign-in'});
   if(result.error){setError(result.error.status===403?'Este correo no está autorizado. Contactá al administrador.':'No pudimos enviar el código. Revisá el correo e intentá nuevamente.');return;}
   setSent(true);setOtp('');
  }catch{setError('No pudimos conectar. Intentá nuevamente.');}
  finally{setBusy(false);}
 }
 async function submitCode(event:React.FormEvent){
  event.preventDefault();if(busy||!/^\d{6}$/.test(otp))return;setBusy(true);setError('');
  try{
   const result=await authClient.signIn.emailOtp({email:email.trim().toLowerCase(),otp});
   if(result.error){setError('Código incorrecto o vencido. Solicitá uno nuevo si es necesario.');return;}
   // La sesión es creada por Neon mediante cookies HttpOnly. Comprobamos
   // también que la API privada reconoce al administrador antes de navegar.
   const check=await fetch('/api/admin/session/',{credentials:'same-origin',cache:'no-store'});
   if(!check.ok){setError('No se guardó la sesión. Permití las cookies de localhost e intentá con un código nuevo.');return;}
   location.replace('/admin/');
  }catch{setError('No pudimos conectar. Intentá nuevamente.');}
  finally{setBusy(false);}
 }
 return <main className="la-login"><a className="la-back" href="/"><ArrowLeft size={16}/> Volver al sitio</a><section className="la-login-card"><div className="la-brand"><img src="/assets/lucber-icon.png" alt=""/><span>Lucber <b>Digital</b></span></div><div className="la-login-icon">{sent?<MailCheck size={28}/>:<LockKeyhole size={28}/>}</div><h1>{sent?'Ingresá el código':'Acceso al panel'}</h1><p>{sent?'Te enviamos un código de un solo uso. Buscalo en tu correo y escribilo acá.':'Ingresá con tu correo autorizado. Recibirás un código de 6 dígitos para iniciar sesión.'}</p>{sent?<form onSubmit={submitCode}><p className="la-email" style={{margin:'0 0 4px'}}>{email}</p><label htmlFor="admin-otp">Código de verificación</label><div className="la-field"><KeyRound size={18}/><input id="admin-otp" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,''))} required placeholder="000000" autoFocus/></div>{error&&<p role="alert" className="la-error">{error}</p>}<button className="la-primary" disabled={busy||otp.length!==6}>{busy?'Verificando…':'Ingresar al panel'}<ArrowRight size={17}/></button><button className="la-secondary" type="button" disabled={busy} onClick={()=>void sendCode()}>Reenviar código</button><button className="la-secondary" type="button" disabled={busy} onClick={()=>{setSent(false);setOtp('');setError('');}}>Cambiar correo</button></form>:<form onSubmit={sendCode}><label htmlFor="admin-email">Correo electrónico</label><div className="la-field"><Mail size={18}/><input id="admin-email" type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="nombre@correo.com"/></div>{error&&<p role="alert" className="la-error">{error}</p>}<button className="la-primary" disabled={busy}>{busy?'Enviando…':'Enviar código de acceso'}<ArrowRight size={17}/></button></form>}<div className="la-login-footer"><LockKeyhole size={14}/> Solo personal autorizado · Acceso privado</div></section></main>;
}
