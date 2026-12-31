import {type SocialData,type SocialPlatform,platformNames,providerNames,metricsKeys} from '@/lib/social-shared';
import {proposalLogo} from '@/lib/proposal-logo';
export async function downloadSocialReport(data:SocialData,days:number,network:SocialPlatform|'all'){
 const {PDFDocument,StandardFonts,rgb}=await import('pdf-lib');
 const pdf=await PDFDocument.create(),font=await pdf.embedFont(StandardFonts.Helvetica),bold=await pdf.embedFont(StandardFonts.HelveticaBold),logo=await pdf.embedPng(proposalLogo);
 const clean=(v:unknown)=>String(v??'Sin dato').replace(/[^\x20-\x7e\xA0-\xFF]/g,' ').replace(/\s+/g,' ').trim();
 const page=pdf.addPage([595,842]),ink=rgb(.12,.18,.29),muted=rgb(.35,.42,.53),blue=rgb(.15,.32,.78);
 page.drawRectangle({x:0,y:700,width:595,height:142,color:rgb(.08,.14,.29)});
 page.drawImage(logo,{x:37,y:766,width:42,height:42});
 const print=(v:unknown,x:number,y:number,size=11,weight=false,color=ink)=>page.drawText(clean(v),{x,y,size,font:weight?bold:font,color});
 print('LUCBER DIGITAL',90,790,14,true,rgb(1,1,1));print('Informe de redes sociales',37,737,24,true,rgb(1,1,1));
 print('Período de métricas: '+days+' días | '+(network==='all'?'Todas las redes':platformNames[network]),37,675,12,true);print('Consulta: '+new Date(data.loadedAt).toLocaleString('es-AR',{timeZone:'America/Argentina/Buenos_Aires'}),37,656,10,false,muted);
 const accounts=data.accounts.filter(a=>network==='all'||a.platform===network),keys=metricsKeys.filter(k=>k!=='saves'),names={followers:'Seguidores',views:'Visualizaciones',impressions:'Impresiones',reach:'Alcance',likes:'Me gusta',comments:'Comentarios',shares:'Compartidos'};
 let y=623;for(const a of accounts){page.drawRectangle({x:37,y:y-92,width:521,height:110,color:rgb(.95,.97,1)});print(platformNames[a.platform]+' | '+providerNames[a.provider],49,y,14,true,blue);print(a.status==='connected'?'Cuenta conectada':'Estado: '+a.status,49,y-18,9,false,muted);keys.forEach((k,i)=>{const x=49+(i%4)*129,yy=y-39-Math.floor(i/4)*27;print(names[k],x,yy,9,false,muted);print(a.metrics[k]===null?'Sin dato':new Intl.NumberFormat('es-AR').format(a.metrics[k]),x,yy-13,11,true)});y-=122;}
 print('Calendario próximo',37,y-3,13,true);const counts=data.calendar.filter(p=>(network==='all'||p.platform===network)&&p.date>=data.loadedAt&&['scheduled','processing','imported'].includes(p.status));print(counts.length+' registros de programación futuros (incluye copias)',37,y-23,10);
 print('Las métricas ausentes no equivalen a cero. Las copias no confirman publicación.',37,68,9,false,muted);print('lucberdigital.com  |  Uso interno',37,45,9,true,blue);
 const bytes=await pdf.save(),url=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:'application/pdf'})),a=document.createElement('a');a.href=url;a.download='lucber-social-'+days+'-dias.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
