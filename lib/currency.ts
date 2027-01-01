export type Currency = 'ARS' | 'USD';
export type ExchangeRate = { rate: number; updatedAt: string };
// Referencia USDT/ARS; no representa una garantía de liquidación en dólares.
export function internationalUSDCents(ars:number,quote:ExchangeRate){
 return Math.round(ars / quote.rate * 100);
}
export const rateSource = 'Binance P2P · USDT/ARS vía CriptoYa';
export function amountFor(n:number,currency:Currency,quote:ExchangeRate|null=null){
 const usd=currency==='USD'&&quote!==null;
 return (usd?'US$ ':'$ ')+new Intl.NumberFormat('es-AR',{minimumFractionDigits:usd?2:0,maximumFractionDigits:usd?2:0}).format(usd?internationalUSDCents(n,quote)/100:n);
}
export function priceFor(n:number,currency:Currency,quote:ExchangeRate|null=null){
 return amountFor(n,currency,quote)+' '+(currency==='USD'&&quote?'USD':'ARS');
}
export function rateDescription(quote:ExchangeRate){
 return 'Precio orientativo sin recargo · 1 USDT = '+'$ '+new Intl.NumberFormat('es-AR',{maximumFractionDigits:2}).format(quote.rate)+' ARS'+' · '+rateSource+' · '+new Intl.DateTimeFormat('es-AR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Argentina/Buenos_Aires'}).format(new Date(quote.updatedAt))+' (ARG)';
}
