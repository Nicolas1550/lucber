'use client';
import {useEffect} from 'react';
import {AlertCircle,RefreshCw,ArrowLeft} from 'lucide-react';
type Props={error?:unknown;retry?:()=>void;reset?:()=>void;area?:'admin'|'clientes'|'public'};
export default function RecoveryScreen({error,retry,reset,area='public'}:Props){
 const digest=error instanceof Error&&'digest' in error&&typeof error.digest==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(error.digest)?error.digest:null;
 useEffect(()=>{if(error)console.error('Lucber: error de interfaz',{area,digest});},[error,area,digest]);
 const home=area==='admin'?'/admin/':area==='clientes'?'/clientes/':'/';
 return <main className="ld-recovery"><section className="ld-recovery-card" role="alert">
  <span className="ld-recovery-icon"><AlertCircle size={30}/></span><h1>No pudimos cargar esta sección</h1>
  <p>Ocurrió un inconveniente temporal. Podés reintentar sin perder el acceso a tu cuenta.</p>
  {digest&&<small>Referencia: {digest}</small>}
  <div className="ld-recovery-actions"><button onClick={()=>{const attempt=retry||reset;if(attempt)attempt();else window.location.reload();}}><RefreshCw size={18}/> Reintentar</button><a href={home}><ArrowLeft size={17}/> Volver al inicio</a></div>
 </section></main>
}
