// Standalone demo calculations. No availability service, personal information or payments.
export const stays=[
 {id:'suite',name:'Suite Lago',rate:195,capacity:2,size:42,image:'/assets/showcase/austral-suite.webp',alt:'Habitación de madera con cama y vista panorámica al lago',description:'Un refugio íntimo, con ventanas panorámicas y un espacio para desacelerar.'},
 {id:'cabin',name:'Refugio Bosque',rate:320,capacity:4,size:78,image:'/assets/showcase/austral.webp',alt:'Refugio de madera y vidrio junto al lago',description:'Una cabaña independiente con sala de estar, privacidad y naturaleza a cada paso.'},
 {id:'loft',name:'Loft Mirador',rate:255,capacity:3,size:55,image:'/assets/showcase/austral-loft.webp',alt:'Loft de montaña con terraza sobre el lago',description:'Una pausa en altura con terraza privada y una vista privilegiada del horizonte.'}
] as const;
export const experiences=[
 {id:'canoa',name:'Travesía en canoa',price:45,description:'Recorrido tranquilo por la orilla del lago.'},
 {id:'sendero',name:'Caminata interpretativa',price:35,description:'Un recorrido guiado entre bosque y montaña.'},
 {id:'desayuno',name:'Desayuno del sur',price:25,description:'Sabores regionales frente a la montaña.'},
 {id:'mirador',name:'Paseo al mirador',price:30,description:'Una salida panorámica para disfrutar del paisaje.'}
] as const;
export type StayId=typeof stays[number]['id'];
export type ExperienceId=typeof experiences[number]['id'];
const dayMs=86_400_000;
export function isoDay(date:Date){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')}
function dayValue(value:string){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return NaN;
 const ts=Date.parse(value+'T00:00:00Z');
 return Number.isFinite(ts)&&new Date(ts).toISOString().slice(0,10)===value?ts:NaN;
}
export function nextDay(value:string,amount=1){
 const ts=dayValue(value);
 return Number.isFinite(ts)?new Date(ts+amount*dayMs).toISOString().slice(0,10):'';
}
export function bookingQuote(start:string,end:string,guests:number,stayId:StayId,extras:readonly ExperienceId[],minDay=''){
 const stay=stays.find(s=>s.id===stayId);
 const nights=(dayValue(end)-dayValue(start))/dayMs;
 if(!start||!end||!Number.isInteger(nights)||nights<1||nights>30||(minDay&&start<minDay))return {valid:false as const,error:'Elegí fechas válidas: entre 1 y 30 noches desde hoy.'};
 if(!stay||!Number.isInteger(guests)||guests<1||guests>stay.capacity)return {valid:false as const,error:'Elegí un alojamiento con capacidad para todos los huéspedes.'};
 const lodging=stay.rate*nights,activities=experiences.filter(e=>extras.includes(e.id)).reduce((sum,e)=>sum+e.price*guests,0);
 return {valid:true as const,nights,lodging,activities,total:lodging+activities};
}
