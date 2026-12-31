import {adminSession} from './admin-auth';
import {portalIdentity} from './portal-server';
import {database} from './metrics-server';
import {json,validOrigin} from './chat-server';
import {isId,cleanText} from './portal-shared';
import {identifyFile} from './workspace-server';
import {FILE_LIMIT,PROJECT_FILE_LIMIT,TOTAL_FILE_LIMIT} from './workspace-shared';
const missing=()=>json({error:'Comprobante o proyecto no disponible.'},404);
const fail=()=>json({error:'No pudimos completar la operación. Volvé a intentar.'},503);
export async function receiptPOST(r:Request){
 if(!validOrigin(r)||r.headers.get('sec-fetch-site')==='cross-site')return json({error:'Solicitud no permitida.'},403);
 const u=await portalIdentity();if(!u)return json({error:'Iniciá sesión.'},401);
 if(Number(r.headers.get('content-length')||0)>FILE_LIMIT+65536)return json({error:'El archivo supera los 3 MB.'},413);
 if(!r.headers.get('content-type')?.toLowerCase().startsWith('multipart/form-data'))return json({error:'Adjuntá el comprobante.'},400);
 try{
  const form=await r.formData(),project=form.get('project'),charge=form.get('charge'),file=form.get('file');
  const raw=String(form.get('reference')||'').trim();
  const reference=raw?cleanText(raw,180,3):'Comprobante adjunto, sin referencia';
  if(!isId(project)||!isId(charge)||!reference||!(file instanceof File))return json({error:'Revisá los datos y adjuntá el comprobante.'},400);
  if(file.size<1||file.size>FILE_LIMIT)return json({error:'El archivo debe pesar hasta 3 MB.'},413);
  const filename=file.name.normalize('NFC').replace(/[\p{Cc}\p{Cf}/\\]/gu,'_').trim();
  if(!filename||filename.length>160)return json({error:'El nombre del archivo no es válido.'},400);
  const bytes=Buffer.from(await file.arrayBuffer()),mime=identifyFile(filename,bytes);
  if(!mime||!['application/pdf','image/jpeg','image/png','image/webp'].includes(mime))return json({error:'Usá un PDF, JPG, PNG o WEBP válido.'},415);
  const sql=database();
  const [,,rows]=await sql.transaction([
   sql`SELECT pg_advisory_xact_lock(hashtextextended('lucber-private-receipts-quota',0))`,
   sql`SELECT pg_advisory_xact_lock(hashtextextended('lucber-charge:'||${charge},0))`,
   sql`WITH report AS (
    INSERT INTO public.lucber_transfer_reports(charge_id,amount_cents,reference)
    SELECT c.id,c.amount_cents,${reference} FROM public.lucber_project_charges c
    JOIN public.lucber_client_projects p ON p.id=c.project_id
    JOIN public.lucber_project_quotes q ON q.id=c.quote_id AND q.project_id=p.id
    WHERE c.id=${charge}::bigint AND p.id=${project}::bigint AND p.active AND p.client_email=${u.email} AND q.status='accepted' AND c.cancelled_at IS NULL
    AND EXISTS(SELECT 1 FROM public.lucber_transfer_settings WHERE id=1)
    AND NOT EXISTS(SELECT 1 FROM public.lucber_project_payments WHERE charge_id=c.id AND voided_at IS NULL)
    AND NOT EXISTS(SELECT 1 FROM public.lucber_mp_orders WHERE charge_id=c.id AND state IN ('creating','open','paid','review')) AND NOT EXISTS(SELECT 1 FROM public.lucber_paypal_orders WHERE charge_id=c.id AND state IN ('creating','open','pending','paid','review'))
    AND NOT EXISTS(SELECT 1 FROM public.lucber_transfer_reports WHERE charge_id=c.id AND status='pending')
    AND (SELECT count(*) FROM public.lucber_transfer_reports t WHERE t.charge_id=c.id AND t.created_at>now()-interval '1 day')<5
    AND (SELECT coalesce(sum(r.size_bytes),0) FROM public.lucber_transfer_receipts r JOIN public.lucber_transfer_reports t ON t.id=r.report_id JOIN public.lucber_project_charges x ON x.id=t.charge_id WHERE x.project_id=p.id)+${bytes.length}<=${PROJECT_FILE_LIMIT}
    AND (SELECT coalesce(sum(size_bytes),0) FROM public.lucber_transfer_receipts)+${bytes.length}<=${TOTAL_FILE_LIMIT}
    RETURNING id
   ) INSERT INTO public.lucber_transfer_receipts(report_id,filename,mime_type,size_bytes,payload)
   SELECT id,${filename},${mime},${bytes.length},decode(${bytes.toString('base64')},'base64') FROM report RETURNING report_id::text`
  ]);
  return rows.length?json({ok:true},201):json({error:'El cobro no está disponible, ya hay una operación en revisión o se alcanzó el límite de comprobantes. No vuelvas a transferir; contactá al equipo.'},409);
 }catch{return fail()}
}
export async function receiptGET(r:Request,admin:boolean){
 const u=admin?await adminSession():await portalIdentity();if(!u)return json({error:'Iniciá sesión.'},401);
 const params=new URL(r.url).searchParams,id=params.get('id'),project=params.get('project');
 if(!isId(id)||!isId(project))return missing();
 try{
  const rows=await database()`SELECT r.filename,r.mime_type,encode(r.payload,'base64') payload FROM public.lucber_transfer_receipts r
   JOIN public.lucber_transfer_reports t ON t.id=r.report_id JOIN public.lucber_project_charges c ON c.id=t.charge_id
   JOIN public.lucber_client_projects p ON p.id=c.project_id
   WHERE t.id=${id}::bigint AND p.id=${project}::bigint AND (${admin} OR (p.active AND p.client_email=${u.email}))`;
  const f=rows[0];if(!f)return missing();
  const bytes=Buffer.from(String(f.payload),'base64');
  return new Response(new Uint8Array(bytes),{headers:{'Content-Type':String(f.mime_type),'Content-Disposition':"attachment; filename=comprobante-"+id+"."+String(f.filename).split('.').at(-1)+"; filename*=UTF-8''"+encodeURIComponent(String(f.filename)).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16)), 'Content-Length':String(bytes.length),'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});
 }catch{return fail()}
}

