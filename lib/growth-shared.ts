import type {MetricKey,SocialAccount,SocialPost,SocialMetrics} from './social-shared';
export const growthPeriods=[7,30,90] as const;
export const paidSources=['instagram','facebook','tiktok','google','linkedin'] as const;
export type PaidSource=typeof paidSources[number];
export const growthNumber=(v:number|null|undefined)=>v==null?'—':new Intl.NumberFormat('es-AR',{maximumFractionDigits:1}).format(v);
export const cleanPaidCampaign=(v:unknown)=>typeof v==='string'&&/^ld-ads-[a-z0-9][a-z0-9_-]{0,40}$/.test(v)?v:'';
export const slugCode=(name:string,max=45)=>name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,max).replace(/-+$/,'');
export type GrowthCurrency='ARS'|'USD';
export type GrowthRow={source:string,campaign:string,content:string,views:number,leads:number,proposals:number,won:number,linked:number,paidCount:number,ars:number,usd:number};
export type GrowthExpense={id:string,description:string,spent_on:string,currency:GrowthCurrency,amount_cents:number,source:string|null,campaign:string|null};
export type GrowthCost={source:string,campaign:string,currency:GrowthCurrency,spend:number,receipts:number,leads:number,won:number};
export type GrowthSnapshot={day:string,platform:SocialAccount['platform'],metrics:SocialMetrics,captured_at:string,provider_as_of:string|null};
export type GrowthReport={week_start:string,period_days:number,report:string,generated_at:string};
export type GrowthPost=SocialPost & {trackingCode:string,webViews:number,leads:number,won:number};
export type GrowthData={
 days:number,start:string,end:string,loadedAt:string,accounts:SocialAccount[],posts:GrowthPost[],sources:GrowthRow[],campaigns:GrowthRow[],campaignLimit:number,
 webViews:number,expenseTotals:{currency:GrowthCurrency,spend:number}[],adCosts:GrowthCost[],expenses:GrowthExpense[],expensesCount:number,
 history:GrowthSnapshot[],report:GrowthReport|null,socialError:boolean,snapshotError:boolean,aiConfigured:boolean,cronConfigured:boolean
};
export const metricNames:Partial<Record<MetricKey,string>>={followers:'Seguidores',views:'Visualizaciones',impressions:'Impresiones',reach:'Alcance',likes:'Me gusta',comments:'Comentarios',shares:'Compartidos',saves:'Guardados'};
