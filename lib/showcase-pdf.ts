// Only invoked by the visitor on demand; all content is local, illustrative and non-commercial.
export async function downloadDemoPdf(filename:string,brand:string,title:string,sections:{label:string;value:string}[]){
 const {PDFDocument,StandardFonts,rgb}=await import('pdf-lib');
 const doc=await PDFDocument.create();
 const regular=await doc.embedFont(StandardFonts.Helvetica),bold=await doc.embedFont(StandardFonts.HelveticaBold);
 const page=doc.addPage([595,842]); const green=rgb(.16,.25,.19),ink=rgb(.18,.19,.17),muted=rgb(.34,.39,.32);
 page.drawRectangle({x:0,y:744,width:595,height:98,color:green});
 page.drawText(brand,{x:42,y:792,size:20,font:bold,color:rgb(1,1,1)});
 page.drawText('DEMO INTERACTIVA - LUCBER DIGITAL',{x:42,y:768,size:10,font:regular,color:rgb(.88,.92,.84)});
 page.drawText(title,{x:42,y:707,size:24,font:bold,color:ink});
 let y=670,current=page;
 const ensure=(required:number)=>{if(y-required<72){current=doc.addPage([595,842]);y=795;}};
 const clean=(str:string)=>str.replace(/[\r\n]+/g,' ').replace(/×/g,'x').replace(/→/g,'-').replace(/[^\x20-\x7e\u00a0-\u00ff\u2013\u2014\u2018\u2019\u2022]/g,'');
 function wrap(value:string,width:number){const lines:string[]=[];let line='';for(const word of clean(value).split(/\s+/)){const candidate=line?line+' '+word:word;if(regular.widthOfTextAtSize(candidate,12)>width&&line){lines.push(line);line=word}else line=candidate;}if(line)lines.push(line);return lines;}
 for(const section of sections){const lines=wrap(section.value,510);ensure(28+16*lines.length);current.drawText(clean(section.label),{x:42,y,size:10,font:bold,color:muted});y-=17;for(const line of lines){current.drawText(line,{x:42,y,size:12,font:regular,color:ink});y-=16;}current.drawLine({start:{x:42,y:y-3},end:{x:553,y:y-3},thickness:.5,color:rgb(.84,.86,.82)});y-=20;}
 for(const p of doc.getPages()){p.drawLine({start:{x:42,y:60},end:{x:553,y:60},thickness:.5,color:rgb(.77,.80,.74)});p.drawText('DOCUMENTO SIMULADO - Sin validez comercial. No se enviaron datos.',{x:42,y:43,size:10,font:bold,color:muted});}
 const bytes=await doc.save();const blob=new Blob([new Uint8Array(bytes)],{type:'application/pdf'}),url=URL.createObjectURL(blob);
 const anchor=document.createElement('a');anchor.href=url;anchor.download=filename;document.body.appendChild(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
