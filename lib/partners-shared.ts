export const partnerChannels={tiktok:'TikTok',instagram:'Instagram',facebook:'Facebook',youtube:'YouTube',whatsapp:'WhatsApp',linkedin:'LinkedIn',other:'General / otras redes'} as const;
export type PartnerChannel=keyof typeof partnerChannels;
export const referralCookie='lucber_partner_visit';
export const trackingOptOutCookie='lucber_tracking_optout';
export const referralSeconds=30*24*60*60;
export function validPartnerSlug(value:unknown):value is string{return typeof value==='string'&&/^[a-z0-9][a-z0-9-]{2,63}$/.test(value);}
export function partnerSlug(value:string){return value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,45);}
export function partnerChannel(value:unknown):value is PartnerChannel{return typeof value==='string'&&Object.hasOwn(partnerChannels,value);}
export function normalizedContact(value:string){return value.includes('@')?value.trim().toLowerCase():value.replace(/\D/g,'');}
export function commissionCents(cents:number,bps:number){return Math.round(cents*bps/10000);}
export function partnerMoney(cents:string|number,currency:string='ARS'){return new Intl.NumberFormat('es-AR',{style:'currency',currency:currency==='USD'?'USD':'ARS',maximumFractionDigits:2}).format(Number(cents)/100)+' '+currency;}
export type PartnerLink={is_primary:boolean,id:string,slug:string,label:string,channel:PartnerChannel,active:boolean,clicks:number,visitors:number,referrals:number};
export type Partner={id:string,name:string,email:string,active:boolean,commission_bps:number,created_at:string,links:PartnerLink[],referrals:number,sales:number};
export type PartnerReferral={lead_id:string,partner_id:string,partner_name:string,slug:string,channel:PartnerChannel,created_at:string,status:string,method:string,commission_bps:number,service:string,proposal_amount:number|null};
export type Commission={payment_id:string,lead_id:string,partner_id:string,currency:string,amount_cents:string,commission_cents:string,commission_bps:number,state:'pending'|'paid'|'reversed'|'review'|'adjustment',paid_on:string,paid_out_at:string|null,payout_reference?:string|null};
export type PartnerTotal={currency:string,state:string,count:number,amount_cents:string};
export type PartnerSummary={clicks:number,visitors:number,referrals:number,sales:number,totals:PartnerTotal[]};
export type PartnerData={partners:Partner[],directory?:Pick<Partner,'id'|'name'|'active'>[],referrals:PartnerReferral[],commissions:Commission[],summary:PartnerSummary};
export function primaryNetworkLabel(channel:PartnerChannel){return partnerChannels[channel];}
export function campaignBase(value:string){return partnerSlug(value).slice(0,40).replace(/-+$/,'')||'campana';}
export function conversionRate(sales:number,referrals:number){return referrals>0?Math.min(100,sales/referrals*100):0;}


export const partnerReferralPageSize=50;
export const partnerPaymentPageSize=100;
export function partnerPage(value:unknown){const n=Number(value);return Number.isSafeInteger(n)&&n>=1&&n<=10000?n:1;}
