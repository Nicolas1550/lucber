import {portalIdentity} from '@/lib/portal-server';
import {database} from '@/lib/metrics-server';
import {json} from '@/lib/chat-server';
import {isId} from '@/lib/portal-shared';
import {PDFDocument,StandardFonts,rgb,type PDFPage,type PDFFont} from 'pdf-lib';
export const dynamic='force-dynamic';
const safe=(text:string,font:PDFFont)=>Array.from(text).map(c=>{if(c==='\n')return c;try{font.encodeText(c);return c}catch{return '?'}}).join('');
export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){
 const user=await portalIdentity();if(!user)return json({error:'Iniciá sesión.'},401);const {id}=await params;if(!isId(id))return json({error:'Documento no encontrado.'},404);
 try{
  const sql=database();const rows=await sql`SELECT i.title,i.details,i.kind,p.business_name,p.title AS project,i.updated_at FROM public.lucber_client_items i JOIN public.lucber_client_projects p ON p.id=i.project_id WHERE i.id=${id}::bigint AND p.client_email=${user.email} AND p.active AND i.visible AND i.kind IN ('document','report')`;
  if(!rows.length)return json({error:'Documento no encontrado.'},404);
  const row=rows[0],doc=await PDFDocument.create(),font=await doc.embedFont(StandardFonts.Helvetica),bold=await doc.embedFont(StandardFonts.HelveticaBold);
  const W=595,H=842,M=48;let page!:PDFPage,y=0;const ink=rgb(.08,.12,.22),blue=rgb(.18,.27,.8);
  function newPage(){page=doc.addPage([W,H]);page.drawRectangle({x:0,y:H-94,width:W,height:94,color:ink});page.drawText('Lucber Digital',{x:M,y:H-55,font:bold,size:22,color:rgb(1,1,1)});page.drawText('PORTAL DE CLIENTES',{x:M,y:H-72,font,size:9,color:rgb(.72,.78,1)});y=H-132;}
  function block(text:string,size:number,f=font,color=ink){for(const par of safe(text,f).split('\n')){let line='';for(const word of par.split(/\s+/)){for(const ch of (line?' ':'')+word){if(f.widthOfTextAtSize(line+ch,size)>W-M*2){if(y<70)newPage();page.drawText(line,{x:M,y,size,font:f,color});y-=size+7;line='';}line+=ch;}}if(y<70)newPage();page.drawText(line,{x:M,y,size,font:f,color});y-=size+9;}}
  newPage();block(String(row.title),24,bold,blue);block(String(row.business_name)+' · '+String(row.project),12);y-=15;block(String(row.details||'Sin detalles adicionales.'),12);doc.setTitle(String(row.title));const bytes=await doc.save();return new Response(new Uint8Array(bytes),{headers:{'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="Lucber-documento-'+id+'.pdf"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
 }catch{return json({error:'No pudimos generar el documento.'},503);}
}
