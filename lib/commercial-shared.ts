import {findOffer} from './offers';
export const sources={instagram:'Instagram',facebook:'Facebook',google:'Google',tiktok:'TikTok',youtube:'YouTube',linkedin:'LinkedIn',whatsapp:'WhatsApp',email:'Correo',direct:'Directo / sin referencia',referral:'Otro sitio',unknown:'Sin atribución'} as const;
export type Source=keyof typeof sources;
export type Attribution={source:Source,campaign:string,content:string};
export const noAttribution:Attribution={source:'unknown',campaign:'',content:''};
export function campaignCode(value:unknown){
 // Solo códigos de campaña deliberadamente generados para el negocio.
 return typeof value==='string'&&/^ld-[a-z0-9][a-z0-9_-]{0,44}$/.test(value)?value:'';
}
export function cleanAttribution(value:unknown):Attribution{
 if(!value||typeof value!=='object')return noAttribution;
 const v=value as Record<string,unknown>;
 const source=typeof v.source==='string'&&Object.hasOwn(sources,v.source)?v.source as Source:'unknown';
 return {source,campaign:campaignCode(v.campaign),content:campaignCode(v.content)};
}
export const optionLabels={
 content:'Necesito ayuda con textos e imágenes',domain:'Necesito dominio y alojamiento',booking:'Turnos o reservas',payments:'Integración de pagos',automation:'Chatbot o automatización',tracking:'Métricas y seguimiento',maintenance:'Mantenimiento posterior'
} as const;
export type QuoteOption=keyof typeof optionLabels;
export function prepareQuote(service:unknown,options:unknown){
 const plan=findOffer(service);if(!plan)return null;
 const selected=plan.webPrice&&Array.isArray(options)?Array.from(new Set(options.filter((v):v is QuoteOption=>typeof v==='string'&&Object.hasOwn(optionLabels,v)))).slice(0,7):[];
 return {plan,options:selected,base:plan.price};
}
export function argentinaToday(){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Argentina/Buenos_Aires',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());return ['year','month','day'].map(t=>parts.find(p=>p.type===t)?.value).join('-');}
export function addDays(day:string,days:number){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);}
export function validDate(value:unknown):value is string{if(typeof value!=='string'||!/^20\d{2}-\d{2}-\d{2}$/.test(value))return false;const date=new Date(value+'T12:00:00Z');return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value;}
export function serviceName(service:string|null){return findOffer(service)?.name||'A definir';}
