'use client';
import {cleanAttribution,noAttribution,type Attribution,type Source} from './commercial-shared';
const KEY='lucber_first_touch_v1';
function optedOut(){try{if(localStorage.getItem('lucber_metrics_optout')==='1')return true;}catch{}return navigator.doNotTrack==='1'||Boolean((navigator as Navigator&{globalPrivacyControl?:boolean}).globalPrivacyControl);}
function knownSource(value:string):Source|null{
 const s=value.toLowerCase();
 if(['ig','instagram','instagram.com'].includes(s))return 'instagram';
 if(['fb','facebook','facebook.com','meta'].includes(s))return 'facebook';
 if(['google','tiktok','youtube','linkedin','whatsapp','email'].includes(s))return s as Source;
 return null;
}
function initialSource():Attribution{
 const u=new URL(location.href),source=knownSource(u.searchParams.get('utm_source')||'');
 let ref:Source='direct';
 try{
  if(document.referrer){
   const r=new URL(document.referrer);
   if(r.origin!==location.origin){
    const host=r.hostname.toLowerCase().replace(/^(www|m|l|lm)\./,'');
    ref=(host==='instagram.com'||host.endsWith('.instagram.com'))?'instagram':(host==='facebook.com'||host.endsWith('.facebook.com')||host==='fb.com')?'facebook':/(^|\.)google\.[a-z.]+$/.test(host)?'google':(host==='tiktok.com'||host.endsWith('.tiktok.com'))?'tiktok':(host==='youtube.com'||host.endsWith('.youtube.com')||host==='youtu.be')?'youtube':host.endsWith('linkedin.com')?'linkedin':host==='wa.me'||host.endsWith('whatsapp.com')?'whatsapp':'referral';
   }
  }
 }catch{}
 return cleanAttribution({source:source||ref,campaign:u.searchParams.get('utm_campaign'),content:u.searchParams.get('utm_content')});
}
let fallback:Attribution|null=null;
export function clientAttribution():Attribution{
 if(typeof window==='undefined'||optedOut()){fallback=null;try{sessionStorage.removeItem(KEY);}catch{}return noAttribution;}
 try{const old=sessionStorage.getItem(KEY);if(old)return cleanAttribution(JSON.parse(old));const fresh=initialSource();sessionStorage.setItem(KEY,JSON.stringify(fresh));return fresh;}catch{return fallback??(fallback=initialSource());}
}
