// Demo-only estimates, deterministic sample inventory and travel planning.
import {nextDay,bookingQuote,stays,experiences,type StayId,type ExperienceId} from './showcase-booking';
export const architectureTypes=['Residencia nueva','Reforma integral','Interiorismo','Espacio comercial'] as const;
export type ArchitectureType=typeof architectureTypes[number];
export const styles=[
 {id:'patagonia',name:'Patagónico contemporáneo',description:'Volúmenes sobrios, tonos cálidos y aperturas al paisaje.',image:'/assets/showcase/arista.webp',alt:'Residencia contemporánea en la Patagonia',factor:1},
 {id:'minimal',name:'Minimalismo cálido',description:'Texturas de madera, iluminación indirecta y líneas limpias.',image:'/assets/showcase/arista-interior.webp',alt:'Interior minimalista de madera y piedra',factor:1.05},
 {id:'natural',name:'Mediterráneo natural',description:'Piedra, vegetación y espacios fluidos entre interior y exterior.',image:'/assets/showcase/arista-patio.webp',alt:'Patio natural con piedra y olivos',factor:1.12},
] as const;
export type StyleId=typeof styles[number]['id'];
export const materials=[
 {id:'madera',name:'Madera clara',color:'#ba9870',description:'Veta cálida y textura natural.',factor:1},
 {id:'concreto',name:'Hormigón visto',color:'#a8a59b',description:'Superficie sobria y carácter estructural.',factor:1.03},
 {id:'piedra',name:'Piedra natural',color:'#c9b89d',description:'Relieve orgánico y durabilidad.',factor:1.12},
] as const;
export type MaterialId=typeof materials[number]['id'];
export function architectureEstimate(type:ArchitectureType,area:number,style:StyleId,material:MaterialId){
 const rates:Record<ArchitectureType,number>={'Residencia nueva':48,'Reforma integral':38,'Interiorismo':29,'Espacio comercial':52};
 const s=styles.find(x=>x.id===style),m=materials.find(x=>x.id===material);
 if(!Number.isInteger(area)||area<40||area>1000||!rates[type]||!s||!m)return null;
 const estimate=area*rates[type]*s.factor*m.factor;
 return {min:Math.ceil(estimate*.9/50)*50,max:Math.ceil(estimate*1.1/50)*50};
}
export const architectureAreaLabel=(n:number)=>n<=100?'Hasta 100 m²':n<=250?'100–250 m²':n<=500?'250–500 m²':'Más de 500 m²';
export function demoInventory(today:string,id:StayId){
 const offsets:Record<StayId,number[]>={suite:[12,13],loft:[14,15],cabin:[16,17]};
 return (offsets[id]||[]).map(n=>nextDay(today,n)).filter(Boolean);
}
export function roomAvailability(today:string,start:string,end:string,guests:number,id:StayId){
 const room=stays.find(x=>x.id===id);
 if(!room)return {available:false,reason:'Alojamiento desconocido'};
 const calendar=bookingQuote(start,end,1,id,[],today);
 if(!calendar.valid)return {available:false,reason:'Fechas inválidas'};
 if(guests>room.capacity||guests<1||!Number.isInteger(guests))return {available:false,reason:'Capacidad insuficiente'};
 const blocked=demoInventory(today,id).find(d=>d>=start&&d<end);
 return blocked?{available:false,reason:'Sin disponibilidad demo en esas fechas'}:{available:true,reason:'Disponible en la simulación'};
}
export function normalizeItinerary(ids:readonly ExperienceId[],dates:Partial<Record<ExperienceId,number>>,nights:number){
 return experiences.filter(e=>ids.includes(e.id)).map((e,i)=>({id:e.id,name:e.name,day:Math.max(1,Math.min(Math.max(1,nights),Math.trunc(dates[e.id]??i+1)))})).sort((a,b)=>a.day-b.day);
}
