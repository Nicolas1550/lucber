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
export const packWebPrices=[19900,49900,79900] as const;
export const minimumPackMonths=3;

export type OfferKind='web'|'marketing'|'pack'|'ads';
export type CommercialOffer={
  id:string; name:string; price:number; monthly:number; webPrice:number;
  kind:OfferKind; features:readonly string[]; use:string;
  advertising:boolean; pieces?:number; tierIndex?:number;
};
const websites:CommercialOffer[]=plans.map(p=>({
  id:p.id,name:p.name,price:p.price,monthly:0,webPrice:p.price,kind:'web',
  features:p.features,use:p.use,advertising:false
}));

function makeMarketing(index:number, kind:'marketing'|'pack', withAds:boolean):CommercialOffer {
  const tier=marketingTiers[index],web=plans[index];
  const webPrice=kind==='pack'?packWebPrices[index]:0;
  const monthly=tier.price+(withAds?advertising.bundledPrice:0);
  const features=[...(kind==='pack'?[web.name+' incluido (pago único)',...web.features]:[]),
    tier.pieces+' contenidos originales por mes',...marketingFeatures,
    ...(index>0?['Informe mensual de redes']:[]),
    ...(withAds?advertising.features.map(f=>'Meta Ads: '+f):[])];
  return {
    id:(kind==='pack'?'pack-'+web.id:'marketing-'+tier.id)+(withAds?'-ads':''),
    name:(kind==='pack'?web.name+' + Marketing '+tier.name:'Marketing '+tier.name)+(withAds?' + Meta Ads':''),
    kind,price:webPrice+monthly,monthly,webPrice,pieces:tier.pieces,tierIndex:index,
    advertising:withAds,features,use:kind==='pack'?'Desarrollo web con descuento al contratar '+minimumPackMonths+' meses de marketing.':tier.description
  };
}
export const metaAdsOffer:CommercialOffer={
  id:'meta-ads',name:'Gestión de Meta Ads',price:advertising.price,monthly:advertising.price,webPrice:0,
  kind:'ads',advertising:true,features:advertising.features,use:'Campañas pagas en Facebook e Instagram. La inversión publicitaria se paga aparte.'
};
export const commercialOffers:CommercialOffer[]=[
  ...websites,
  ...(['marketing','pack'] as const).flatMap(kind=>marketingTiers.flatMap((_,index)=>[makeMarketing(index,kind,false),makeMarketing(index,kind,true)])),
  metaAdsOffer,
];
export function findOffer(id:unknown){return commercialOffers.find(p=>p.id===id)}
export function offersFor(kind:OfferKind,withAds=false){
  return commercialOffers.filter(o=>o.kind===kind&&(kind==='marketing'||kind==='pack'?o.advertising===withAds:true));
}
export function offerPriceLabel(offer:CommercialOffer,format:(n:number)=>string=money){
  if(offer.kind==='pack')return format(offer.price)+' primer mes · '+format(offer.monthly)+'/mes luego';
  return format(offer.price)+(offer.monthly?'/mes':' pago único');
}
export function offerConditions(offer:CommercialOffer,format:(n:number)=>string=money){
  const lines:string[]=[];
  if(offer.kind==='pack')lines.push('Web con descuento: '+format(offer.webPrice)+' por única vez. Primer mes: '+format(offer.price)+'. Desde el segundo mes: '+format(offer.monthly)+'/mes (si mantiene los servicios). Compromiso mínimo de '+minimumPackMonths+' meses de marketing.');
  else if(offer.monthly)lines.push('Abono mensual: '+format(offer.monthly)+'.');
  else lines.push('Desarrollo: pago único de '+format(offer.price)+'.');
  if(offer.pieces)lines.push('Cada contenido original puede adaptarse y publicarse en las tres redes. Una revisión por pieza; no incluye filmación ni atención de mensajes.');
  if(offer.advertising)lines.push('La inversión publicitaria en Meta se paga aparte. No se garantizan ventas.');
  if(offer.webPrice)lines.push('Dominio, hosting pago, mantenimiento e integraciones especiales se confirman por separado.');
  return lines.join('\n');
}
