'use client';
import {createContext,useCallback,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {amountFor,priceFor,rateDescription,type Currency,type ExchangeRate} from '@/lib/currency';
type CurrencyContextValue={currency:Currency;amount:(n:number)=>string;price:(n:number)=>string;note:string;loading:boolean;error:string;select:(currency:Currency)=>void};
const Context=createContext<CurrencyContextValue|null>(null);
const key='lucber-currency';
export function CurrencyProvider({children}:{children:ReactNode}){
 const [currency,setCurrency]=useState<Currency>('ARS'),[quote,setQuote]=useState<ExchangeRate|null>(null),[loading,setLoading]=useState(false),[error,setError]=useState('');
 const request=useRef(0);
 const wanted=useRef<Currency>('ARS');
 const select=useCallback(async(next:Currency)=>{
  wanted.current=next;const id=++request.current;setError('');
  if(next==='ARS'){setCurrency('ARS');setLoading(false);try{localStorage.setItem(key,'ARS')}catch{}return;}
  setLoading(true);
  try{
   const response=await fetch('/api/currency/',{cache:'no-store',signal:AbortSignal.timeout(8000)});
   const data=await response.json();
   if(!response.ok||typeof data.rate!=='number'||!Number.isFinite(data.rate)||data.rate<=0||!Number.isFinite(Date.parse(data.updatedAt)))throw Error('rate');
   if(id!==request.current)return;
   setQuote(data);setCurrency('USD');try{localStorage.setItem(key,'USD')}catch{}
  }catch{
   if(id!==request.current)return;
   wanted.current='ARS';setCurrency('ARS');setQuote(null);setError('Cotización USD no disponible. Mostramos precios en ARS.');try{localStorage.setItem(key,'ARS')}catch{}
  }finally{if(id===request.current)setLoading(false)}
 },[]);
 useEffect(()=>{try{if(localStorage.getItem(key)==='USD')void select('USD')}catch{};const handle=setInterval(()=>{if(wanted.current==='USD')void select('USD')},60000);return()=>{clearInterval(handle);request.current++}},[select]);
 const active=currency==='USD'&&quote?'USD':'ARS';
 const note=active==='USD'&&quote?rateDescription(quote):'Precios en pesos argentinos (ARS).';
 return <Context.Provider value={{currency:active,amount:n=>amountFor(n,active,quote),price:n=>priceFor(n,active,quote),note,loading,error,select}}>{children}</Context.Provider>
}
export function useCurrency(){const value=useContext(Context);if(!value)throw Error('CurrencyProvider missing');return value}
export function CurrencySwitch(){
 const {currency,select,loading,error,note}=useCurrency();
 return <div className="currency-control"><div className="currency-switch" role="group" aria-label="Moneda de los precios" title={note}><button type="button" onClick={()=>select('ARS')} aria-pressed={currency==='ARS'}>ARS</button><button type="button" onClick={()=>select('USD')} aria-pressed={currency==='USD'} disabled={loading} aria-busy={loading}>USD</button></div>{error&&<span className="currency-error" role="status">{error}</span>}</div>
}
export function CurrencyNote(){const {note}=useCurrency();return <p className="currency-note" aria-live="polite">{note}</p>}
