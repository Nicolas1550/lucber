// Única fuente de precios comerciales para la web, el cotizador, el CRM y el asistente.
import {plans,money} from './content';

export const marketingTiers = [
  {id:'inicial',name:'Inicial',pieces:15,price:29900,description:'Empezá a comunicar con constancia.'},
  {id:'profesional',name:'Profesional',pieces:22,price:49900,description:'Más presencia y una estrategia que evoluciona.'},
  {id:'premium',name:'Premium',pieces:30,price:69900,description:'Contenido durante casi todo el mes.'},
] as const;

export const marketingFeatures = [
  'Calendario, ideas y guiones',
  'Diseño de imágenes y carruseles',
  'Edición básica de videos cortos, textos y hashtags',
  'Programación en Instagram, Facebook y TikTok',
] as const;
export const advertising = {
  price:29900, bundledPrice:24900,
  features:['Objetivo y segmentación de público','Una campaña activa en Facebook e Instagram','Creación de hasta 2 anuncios','Seguimiento y optimización semanal','Informe mensual'],
} as const;
// Complemento de implementación, no licencia mensual ni desarrollo ilimitado.
export const crmAddon = {
  price:59900,
  name:'CRM integrado',
  features:[
    'Panel privado de administración',
    'Gestión de consultas, contactos y clientes',
    'Estados comerciales, notas y seguimiento',
    'Presupuestos en PDF',
    'Portal básico de clientes: avances y documentos',
  ],
  conditions:'Implementación de los módulos base, adaptados al negocio. Automatizaciones avanzadas, chat en tiempo real, cobros integrados, infraestructura y mantenimiento se cotizan aparte.',
} as const;
export const packWebPrices=[19900,49900,79900] as const;
export const minimumPackMonths=3;

export type OfferKind='web'|'marketing'|'pack'|'ads';
export type CommercialOffer={
  id:string; name:string; price:number; monthly:number; webPrice:number;
  kind:OfferKind; features:readonly string[]; use:string;
  advertising:boolean; crm:boolean; pieces?:number; tierIndex?:number;
};
function makeWebsite(index:number,withCrm:boolean):CommercialOffer {
  const web=plans[index],price=web.price+(withCrm?crmAddon.price:0);
  return {id:web.id+(withCrm?'-crm':''),name:web.name+(withCrm?' + CRM':''),
    price,monthly:0,webPrice:price,kind:'web',advertising:false,crm:withCrm,
    features:[...web.features,...(withCrm?crmAddon.features:[])],use:web.use};
}
function makeMarketing(index:number, kind:'marketing'|'pack', withAds:boolean, withCrm=false):CommercialOffer {
  const tier=marketingTiers[index],web=plans[index];
  const hasCrm=kind==='pack'&&withCrm;
  const webPrice=kind==='pack'?packWebPrices[index]+(hasCrm?crmAddon.price:0):0;
  const monthly=tier.price+(withAds?advertising.bundledPrice:0);
  const features=[...(kind==='pack'?[web.name+' incluido (pago único)',...web.features,...(hasCrm?crmAddon.features:[])]:[]),
    tier.pieces+' contenidos originales por mes',...marketingFeatures,
    ...(index>0?['Informe mensual de redes']:[]),
    ...(withAds?advertising.features.map(f=>'Meta Ads: '+f):[])];
  return {
    id:(kind==='pack'?'pack-'+web.id:'marketing-'+tier.id)+(withAds?'-ads':'')+(hasCrm?'-crm':''),
    name:(kind==='pack'?web.name+' + Marketing '+tier.name:'Marketing '+tier.name)+(withAds?' + Meta Ads':'')+(hasCrm?' + CRM':''),
    kind,price:webPrice+monthly,monthly,webPrice,pieces:tier.pieces,tierIndex:index,
    advertising:withAds,crm:hasCrm,features,use:kind==='pack'?'Desarrollo web con descuento al contratar '+minimumPackMonths+' meses de marketing.':tier.description
  };
}
export const metaAdsOffer:CommercialOffer={
  id:'meta-ads',name:'Gestión de Meta Ads',price:advertising.price,monthly:advertising.price,webPrice:0,
  kind:'ads',advertising:true,crm:false,features:advertising.features,use:'Campañas pagas en Facebook e Instagram. La inversión publicitaria se paga aparte.'
};
export const commercialOffers:CommercialOffer[]=[
  ...[false,true].flatMap(withCrm=>plans.map((_,index)=>makeWebsite(index,withCrm))),
  ...marketingTiers.flatMap((_,index)=>[makeMarketing(index,'marketing',false),makeMarketing(index,'marketing',true)]),
  ...[false,true].flatMap(withCrm=>marketingTiers.flatMap((_,index)=>[makeMarketing(index,'pack',false,withCrm),makeMarketing(index,'pack',true,withCrm)])),
  metaAdsOffer,
];
export function findOffer(id:unknown){return commercialOffers.find(p=>p.id===id)}
export function offersFor(kind:OfferKind,withAds=false,withCrm=false){
  return commercialOffers.filter(o=>o.kind===kind&&
    (kind==='marketing'||kind==='pack'?o.advertising===withAds:true)&&
    (kind==='web'||kind==='pack'?o.crm===withCrm:true));
}
export function offerWithCrm(offer:CommercialOffer,enabled:boolean){
  if(!offer.webPrice)return offer;
  const baseId=offer.id.replace(/-crm$/,'');
  return findOffer(baseId+(enabled?'-crm':''))||offer;
}
export function baseWebPrice(offer:CommercialOffer){return offer.webPrice-(offer.crm?crmAddon.price:0)}
export function offerPriceLabel(offer:CommercialOffer,format:(n:number)=>string=money){
  if(offer.kind==='pack')return format(offer.price)+' primer mes · '+format(offer.monthly)+'/mes luego';
  return format(offer.price)+(offer.monthly?'/mes':' pago único');
}
export function offerConditions(offer:CommercialOffer,format:(n:number)=>string=money){
  const lines:string[]=[];
  if(offer.kind==='pack')lines.push('Web con descuento: '+format(baseWebPrice(offer))+' por única vez.'+(offer.crm?' CRM integrado: '+format(crmAddon.price)+' por única vez.':'')+' Primer mes: '+format(offer.price)+'. Desde el segundo mes: '+format(offer.monthly)+'/mes (si mantiene los servicios). Compromiso mínimo de '+minimumPackMonths+' meses de marketing.');
  else if(offer.monthly)lines.push('Abono mensual: '+format(offer.monthly)+'.');
  else lines.push('Desarrollo: pago único de '+format(offer.price)+'.'+(offer.crm?' Web: '+format(baseWebPrice(offer))+' + CRM integrado: '+format(crmAddon.price)+'.':''));
  if(offer.crm)lines.push(crmAddon.conditions);
  if(offer.pieces)lines.push('Cada contenido original puede adaptarse y publicarse en las tres redes. Una revisión por pieza; no incluye filmación ni atención de mensajes.');
  if(offer.advertising)lines.push('La inversión publicitaria en Meta se paga aparte. No se garantizan ventas.');
  if(offer.webPrice)lines.push('Dominio, hosting pago, mantenimiento e integraciones especiales se confirman por separado.');
  return lines.join('\n');
}
