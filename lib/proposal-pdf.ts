import {PDFDocument,StandardFonts,rgb,type PDFFont,type PDFPage} from 'pdf-lib';
import {business,money} from './content';
import {proposalLogo} from './proposal-logo';
export type Proposal={id:string,name:string,business_name:string,proposal_title:string,proposal_amount:number,proposal_scope:string,proposal_valid_until:string,proposal_updated_at:string};
const ink=rgb(.09,.15,.25),muted=rgb(.35,.42,.52),blue=rgb(.14,.34,.82),pale=rgb(.93,.95,.99),white=rgb(1,1,1);
function safe(text:string,font:PDFFont){return Array.from(text).map(c=>{if(c==='\n')return c;if(c==='\t')return ' ';try{font.encodeText(c);return c;}catch{return '?';}}).join('');}
function wrapped(text:string,font:PDFFont,size:number,width:number){
 const lines:string[]=[];for(const paragraph of safe(text,font).split('\n')){let line='';for(const word of paragraph.split(/\s+/)){
  if(!word)continue;
  const trial=line?line+' '+word:word;
  if(font.widthOfTextAtSize(trial,size)<=width){line=trial;continue;}
  if(line)lines.push(line);line='';
  let part='';for(const c of word){if(font.widthOfTextAtSize(part+c,size)>width&&part){lines.push(part);part=c;}else part+=c;}line=part;
 }lines.push(line);}
 return lines;
}
const fmtDate=(s:string)=>s.slice(0,10).split('-').reverse().join('/');
export async function makeProposalPdf(p:Proposal){
 const doc=await PDFDocument.create();const regular=await doc.embedFont(StandardFonts.Helvetica),bold=await doc.embedFont(StandardFonts.HelveticaBold);
 const logo=await doc.embedPng(proposalLogo);
 doc.setTitle('Propuesta comercial - Lucber Digital');doc.setAuthor('Lucber Digital');
 const W=595.28,H=841.89,M=48,bodyWidth=W-2*M;
 let page!:PDFPage,y=0;let num=0;
 function header(){
  page=doc.addPage([W,H]);num++;page.drawRectangle({x:0,y:H-112,width:W,height:112,color:ink});
  page.drawImage(logo,{x:M,y:H-77,width:38,height:38});
  page.drawText('Lucber Digital',{x:M+50,y:H-52,size:20,font:bold,color:white});page.drawText('DISEÑO Y DESARROLLO WEB',{x:M+50,y:H-70,size:9,font:regular,color:rgb(.75,.83,.98)});
  page.drawText('PROPUESTA #'+safe(p.id,regular),{x:W-M-112,y:H-51,size:10,font:regular,color:white});y=H-148;
 }
 function footer(){page.drawLine({start:{x:M,y:43},end:{x:W-M,y:43},thickness:.6,color:rgb(.82,.86,.91)});page.drawText('lucberdigital.com  |  '+safe(business.displayPhone,regular),{x:M,y:29,size:9,font:regular,color:muted});page.drawText(String(num),{x:W-M-10,y:29,size:9,font:regular,color:muted});}
 function need(space:number){if(y-space<66){footer();header();}}
 function block(value:string,size:number,font=regular,color=ink){for(const line of wrapped(value,font,size,bodyWidth)){need(size+8);page.drawText(line,{x:M,y:y-size,font,size,color});y-=size+7;}}
 header();
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Argentina/Buenos_Aires',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(p.proposal_updated_at));const issued=['day','month','year'].map(t=>parts.find(x=>x.type===t)?.value).join('/');
 block('Propuesta comercial',29,bold);y-=5;
 block(p.proposal_title,19,bold,blue);y-=14;
 block('Preparada para: '+p.name+(p.business_name?'  /  '+p.business_name:''),12);block('Emisión: '+issued+'    Vigencia: '+fmtDate(p.proposal_valid_until),10,regular,muted);y-=20;
 need(82);page.drawRectangle({x:M,y:y-74,width:bodyWidth,height:74,color:pale});
 page.drawText('INVERSIÓN TOTAL PROPUESTA',{x:M+16,y:y-22,size:10,font:bold,color:muted});
 page.drawText(safe(money(Number(p.proposal_amount))+' ARS',bold),{x:M+16,y:y-53,size:27,font:bold,color:ink});y-=98;
 block('Alcance del proyecto',17,bold);y-=6;block(p.proposal_scope,12);y-=20;
 block('Próximos pasos',17,bold);block('Confirmar el alcance, las condiciones y el plazo de ejecución con Lucber Digital antes de comenzar. Este documento es un presupuesto, no una factura ni un comprobante de pago.',11,regular,muted);footer();
 return doc.save();
}
