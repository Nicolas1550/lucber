'use client';
import {useEffect,useRef} from 'react';
import {usePathname} from 'next/navigation';
import {clientAttribution} from '@/lib/attribution-client';
import {classify,publicPage} from '@/lib/metrics-shared';
export default function WebMetrics(){
 const path=usePathname(), last=useRef('');
 useEffect(()=>{
  const page=publicPage(path);if(!page)return;
  const emit=(event:string,target='')=>{
   try{if(localStorage.getItem('lucber_metrics_optout')==='1')return;}catch{}
   if(navigator.doNotTrack==='1'||(navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl)return;
   const data=JSON.stringify({event,page,target,attribution:event==="page_view"?clientAttribution():undefined});
   if(!navigator.sendBeacon?.('/api/metrics/',new Blob([data],{type:'application/json'})))void fetch('/api/metrics/',{method:'POST',headers:{'Content-Type':'application/json'},body:data,keepalive:true}).catch(()=>{});
  };
  if(last.current!==page){last.current=page;emit('page_view');}
  const click=(e:MouseEvent)=>{
   const el=e.target instanceof Element?e.target.closest<HTMLElement>('a[href],button'):null;
   if(!el||el.hasAttribute('disabled')||el.dataset.track==='ignore')return;
   emit('click',classify(el));
  };
  const whatsapp=()=>emit('click','whatsapp');
  document.addEventListener('click',click,true);
  window.addEventListener('lucber:analytics',whatsapp);
  return()=>{document.removeEventListener('click',click,true);window.removeEventListener('lucber:analytics',whatsapp);};
 },[path]);
 return null;
}
