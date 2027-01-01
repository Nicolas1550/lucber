export const phases={planning:'Planificación',design:'Diseño',development:'Desarrollo',review:'Revisión',live:'Publicado'} as const;
export const kinds={content:'Contenido',design:'Diseño',milestone:'Hito',report:'Informe',document:'Documento'} as const;
export const states={pending:'Pendiente de aprobación',approved:'Aprobado',changes:'Cambios solicitados',published:'Publicado / entregado',info:'Informativo'} as const;
export type Phase=keyof typeof phases;
export type Kind=keyof typeof kinds;
export type State=keyof typeof states;
export type Project={id:string;client_email?:string;business_name:string;title:string;service:string;phase:Phase;progress:number;summary:string;next_step:string;active?:boolean;updated_at:string};
export type Item={id:string;project_id:string;kind:Kind;title:string;details:string;channel:string;due_on:string|null;state:State;client_note:string;reviewed_at:string|null;visible?:boolean;updated_at:string};
export const cleanText=(v:unknown,max:number,min=0)=>typeof v==='string'&&v.trim().length>=min&&v.trim().length<=max?v.trim():null;
export function normalizedEmail(v:unknown){return typeof v==='string'&&v.trim().length<=160&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())?v.trim().toLowerCase():null;}
export const isId=(v:unknown):v is string=>typeof v==='string'&&/^\d{1,18}$/.test(v)&&v!=='0';
export function niceDate(v:string|Date|null|undefined){
 if(!v)return 'Sin fecha';
 const day=v instanceof Date?(Number.isFinite(v.getTime())?v.toISOString().slice(0,10):''):typeof v==='string'?v.slice(0,10):'';
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day))return 'Sin fecha';
 const date=new Date(day+'T12:00:00Z');
 if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==day)return 'Sin fecha';
 return new Intl.DateTimeFormat('es-AR',{dateStyle:'medium',timeZone:'UTC'}).format(date);
}

export function reviewLinks(text:string){const links=new Set<string>();for(const match of text.matchAll(/https:\/\/[^\s<>"']+/gi)){try{const url=new URL(match[0].replace(/[.,;)]+$/g,''));if(url.protocol==='https:'&&!url.username&&!url.password)links.add(url.href);}catch{}}return [...links].slice(0,5);}

