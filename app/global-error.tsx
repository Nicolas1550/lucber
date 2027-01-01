'use client';
import {useEffect} from 'react';
export default function GlobalError({error,retry,reset}:{error:unknown;retry?:()=>void;reset?:()=>void}){
 useEffect(()=>{console.error('Lucber: error global');},[error]);
 return <html lang="es-AR"><body style={{margin:0,background:'#101725',color:'#f4f6ff',fontFamily:'system-ui,sans-serif',minHeight:'100vh',display:'grid',placeItems:'center'}}><main role="alert" style={{maxWidth:500,padding:28}}><h1>No pudimos cargar Lucber Digital</h1><p>Volvé a intentar. Si el problema continúa, regresá al inicio.</p><button style={{padding:12,borderRadius:8,cursor:'pointer'}} onClick={()=>{const attempt=retry||reset;if(attempt)attempt();else location.reload();}}>Reintentar</button> <a href="/" style={{color:'#b9c5ff'}}>Inicio</a></main></body></html>
}
