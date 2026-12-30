import {adminSession} from './admin-auth';
import {portalIdentity} from './portal-server';
import {database} from './metrics-server';
import {json,readBody,validOrigin} from './chat-server';
import {cleanText,isId} from './portal-shared';
import {FILE_LIMIT,PROJECT_FILE_LIMIT,TOTAL_FILE_LIMIT} from './workspace-shared';

type Actor={email:string;name:string;role:'admin'|'client'};
async function actor(admin:boolean):Promise<Actor|null>{
 const user=admin?await adminSession():await portalIdentity();
 if(!user)return null;
 return {email:user.email,name:String(user.name||'').trim().slice(0,100)||(admin?'Equipo Lucber':'Cliente'),role:admin?'admin':'client'};
}
const originOK=(r:Request)=>validOrigin(r)&&r.headers.get('sec-fetch-site')!=='cross-site';
async function canAccess(project:string,a:Actor){
 const sql=database();
 const rows=await sql`SELECT id FROM public.lucber_client_projects WHERE id=${project}::bigint AND (${a.role==='admin'} OR (active AND client_email=${a.email}))`;
 return rows.length>0;
}
const tooLong=(r:Request)=>Number(r.headers.get('content-length')||0)>FILE_LIMIT+65536;
const requestUuid=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v);
const notFound=()=>json({error:'Proyecto o archivo no disponible.'},404);
const denied=()=>json({error:'Iniciá sesión.'},401);
const offline=()=>json({error:'No pudimos conectar. Volvé a intentar.'},503);
export async function messagesGET(request:Request,admin:boolean){
 const a=await actor(admin);if(!a)return denied();
 const url=new URL(request.url),project=url.searchParams.get('project'),before=url.searchParams.get('before'),after=url.searchParams.get('after');
 try{
  const sql=database(),isAdmin=a.role==='admin';
  if(!project){
   const rows=await sql`SELECT p.id::text AS project_id,count(m.id)::int AS unread FROM public.lucber_client_projects p JOIN public.lucber_client_messages m ON m.project_id=p.id AND m.sender_role<>${a.role} AND m.read_at IS NULL WHERE p.active AND (${isAdmin} OR p.client_email=${a.email}) GROUP BY p.id`;
   return json({unreads:Object.fromEntries(rows.map(r=>[r.project_id,r.unread]))});
  }
  if(!isId(project)||before&&!isId(before)||after&&!isId(after)||before&&after)return json({error:'Solicitud inválida.'},400);
  if(!await canAccess(project,a))return notFound();
  const rows=await sql`SELECT m.id::text,m.project_id::text,m.sender_role,m.sender_name,m.body,m.created_at,m.read_at
   FROM public.lucber_client_messages m JOIN public.lucber_client_projects p ON p.id=m.project_id
   WHERE p.id=${project}::bigint AND (${isAdmin} OR (p.active AND p.client_email=${a.email}))
   AND (${before}::bigint IS NULL OR m.id<${before}::bigint)
   AND (${after}::bigint IS NULL OR m.id>${after}::bigint)
   ORDER BY CASE WHEN ${after}::bigint IS NOT NULL THEN m.id END ASC,m.id DESC LIMIT 61`;
  const more=rows.length>60;
  return json({messages:after?rows.slice(0,60):rows.slice(0,60).reverse(),more});
 }catch{return offline();}
}
export async function messagesPOST(request:Request,admin:boolean){
 if(!originOK(request))return json({error:'Solicitud no permitida.'},403);
 const a=await actor(admin);if(!a)return denied();
 const b=await readBody(request),body=cleanText(b?.body,2000,1);
 if(!isId(b?.project)||body===null||!requestUuid(b?.request_id))return json({error:'Escribí un mensaje válido de hasta 2.000 caracteres.'},400);
 const project=b.project,uid=b.request_id;
 try{
  const sql=database(),isAdmin=a.role==='admin';
  // Serialize per-project sends; the separate statement gets a fresh snapshot after lock.
  const [,rows]=await sql.transaction([
   sql`SELECT pg_advisory_xact_lock(hashtextextended('lucber-message:'||${project},0))`,
   sql`INSERT INTO public.lucber_client_messages(project_id,sender_role,sender_name,body,request_id)
     SELECT p.id,${a.role},${a.name},${body},${uid}::uuid FROM public.lucber_client_projects p
     WHERE p.id=${project}::bigint AND p.active AND (${isAdmin} OR p.client_email=${a.email})
     AND (SELECT count(*) FROM public.lucber_client_messages WHERE project_id=p.id AND sender_role=${a.role} AND created_at>now()-interval '1 minute')<30
     AND (SELECT count(*) FROM public.lucber_client_messages WHERE project_id=p.id AND sender_role=${a.role} AND created_at>now()-interval '1 day')<500
     ON CONFLICT(project_id,sender_role,request_id) DO NOTHING
     RETURNING id::text,project_id::text,sender_role,sender_name,body,created_at,read_at`
  ]);
  if(rows.length)return json({message:rows[0]},201);
  const existing=await sql`SELECT m.id::text,m.project_id::text,m.sender_role,m.sender_name,m.body,m.created_at,m.read_at
   FROM public.lucber_client_messages m JOIN public.lucber_client_projects p ON p.id=m.project_id
   WHERE p.id=${project}::bigint AND p.active AND (${isAdmin} OR p.client_email=${a.email}) AND m.sender_role=${a.role} AND m.request_id=${uid}::uuid`;
  if(existing.length)return json({message:existing[0]});
  return json({error:'El proyecto está suspendido o alcanzaste el límite temporal de mensajes.'},409);
 }catch{return offline();}
}
export async function messagesPATCH(request:Request,admin:boolean){
 if(!originOK(request))return json({error:'Solicitud no permitida.'},403);
 const a=await actor(admin);if(!a)return denied();
 const b=await readBody(request);
 if(!isId(b?.project)||!isId(b?.through))return json({error:'Solicitud inválida.'},400);
 try{
  const sql=database();
  if(!await canAccess(b.project,a))return notFound();
  await sql`UPDATE public.lucber_client_messages m SET read_at=now() FROM public.lucber_client_projects p
   WHERE p.id=${b.project}::bigint AND m.project_id=p.id AND (${a.role==='admin'} OR (p.active AND p.client_email=${a.email}))
   AND m.sender_role<>${a.role} AND m.read_at IS NULL AND m.id<=${b.through}::bigint`;
  return json({ok:true});
 }catch{return offline();}
}
export async function filesGET(request:Request,admin:boolean){
 const a=await actor(admin);if(!a)return denied();
 const url=new URL(request.url),id=url.searchParams.get('id'),project=url.searchParams.get('project');
 try{
  const sql=database(),isAdmin=a.role==='admin';
  if(id){
   if(!isId(id))return notFound();
   const rows=await sql`SELECT f.filename,f.mime_type,f.size_bytes,encode(f.payload,'base64') AS payload FROM public.lucber_client_files f JOIN public.lucber_client_projects p ON p.id=f.project_id
    WHERE f.id=${id}::bigint AND (${isAdmin} OR (f.visible AND p.active AND p.client_email=${a.email}))`;
   const f=rows[0];if(!f)return notFound();
   const bytes=Buffer.from(String(f.payload),'base64');
   return new Response(new Uint8Array(bytes),{headers:{'Content-Type':String(f.mime_type),'Content-Disposition':"attachment; filename=lucber-archivo-"+id+"."+String(f.filename).split('.').at(-1)+"; filename*=UTF-8''"+encodeURIComponent(String(f.filename)).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16)), 'Content-Length':String(bytes.length),'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});
  }
  if(!isId(project)||!await canAccess(project,a))return notFound();
  const rows=await sql`SELECT f.id::text,f.project_id::text,f.title,f.filename,f.mime_type,f.size_bytes,f.visible,f.created_at
   FROM public.lucber_client_files f JOIN public.lucber_client_projects p ON p.id=f.project_id
   WHERE p.id=${project}::bigint AND (${isAdmin} OR (f.visible AND p.active AND p.client_email=${a.email})) ORDER BY f.id DESC`;
  return json({files:rows,used:rows.reduce((sum,r)=>sum+Number(r.size_bytes),0)});
 }catch{return offline();}
}
// Derive content type from extension and recognizable container signatures; never render inline.
export function identifyFile(filename:string,bytes:Buffer){
 const ext=filename.split('.').at(-1)?.toLowerCase();
 if(ext==='pdf'&&bytes.subarray(0,5).toString()==='%PDF-')return 'application/pdf';
 if((ext==='jpg'||ext==='jpeg')&&bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff)return 'image/jpeg';
 if(ext==='png'&&bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return 'image/png';
 if(ext==='webp'&&bytes.subarray(0,4).toString()==='RIFF'&&bytes.subarray(8,12).toString()==='WEBP')return 'image/webp';
 if((ext==='docx'||ext==='xlsx')&&bytes.subarray(0,4).equals(Buffer.from([80,75,3,4]))&&bytes.includes(Buffer.from('[Content_Types].xml'))&&!bytes.includes(Buffer.from('vbaProject.bin'))){
  if(ext==='docx'&&bytes.includes(Buffer.from('word/document.xml')))return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  if(ext==='xlsx'&&bytes.includes(Buffer.from('xl/workbook.xml')))return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
 }
 return null;
}
export async function filesPOST(request:Request){
 if(!originOK(request))return json({error:'Solicitud no permitida.'},403);
 const a=await actor(true);if(!a)return denied();
 if(tooLong(request))return json({error:'El archivo supera los 3 MB.'},413);
 if(!request.headers.get('content-type')?.toLowerCase().startsWith('multipart/form-data'))return json({error:'Seleccioná un archivo.'},400);
 try{
  const form=await request.formData(),project=form.get('project'),title=cleanText(form.get('title'),120,1),file=form.get('file');
  if(!isId(project)||!(file instanceof File)||!title)return json({error:'Completá el título y seleccioná un archivo.'},400);
  if(file.size<1||file.size>FILE_LIMIT)return json({error:'El archivo debe pesar entre 1 byte y 3 MB.'},413);
  const filename=file.name.normalize('NFC').replace(/[\p{Cc}\p{Cf}/\\]/gu,'_').trim();
  if(!filename||filename.length>160)return json({error:'El nombre del archivo no es válido.'},400);
  const bytes=Buffer.from(await file.arrayBuffer()),mime=identifyFile(filename,bytes);
  if(!mime)return json({error:'Formato no admitido o archivo inválido. Usá PDF, DOCX, XLSX, JPG, PNG o WEBP.'},415);
  if(!await canAccess(project,a))return notFound();
  const sql=database(),visible=form.get('visible')!=='false';
  // Serialize uploads globally to enforce storage budgets under concurrent requests.
  const [,rows]=await sql.transaction([
   sql`SELECT pg_advisory_xact_lock(hashtextextended('lucber-private-files-quota',0))`,
   sql`INSERT INTO public.lucber_client_files(project_id,title,filename,mime_type,size_bytes,payload,visible)
    SELECT p.id,${title},${filename},${mime},${bytes.length},decode(${bytes.toString('base64')},'base64'),${visible} FROM public.lucber_client_projects p WHERE p.id=${project}::bigint
    AND (SELECT coalesce(sum(size_bytes),0) FROM public.lucber_client_files WHERE project_id=p.id)+${bytes.length}<=${PROJECT_FILE_LIMIT}
    AND (SELECT count(*) FROM public.lucber_client_files WHERE project_id=p.id)<100
    AND (SELECT coalesce(sum(size_bytes),0) FROM public.lucber_client_files)+${bytes.length}<=${TOTAL_FILE_LIMIT}
    RETURNING id::text,project_id::text,title,filename,mime_type,size_bytes,visible,created_at`
  ]);
  return rows.length?json({file:rows[0]},201):json({error:'Se alcanzó el límite de almacenamiento (25 MB por proyecto, 100 MB en total o 100 archivos por proyecto).'},409);
 }catch{return offline();}
}
export async function filesPATCH(request:Request){
 if(!originOK(request))return json({error:'Solicitud no permitida.'},403);
 if(!await actor(true))return denied();
 const b=await readBody(request);
 if(!isId(b?.id)||!isId(b?.project)||typeof b.visible!=='boolean')return json({error:'Solicitud inválida.'},400);
 try{
  const rows=await database()`UPDATE public.lucber_client_files SET visible=${b.visible} WHERE id=${b.id}::bigint AND project_id=${b.project}::bigint RETURNING id`;
  return rows.length?json({ok:true}):notFound();
 }catch{return offline();}
}
export async function filesDELETE(request:Request){
 if(!originOK(request))return json({error:'Solicitud no permitida.'},403);
 if(!await actor(true))return denied();
 const b=await readBody(request);
 if(!isId(b?.id)||!isId(b?.project))return json({error:'Solicitud inválida.'},400);
 try{
  const rows=await database()`DELETE FROM public.lucber_client_files WHERE id=${b.id}::bigint AND project_id=${b.project}::bigint RETURNING id`;
  return rows.length?json({ok:true}):notFound();
 }catch{return offline();}
}
