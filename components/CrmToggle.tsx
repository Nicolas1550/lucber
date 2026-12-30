'use client';

import {crmAddon} from '@/lib/offers';
import {useCurrency} from './CurrencyProvider';

export default function CrmToggle({checked,onChange,disabled=false,dark=false}:{checked:boolean;onChange:(checked:boolean)=>void;disabled?:boolean;dark?:boolean}){
 const {price}=useCurrency();
 return <label className={'crm-toggle'+(dark?' crm-toggle-dark':'')}>
  <input type="checkbox" aria-label="Sumar CRM integrado" checked={checked} disabled={disabled} onChange={e=>onChange(e.target.checked)}/>
  <span><strong>Sumar CRM integrado</strong><small>+{price(crmAddon.price)} · pago único</small></span>
 </label>
}
