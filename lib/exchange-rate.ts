import {defaultInternationalMarkupPct,validInternationalMarkup,type ExchangeRate} from './currency';
// Bid neto: pesos recibidos al vender un USDT. No es el dólar bancario.
export async function getExchangeRate():Promise<ExchangeRate>{
 const res=await fetch('https://criptoya.com/api/binancep2p/usdt/ars/100',{next:{revalidate:60},signal:AbortSignal.timeout(5000)});
 if(!res.ok)throw new Error('exchange_unavailable');
 const data=await res.json();
 const rate=data.totalBid;
 const timestamp=Number(data.time)*1000;
 const age=Date.now()-timestamp;
 if(typeof rate!=='number'||!Number.isFinite(rate)||rate<=0||!Number.isFinite(timestamp)||age>15*60*1000||age < -120000)throw new Error('exchange_invalid');
 const raw=process.env.INTERNATIONAL_PRICE_MARKUP_PCT;
 const configured=raw?.trim()?Number(raw):defaultInternationalMarkupPct;
 if(!validInternationalMarkup(configured))throw new Error('international_price_config_invalid');
 return {rate,updatedAt:new Date(timestamp).toISOString(),internationalMarkupPct:configured};
}
