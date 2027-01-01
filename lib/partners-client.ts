'use client';
import {clientAttribution} from './attribution-client';
import {cleanAttribution} from './commercial-shared';
import {validPartnerSlug,trackingOptOutCookie} from './partners-shared';
let attempt:Promise<void>|null=null,previous='';
export function partnerOptedOut(){
 try{if(localStorage.getItem('lucber_metrics_optout')==='1')return true;}catch{}
 return navigator.doNotTrack==='1'||Boolean((navigator as Navigator&{globalPrivacyControl?:boolean}).globalPrivacyControl);
}
export async function preparePartnerTracking(){
 if(typeof window==='undefined'||/^\/(admin|clientes|partners)(\/|$)/.test(location.pathname))return;
 const locked=partnerOptedOut();
 if(locked){document.cookie=trackingOptOutCookie+'=1; Path=/; Max-Age=31536000; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'');return;}
 document.cookie=trackingOptOutCookie+'=; Path=/; Max-Age=0; SameSite=Lax';
 const url=new URL(location.href);
 let slug=url.searchParams.get('partner');
 // Preserve a referral while the first request is pending, including a fast internal navigation.
 try{if(validPartnerSlug(slug))sessionStorage.setItem('lucber_pending_partner',slug);else slug=sessionStorage.getItem('lucber_pending_partner');}catch{}
 const fresh=cleanAttribution({source:url.searchParams.get('utm_source'),campaign:url.searchParams.get('utm_campaign'),content:url.searchParams.get('utm_content')});
 const attribution=fresh.campaign?fresh:clientAttribution();
 if(!validPartnerSlug(slug)&&!attribution.campaign)return;
 const key=slug||attribution.campaign;
 if(attempt&&previous===key)return attempt;
 previous=key;
 attempt=fetch('/api/partners/track/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({slug,attribution}),signal:AbortSignal.timeout(3500),cache:'no-store'}).then(r=>{if(!r.ok){previous='';attempt=null;}else{try{sessionStorage.removeItem('lucber_pending_partner');}catch{}}}).catch(()=>{previous='';attempt=null;});
 return attempt;
}
export async function clearPartnerTracking(){
 document.cookie=trackingOptOutCookie+'=1; Path=/; Max-Age=31536000; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'');
 previous='';attempt=null;
 try{sessionStorage.removeItem('lucber_pending_partner');}catch{}
 await fetch('/api/partners/track/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({clear:true})}).catch(()=>{});
}
