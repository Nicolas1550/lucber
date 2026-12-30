'use client';
import { useState } from 'react';
import { ArrowUpRight, Check, Instagram, Facebook, Clapperboard, CalendarDays, Megaphone, Monitor, ChartNoAxesCombined, ChevronDown } from 'lucide-react';
import {CurrencyNote,useCurrency} from './CurrencyProvider';
import {plans} from '@/lib/content';
import {advertising,crmAddon,baseWebPrice,marketingFeatures,marketingTiers,minimumPackMonths,offersFor,metaAdsOffer} from '@/lib/offers';
import CrmToggle from './CrmToggle';
import './marketing.css';

export default function MarketingServices({choose,withCrm,onCrmChange}:{choose:(id:string)=>void;withCrm:boolean;onCrmChange:(value:boolean)=>void}){
  const {price,amount,currency}=useCurrency();
  const [mode,setMode]=useState<'marketing'|'pack'>('marketing');
  const [withAds,setWithAds]=useState(false);
  const offers=offersFor(mode,withAds,withCrm);
  return <section id="marketing" className="marketing-section">
    <div className="shell">
      <div className="marketing-intro">
        <div>
          <div className="section-label"><span/> MARKETING DIGITAL</div>
          <h2>Que tu marca<br/><em>no pase desapercibida<span className="period">.</span></em></h2>
          <p>Nos ocupamos de crear, diseñar y publicar tu contenido. Vos te enfocás en tu negocio. Sumá una web o campañas publicitarias cuando quieras dar el siguiente paso.</p><div className="marketing-v2-links"><a className="text-action" href="/servicios/marketing/">Ver el servicio <ArrowUpRight size={15}/></a><a className="text-action" href="/demos/marketing/">Explorar demo <ArrowUpRight size={15}/></a></div>
        </div>
        <div className="marketing-visual" aria-label="Creamos contenido, lo publicamos y analizamos su rendimiento">
          <div className="marketing-visual-top"><span><CalendarDays size={18}/> Tu estrategia mensual</span><span className="marketing-visual-dot"/></div>
          <div className="marketing-flow">
            <div><span className="marketing-step-icon"><Clapperboard size={23}/></span><b>Crear</b><small>Diseño y contenido</small></div>
            <i aria-hidden="true"/>
            <div><span className="marketing-step-icon"><Megaphone size={23}/></span><b>Publicar</b><small>Redes activas</small></div>
            <i aria-hidden="true"/>
            <div><span className="marketing-step-icon"><ChartNoAxesCombined size={23}/></span><b>Medir</b><small>Informe y evolución</small></div>
          </div>
          <div className="marketing-networks"><span><Instagram size={17}/> Instagram</span><span><Facebook size={17}/> Facebook</span><span><Clapperboard size={17}/> TikTok</span></div>
        </div>
      </div>
      <div className="marketing-controls">
        <div className="marketing-switch" role="group" aria-label="Tipo de plan">
          <button type="button" data-track="marketing" aria-pressed={mode==='marketing'} onClick={()=>setMode('marketing')}><Megaphone size={18}/> Solo marketing</button>
          <button type="button" data-track="marketing_pack" aria-pressed={mode==='pack'} onClick={()=>setMode('pack')}><Monitor size={19}/> Web + marketing</button>
        </div>
        <div className="marketing-addons">{mode==='pack'&&<CrmToggle checked={withCrm} onChange={onCrmChange} dark/>}<label className="marketing-ads-toggle">
          <input type="checkbox" checked={withAds} onChange={e=>setWithAds(e.target.checked)}/>
          <span><strong>Sumar Meta Ads</strong><small>+{price(advertising.bundledPrice)}/mes</small></span>
        </label></div>
      </div>
      <p className="marketing-mode-info" aria-live="polite">{mode==='pack'?<>Contratá al menos {minimumPackMonths} meses de marketing y accedé a un precio especial en el desarrollo de tu web. La web{withCrm?' y el CRM se pagan':' se paga'} una sola vez.</>:<>Planes mensuales para mantener tus redes activas, tengas o no página web.</>}</p>
      <CurrencyNote/>
      <div className="marketing-cards">
        {offers.map((offer,index)=>{
          const tier=marketingTiers[index],web=plans[index];
          return <article key={offer.id} className={'marketing-card '+(index===1?'marketing-card-featured':'')}>
            <div className="marketing-card-head"><div>{mode==='pack'&&<span className="marketing-tier-label">{web.name}</span>}<h3>{mode==='pack'?['Presencia','Crecimiento','Negocio'][index]:tier.name}</h3></div>{index===1&&<span className="marketing-recommend">Recomendado</span>}</div>
            <p className="marketing-description">{tier.description}</p>
            <div className="marketing-price"><strong>{amount(offer.monthly)}</strong><span>{currency}/mes</span></div>
            <p className="marketing-price-note">{mode==='pack'?'Desde el segundo mes, manteniendo el plan · '+currency:'Abono mensual · '+currency}</p>
            {mode==='pack'&&<div className="marketing-pack-summary"><div><span>Web (pago único)</span><span><del>{price(web.price)}</del> <b>{price(baseWebPrice(offer))}</b></span></div>{offer.crm&&<div><span>CRM (pago único)</span><b>+{price(crmAddon.price)}</b></div>}<div className="marketing-first"><span>Primer mes</span><b>{price(offer.price)}</b></div><div className="marketing-minimum"><span>Total de los {minimumPackMonths} meses</span><b>{price(offer.price+offer.monthly*(minimumPackMonths-1))}</b></div></div>}
            <div className="marketing-count"><strong>{tier.pieces}</strong><span>contenidos originales / mes<small>Hasta {tier.pieces*3} publicaciones en 3 redes</small></span></div>
            <ul className="marketing-card-features">
              {mode==='pack'&&<li><Check size={16}/>{web.name} incluido</li>}
              {offer.crm&&<li className="marketing-card-ads"><Check size={16}/>CRM integrado incluido</li>}
              <li><Check size={16}/>Contenido, edición y programación</li>
              <li><Check size={16}/>Textos, hashtags y calendario</li>
              {index>0&&<li><Check size={16}/>Informe mensual de redes</li>}
              {withAds&&<li className="marketing-card-ads"><Check size={16}/>Gestión de una campaña Meta Ads</li>}
            </ul>
            <button type="button" className={'button '+(index===1?'button-accent':'button-outline')} data-track={mode==='pack'?'marketing_pack':'marketing'} onClick={()=>choose(offer.id)}>Cotizar {mode==='pack'?'este pack':'este plan'} <ArrowUpRight size={18}/></button>
          </article>
        })}
      </div>
      <div className="marketing-terms">
        <p>Una pieza puede adaptarse y publicarse en las tres redes. Los contenidos son totales, no por red. Edición con material del cliente o recursos autorizados, una revisión por pieza. Filmación y atención de mensajes no incluidas.</p>
        {withAds&&<p><strong>El presupuesto de anuncios se paga aparte.</strong> La gestión no garantiza ventas.</p>}
        {mode==='pack'&&<p>Dominio, hosting pago, mantenimiento e integraciones especiales se cotizan aparte. Confirmamos condiciones antes de contratar.</p>}
        {mode==='pack'&&withCrm&&<p><strong>CRM:</strong> {crmAddon.conditions}</p>}
      </div>
      <details className="marketing-details"><summary>¿Qué incluye el marketing mensual? <ChevronDown size={19}/></summary><ul>{marketingFeatures.map(f=><li key={f}><Check size={16}/>{f}</li>)}<li><Check size={16}/>Informe mensual con Profesional y Premium</li></ul></details>
      <article id="publicidad" className="marketing-ad-panel">
        <div className="marketing-ad-copy"><span className="marketing-ad-icon"><Megaphone size={25} strokeWidth={1.5}/></span><div className="section-label"><span/> META ADS · FACEBOOK E INSTAGRAM</div>
          <h3>Hacé que más personas<br/>conozcan tu negocio.</h3><p>Gestionamos tus campañas con un objetivo claro: llegar al público adecuado y medir el rendimiento de los anuncios.</p>
          <ul>{advertising.features.map(f=><li key={f}><Check size={16}/>{f}</li>)}</ul>
        </div>
        <div className="marketing-ad-price">
          <span>Solo gestión publicitaria</span><strong>{amount(advertising.price)}<small>{currency}/mes</small></strong>
          <div><span>Con cualquier plan de marketing</span><b>+{price(advertising.bundledPrice)} <small>/mes</small></b></div>
          <p>La inversión publicitaria se paga directamente a Meta, por separado. No se garantizan resultados.</p>
          <button type="button" className="button button-accent" data-track="meta_ads" onClick={()=>choose(metaAdsOffer.id)}>Cotizar publicidad <ArrowUpRight size={18}/></button><a className="text-action" href="/servicios/meta-ads/">Detalles de Meta Ads <ArrowUpRight size={15}/></a>
        </div>
      </article>
    </div>
  </section>
}
