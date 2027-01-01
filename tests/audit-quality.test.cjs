const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const root=path.join(__dirname,'..');
function load(file,mocks={}){
 const source=ts.transpileModule(fs.readFileSync(path.join(root,file),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,m={exports:{}};
 new Function('require','module','exports',source)(id=>{if(Object.hasOwn(mocks,id))return mocks[id];if(id.startsWith('node:'))return require(id);throw Error('Unexpected import '+id)},m,m.exports);
 return m.exports;
}
const portal=load('lib/portal-shared.ts');
const calendar=load('lib/project-calendar.ts',{'./portal-shared':portal});
const envMocks={'@neondatabase/serverless':{neon:()=>{throw Error('No real database in test')}},'./content':{},'./currency':{},'./exchange-rate':{},'./offers':{},'./commercial-shared':{},'./partners-shared':load('lib/partners-shared.ts')};
const chat=load('lib/chat-server.ts',envMocks);
const req=(headers={})=>new Request('https://www.lucberdigital.com/api/chat/lead/',{method:'POST',headers,body:'{}'});
test('origin checks reject foreign sites and protocol mismatches',()=>{
 assert.equal(chat.validOrigin(req({origin:'https://www.lucberdigital.com','sec-fetch-site':'same-origin'})),true);
 assert.equal(chat.validOrigin(req({origin:'http://www.lucberdigital.com'})),false);
 assert.equal(chat.validOrigin(req({origin:'https://other.example'})),false);
 assert.equal(chat.validOrigin(req({'sec-fetch-site':'cross-site'})),false);
 assert.equal(chat.validOrigin(req({origin:'null'})),false);
});
test('calendar includes valid visible dates without injecting calendar properties',()=>{
 const result=calendar.projectCalendar([{id:'1',title:'Diseño; versión, 2\nBEGIN:VEVENT',due_on:'2027-01-05'}, {id:'2',title:'Privado',due_on:'2027-01-05',visible:false},{id:'3',title:'Invalido',due_on:'2027-02-30'},{id:'4',title:'Sin fecha',due_on:null}],new Date('2027-01-01T12:00:00Z'));
 assert.match(result,/DTSTART;VALUE=DATE:20270105/);
 assert.match(result,/DTSTAMP:20270101T120000Z/);
 assert.ok(result.includes('Diseño\\; versión\\, 2\\nBEGIN:VEVENT'));
 assert.equal(result.split('\r\n').filter(l=>l==='BEGIN:VEVENT').length,1);
 assert.doesNotMatch(result,/Privado|Invalido|Sin fecha/);
});
test('contact API requires consent, valid contact and only counts newly stored inquiries',async()=>{
 let saveCalls=0,metric=0,notify=0,created=true;
 const route=load('app/api/chat/lead/route.ts',{
  '@/lib/chat-server':{...chat,reserve:async()=>true,saveLead:async(...a)=>{saveCalls++;assert.equal(a[4].channel,'contact');return {id:'1',created}}},
  'next/server':{after:fn=>fn()},
  '@/lib/metrics-server':{safeMetric:async()=>{metric++}},
  '@/lib/notifications':{notifyLead:async()=>{notify++}},
  '@/lib/commercial-shared':{cleanAttribution:()=>({source:'unknown'}),prepareQuote:()=>null},'@/lib/partners-server':{partnerVisitHash:()=>''}
 });
 const payload={name:'QA',contact:'qa@example.invalid',inquiry:'Test contact',consent:true,channel:'contact'};
 const send=(body,origin='https://www.lucberdigital.com')=>route.POST(new Request('https://www.lucberdigital.com/api/chat/lead/',{method:'POST',headers:{'Content-Type':'application/json',origin},body:JSON.stringify(body)}));
 assert.equal((await send({...payload,consent:false})).status,400);
 assert.equal((await send({...payload,contact:'invalid'})).status,400);
 assert.equal((await send(payload,'https://other.example')).status,403);
 assert.equal(saveCalls,0);
 assert.equal((await send(payload)).status,200);created=false;
 assert.equal((await send(payload)).status,200);
 assert.equal(saveCalls,2);assert.equal(metric,1);assert.equal(notify,1);
});
test('global search requires verified admin before touching the database',async()=>{
 let queries=0;const route=load('app/api/admin/centro/route.ts',{'@/lib/admin-auth':{adminSession:async()=>null},'@/lib/metrics-server':{database:()=>{queries++;throw Error('Denied')}},'@/lib/chat-server':{json:chat.json}});
 const result=await route.GET(new Request('https://www.lucberdigital.com/api/admin/centro/?q=client'));
 assert.equal(result.status,401);assert.equal(queries,0);
});
test('portal access returns no project or offline states without exposing details',async()=>{
 let user=null,mode='empty',queried=0;
 const route=load('app/api/clientes/route.ts',{'@/lib/portal-server':{portalIdentity:async()=>user,clientData:async(email)=>{queried++;assert.equal(email,'client@example.invalid');if(mode==='offline')throw Error('secret');return {projects:[],items:[]}}},'@/lib/metrics-server':{},'@/lib/chat-server':chat,'@/lib/portal-shared':portal});
 assert.equal((await route.GET()).status,401);assert.equal(queried,0);
 user={email:'client@example.invalid'};assert.equal((await route.GET()).status,403);
 mode='offline';const r=await route.GET();assert.equal(r.status,503);assert.doesNotMatch(await r.text(),/secret/);
});
test('industry pages have valid offer slugs and unique URLs',()=>{
 const data=load('lib/industry-pages.ts');
 assert.equal(new Set(data.industryPages.map(s=>s.slug)).size,7);
 assert.equal(data.industryHref('rio-grande'),'/soluciones/rio-grande/');
 assert.ok(data.industryPages.every(s=>s.benefits.length===3&&s.intro.length>40));
});
test('Mercado Pago checks merchant, amount, reference, currency and trusted checkout host',()=>{
 const mp=load('lib/mp-server.ts'),local={id:'abc-123',order_id:'ORDER-12345',seller_id:'12345',amount_cents:'3900000'};
 const order={id:'ORDER-12345',external_reference:'lucber-abc-123',user_id:12345,currency:'ARS',total_amount:'39000.00'};
 assert.equal(mp.verifyOrder(order,local),true);
 for(const bad of [{id:'WRONG'},{external_reference:'another'},{user_id:999},{currency:'USD'},{total_amount:'3900.00'}])assert.equal(mp.verifyOrder({...order,...bad},local),false);
 assert.equal(mp.allowedCheckout('https://www.mercadopago.com.ar/checkout/v1/redirect'),true);
 for(const v of ['http://www.mercadopago.com.ar/checkout/','https://www.mercadopago.com.ar.evil.test/checkout/','https://www.mercadopago.com.ar:444/checkout/','https://name@www.mercadopago.com.ar/checkout/'])assert.equal(mp.allowedCheckout(v),false);
});
test('Mercado Pago signature rejects modified order and forged webhook',()=>{
 const mp=load('lib/mp-server.ts'),{createHmac}=require('node:crypto');
 const secret='local-fake-signature-secret',previous=process.env.MP_WEBHOOK_SECRET;
 process.env.MP_WEBHOOK_SECRET=secret;
 try{
  const id='ORDER-12345',rid='qa-request',stamp='1798800000',hash=createHmac('sha256',secret).update('id:'+id.toLowerCase()+';request-id:'+rid+';ts:'+stamp+';').digest('hex');
  const request=new Request('https://www.lucberdigital.com/api/pagos/mercadopago/webhook/',{headers:{'x-request-id':rid,'x-signature':'ts='+stamp+',v1='+hash}});
  assert.equal(mp.signatureValid(request,id),true);
  assert.equal(mp.signatureValid(request,'ORDER-99999'),false);
  assert.equal(mp.signatureValid(new Request(request.url),id),false);
 }finally{if(previous===undefined)delete process.env.MP_WEBHOOK_SECRET;else process.env.MP_WEBHOOK_SECRET=previous}
});
test('preview prevents real contact, project, payment and cron mutations by default',()=>{
 const guard=load('lib/preview-guard.ts'),previous=process.env.VERCEL_ENV,flag=process.env.LUCBER_PREVIEW_WRITES;
 try{
  process.env.VERCEL_ENV='preview';delete process.env.LUCBER_PREVIEW_WRITES;
  assert.equal(guard.previewBlocked('/api/chat/lead/','POST'),true);
  assert.equal(guard.previewBlocked('/api/admin/clientes/','POST'),true);
  assert.equal(guard.previewBlocked('/api/clientes/presupuestos/','POST'),true);
  assert.equal(guard.previewBlocked('/api/cron/growth/','GET'),true);
  assert.equal(guard.previewBlocked('/api/admin/mercadopago/prueba/','GET'),true);
  assert.equal(guard.previewBlocked('/api/admin/centro/','GET'),false);
  process.env.VERCEL_ENV='production';assert.equal(guard.previewBlocked('/api/chat/lead/','POST'),false);
 }finally{if(previous===undefined)delete process.env.VERCEL_ENV;else process.env.VERCEL_ENV=previous;if(flag===undefined)delete process.env.LUCBER_PREVIEW_WRITES;else process.env.LUCBER_PREVIEW_WRITES=flag}
});
