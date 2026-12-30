import {validDate,argentinaToday} from './commercial-shared';
export const crmStatuses={new:'Nueva',contacted:'Contactada',quoted:'Presupuestada',won:'Ganada',lost:'Perdida'} as const;
export type CrmStatus=keyof typeof crmStatuses;
export function isCrmStatus(v:unknown):v is CrmStatus{return typeof v==='string'&&Object.hasOwn(crmStatuses,v)}
export const expenseCategories={software:'Software y suscripciones',publicidad:'Publicidad',hosting:'Hosting y dominios',colaboradores:'Colaboradores',equipamiento:'Equipamiento',otros:'Otros'} as const;
export type ExpenseCategory=keyof typeof expenseCategories;
export function parseExpense(b:Record<string,unknown>){
 const d=typeof b.description==='string'?b.description.trim():'',category=b.category,currency=b.currency,amount=b.amountCents,spent=b.spentOn;
 if(d.length<2||d.length>180||typeof category!=='string'||!Object.hasOwn(expenseCategories,category)||!(currency==='ARS'||currency==='USD')||typeof amount!=='number'||!Number.isSafeInteger(amount)||amount<1||amount>100000000000||!validDate(spent)||spent>argentinaToday())return null;
 return {description:d,category,currency,amount,spent};
}
export function getMonth(value:unknown){const current=argentinaToday().slice(0,7);return typeof value==='string'&&/^20\d{2}-(0[1-9]|1[0-2])$/.test(value)&&value<=current?value:current}
export function crmFilter(params:URLSearchParams){
 const q=(params.get('q')||'').trim().slice(0,100),raw=params.get('status')||'all';
 const status=raw==='unread'||raw==='due'||raw==='expired'||isCrmStatus(raw)?raw:'all';
 return {q,status,pattern:'%'+q.replace(/[\\%_]/g,'\\$&')+'%'};
}
export function centsLabel(value:number|string,currency:string){return new Intl.NumberFormat('es-AR',{style:'currency',currency:currency==='USD'?'USD':'ARS',minimumFractionDigits:2,maximumFractionDigits:2}).format(Number(value)/100)+' '+currency}
