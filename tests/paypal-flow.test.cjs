// Exercises the actual PayPal server functions using only in-memory fixtures.
// No real network, database, credentials, project, or charge is used.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const base = path.join(__dirname, '..', 'lib');
function load(file, mocks = {}) {
  const source = ts.transpileModule(fs.readFileSync(path.join(base, file+'.ts'), 'utf8'), {compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
  const m = {exports:{}};
  new Function('require','module','exports',source)(id => {
    if (Object.hasOwn(mocks,id)) return mocks[id];
    if (id.startsWith('node:')) return require(id);
    throw Error('Unexpected import: '+id);
  },m,m.exports);
  return m.exports;
}
const api=load('paypal-api'), currency=load('currency');
for(const mode of ['LIVE','SANDBOX']){
  process.env['PAYPAL_'+mode+'_CLIENT_ID']='fake-client-'+mode;
  process.env['PAYPAL_'+mode+'_CLIENT_SECRET']='fake-secret-'+mode;
  process.env['PAYPAL_'+mode+'_MERCHANT_ID']='FAKEMERCHANT'+mode;
  process.env['PAYPAL_'+mode+'_WEBHOOK_ID']='FAKEWEBHOOK'+mode;
}
let row, providerOrder, eventIds, ledger, captureCalls, notes, signature, decline, resendCalls, providerEvent;
const originalFetch=global.fetch;
global.fetch=async (url, options={})=>{
  const u=new URL(url);
  assert.match(u.hostname,/^api-m(?:\.sandbox)?\.paypal\.com$/);
  if(u.pathname==='/v1/oauth2/token') return Response.json({access_token:'FAKE-TOKEN',expires_in:3600});
  if(u.pathname==='/v1/notifications/webhooks-events/EVENTDENIED123')return Response.json(providerEvent);
  if(u.pathname==='/v1/notifications/webhooks-events/EVENTDENIED123/resend'){assert.equal(u.hostname,'api-m.sandbox.paypal.com');assert.deepEqual(JSON.parse(options.body),{webhook_ids:['FAKEWEBHOOKSANDBOX']});resendCalls++;return new Response(null,{status:202});}
  if(u.pathname==='/v1/notifications/verify-webhook-signature'){
    const request=JSON.parse(options.body);
    assert.equal(request.webhook_id,'FAKEWEBHOOK'+row.mode.toUpperCase());
    assert.ok(request.transmission_sig);
    return Response.json({verification_status:signature?'SUCCESS':'FAILURE'});
  }
  if(u.pathname==='/v2/checkout/orders/'+row.order_id+'/capture'){
    captureCalls++;
    assert.equal(options.headers['PayPal-Request-Id'],row.capture_key);
    if(decline){
      if(decline==='ORDER_ALREADY_CAPTURED')providerOrder=withCapture('COMPLETED');
      return Response.json({name:'UNPROCESSABLE_ENTITY',details:[{issue:typeof decline==='string'?decline:'INSTRUMENT_DECLINED'}],debug_id:'FAKEDEBUG1'},{status:decline==='PAYEE_ACCOUNT_RESTRICTED'?403:422});
    }
    providerOrder=withCapture('COMPLETED');
    return Response.json(providerOrder);
  }
  if(u.pathname==='/v2/checkout/orders/'+row.order_id) return Response.json(providerOrder);
  throw Error('Unexpected provider endpoint '+u.pathname);
};
function fresh(mode='sandbox'){
  row={id:'11111111-1111-4111-8111-111111111111',mode,charge_id:mode==='live'?'12':null,amount_ars_cents:mode==='live'?'4500000':null,amount_usd_cents:'200',merchant_id:'FAKEMERCHANT'+mode.toUpperCase(),capture_key:'22222222-2222-4222-8222-222222222222',order_id:'TESTORDER1',state:'open',provider_status:'CREATED',capture_id:null,payment_id:null};
  providerOrder={id:row.order_id,intent:'CAPTURE',status:'APPROVED',purchase_units:[{reference_id:row.id,custom_id:'lucber-'+row.id,payee:{merchant_id:row.merchant_id},amount:{currency_code:'USD',value:'2.00'}}]};
  eventIds=new Set();ledger=0;captureCalls=0;resendCalls=0;notes=[];signature=true;decline=false;
  providerEvent={id:'EVENTDENIED123',event_type:'PAYMENT.CAPTURE.DENIED',resource:{id:'TESTCAPTURE1',supplementary_data:{related_ids:{order_id:row.order_id}}}};
}
function withCapture(status,extra={}){
  return {...providerOrder,status:'COMPLETED',purchase_units:[{...providerOrder.purchase_units[0],payments:{captures:[{id:'TESTCAPTURE1',status,amount:{currency_code:'USD',value:'2.00'},final_capture:true,seller_receivable_breakdown:{paypal_fee:{currency_code:'USD',value:'0.20'},net_amount:{currency_code:'USD',value:'1.80'}},...extra}]}}]};
}
function query(parts,...v){
 const q=parts.join('?').replace(/\s+/g,' ').trim();
 const run=()=>{
  if(q.startsWith('SELECT pg_advisory'))return [];
  if(q.startsWith('SELECT 1 FROM public.lucber_paypal_events')) return eventIds.has(v[v.length-1])?[{}]:[];
  if(q.startsWith('SELECT order_id FROM public.lucber_paypal_orders'))return [{order_id:row.order_id}];
  if(q.startsWith('SELECT * FROM public.lucber_paypal_orders WHERE mode='))return [{...row}];
  if(q.startsWith('SELECT state,provider_status FROM public.lucber_paypal_orders'))return [{state:row.state,provider_status:row.provider_status}];
  if(q.startsWith('INSERT INTO public.lucber_paypal_events')){eventIds.add(v[1]);return []}
  if(q.startsWith("UPDATE public.lucber_paypal_orders SET state='open',provider_status='INSTRUMENT_DECLINED'")){
   if(row.provider_status==='INSTRUMENT_DECLINED'||!['creating','open'].includes(row.state))return [];
   row.state='open';row.provider_status='INSTRUMENT_DECLINED';return [{id:row.id}];
  }
  if(q.startsWith("UPDATE public.lucber_paypal_orders SET state='review',provider_status=?")){
   row.state='review';row.provider_status=v[0];return [{id:row.id}];
  }
  if(q.startsWith('WITH eligible AS (')){
   if(row.payment_id||!['creating','open','pending'].includes(row.state))return [];
   assert.equal(row.mode,'live');ledger++;row.payment_id='44';row.state='paid';row.provider_status='COMPLETED';return [{id:row.id}];
  }
  if(q.startsWith("UPDATE public.lucber_paypal_orders SET state='review',provider_status='CAPTURED_REQUIRES_RECONCILIATION'"))return row.payment_id?[]:[{id:row.id}];
  if(q.startsWith('UPDATE public.lucber_paypal_orders SET state=?,provider_status=?')){
   const [state,status,capture,gross,fee,net]=v;
   if(row.state==='review'||(row.state==='paid'&&state!=='paid'))return [];
   if(row.state===state&&row.provider_status===status)return [];
   Object.assign(row,{state,provider_status:status,capture_id:capture,gross_usd_cents:gross,fee_usd_cents:fee,net_usd_cents:net});return [{id:row.id}];
  }
  throw Error('Unhandled test query: '+q);
 };
 return {then:(resolve,reject)=>Promise.resolve().then(run).then(resolve,reject),run};
}
query.transaction=async qs=>qs.map(q=>q.run());
const server=load('paypal-server',{
 './metrics-server':{database:()=>query}, './exchange-rate':{getExchangeRate:async()=>({rate:1500,updatedAt:'2026-12-31T00:00:00Z'})},
 './currency':currency, './chat-server':{json:(x,status=200)=>Response.json(x,{status}),readBody:r=>r.json(),validOrigin:()=>true},
 './admin-auth':{adminSession:async()=>true}, './paypal-api':api,
 './notifications':{sendMail:async(subject)=>{notes.push(subject);return true},panelLink:()=>'/admin/'}
});
const event=(type,id='EVENT12345',resource={id:row.order_id})=>new Request('https://www.lucberdigital.com/api/paypal/sandbox-webhook/',{method:'POST',headers:{'Content-Type':'application/json','paypal-transmission-id':'TESTTRANS','paypal-transmission-time':'2026-12-31T00:00:00Z','paypal-transmission-sig':'TESTSIG','paypal-cert-url':'https://api.paypal.com/cert','paypal-auth-algo':'SHA256withRSA'},body:JSON.stringify({id,event_type:type,resource})});
(async()=>{
 fresh();signature=false;
 assert.equal((await server.paypalWebhook(event('CHECKOUT.ORDER.APPROVED'),row.mode)).status,401);assert.equal(captureCalls,0);assert.equal(eventIds.size,0);
 fresh();
 assert.equal((await server.paypalWebhook(event('CHECKOUT.ORDER.APPROVED'),row.mode)).status,200);assert.equal(row.state,'paid');assert.equal(row.net_usd_cents,180);assert.equal(ledger,0);assert.equal(eventIds.size,1);
 await server.paypalWebhook(event('CHECKOUT.ORDER.APPROVED'),row.mode);assert.equal(captureCalls,1);assert.equal(eventIds.size,1);
 fresh('live');
 assert.equal((await server.paypalWebhook(event('CHECKOUT.ORDER.APPROVED'),row.mode)).status,200);assert.equal(ledger,1);assert.equal(notes.length,1);
 await server.paypalWebhook(event('CHECKOUT.ORDER.APPROVED'),row.mode);await server.paypalWebhook(event('PAYMENT.CAPTURE.COMPLETED','EVENT67890',{id:'TESTCAPTURE1',supplementary_data:{related_ids:{order_id:row.order_id}}}),row.mode);assert.equal(ledger,1);assert.equal(captureCalls,1);
 fresh();providerOrder=withCapture('PENDING');
 await server.reconcilePayPal(row.mode,row.order_id,false);assert.equal(row.state,'pending');assert.equal(captureCalls,0);
 providerOrder=withCapture('COMPLETED');await server.reconcilePayPal(row.mode,row.order_id,false);assert.equal(row.state,'paid');
 fresh('live');decline=true;
 assert.equal((await server.paypalWebhook(event('CHECKOUT.ORDER.APPROVED'),row.mode)).status,200);assert.equal(row.provider_status,'INSTRUMENT_DECLINED');assert.equal(row.state,'open');
 await server.refreshPayPal('12',false); // uses only provider GET, fixture order is still approved
 assert.equal(captureCalls,1);assert.equal(row.provider_status,'INSTRUMENT_DECLINED');
 fresh();decline=true;
 assert.equal((await server.paypalWebhook(event('CHECKOUT.ORDER.APPROVED'),row.mode)).status,200);assert.equal(row.provider_status,'INSTRUMENT_DECLINED');
 await server.reconcilePayPal(row.mode,row.order_id,true);await server.paypalWebhook(event('CHECKOUT.ORDER.APPROVED','EVENTNEW123'),row.mode);assert.equal(captureCalls,1);assert.equal(row.provider_status,'INSTRUMENT_DECLINED');assert.equal(ledger,0);
 for(const mode of ['sandbox','live']){
  fresh(mode);decline='COMPLIANCE_VIOLATION';
  assert.equal((await server.paypalWebhook(event('CHECKOUT.ORDER.APPROVED'),row.mode)).status,200);
  assert.equal(row.state,'review');assert.equal(row.provider_status,'COMPLIANCE_VIOLATION');assert.equal(ledger,0);assert.equal(eventIds.size,1);
  await server.reconcilePayPal(row.mode,row.order_id,true);await server.paypalWebhook(event('CHECKOUT.ORDER.APPROVED','EVENTNEW123'),row.mode);
  assert.equal(captureCalls,1);assert.equal(row.provider_status,'COMPLIANCE_VIOLATION');assert.equal(ledger,0);
 }
 fresh();decline='PAYEE_ACCOUNT_RESTRICTED';await server.reconcilePayPal(row.mode,row.order_id,true);assert.equal(row.state,'review');assert.equal(row.provider_status,'PAYEE_ACCOUNT_RESTRICTED');await server.reconcilePayPal(row.mode,row.order_id,true);assert.equal(captureCalls,1);assert.equal(ledger,0);
 fresh('live');decline='ORDER_ALREADY_CAPTURED';await server.reconcilePayPal(row.mode,row.order_id,true);assert.equal(row.state,'paid');assert.equal(ledger,1);assert.equal(captureCalls,1);
 fresh();signature=false;assert.equal((await server.paypalWebhook(event('PAYMENT.CAPTURE.DENIED','EVENTDENIED123',providerEvent.resource),row.mode)).status,401);assert.equal(eventIds.size,0);assert.equal(captureCalls,0);
 fresh();row.provider_status='INSTRUMENT_DECLINED';
 assert.equal((await server.paypalWebhook(event('PAYMENT.CAPTURE.DENIED','EVENTDENIED123',providerEvent.resource),row.mode)).status,200);assert.equal(row.provider_status,'INSTRUMENT_DECLINED');assert.equal(captureCalls,0);assert.equal(eventIds.size,1);
 fresh();providerEvent.resource={id:'TESTCAPTURE1',links:[{rel:'up',href:'https://api-m.sandbox.paypal.com/v2/checkout/orders/'+row.order_id}]};
 assert.equal((await server.paypalWebhook(event('PAYMENT.CAPTURE.DECLINED','EVENTDENIED123',providerEvent.resource),row.mode)).status,200);assert.equal(row.state,'review');assert.equal(captureCalls,0);assert.equal(ledger,0);assert.equal(eventIds.size,1);
 const request=(action)=>new Request('https://www.lucberdigital.com/api/admin/paypal/prueba/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,event_id:'EVENTDENIED123'})});
 fresh();let inspect=await server.paypalTest(request('inspect-rejection'));assert.equal(inspect.status,200);assert.equal((await inspect.json()).received,false);assert.equal(resendCalls,0);
 let resend=await server.paypalTest(request('resend-rejection'));assert.equal(resend.status,200);assert.equal((await resend.json()).resent,true);assert.equal(resendCalls,1);assert.equal(captureCalls,0);
 eventIds.add('EVENTDENIED123');resend=await server.paypalTest(request('resend-rejection'));assert.equal((await resend.json()).received,true);assert.equal(resendCalls,1);
 fresh();providerEvent.event_type='CHECKOUT.ORDER.APPROVED';assert.equal((await server.paypalTest(request('resend-rejection'))).status,409);assert.equal(resendCalls,0);assert.equal(captureCalls,0);
 fresh();providerOrder={...providerOrder,status:'VOIDED'};await server.reconcilePayPal(row.mode,row.order_id,false);assert.equal(row.state,'terminal');assert.equal(captureCalls,0);
 fresh();providerOrder=withCapture('COMPLETED',{amount:{currency_code:'USD',value:'1.99'}});await server.reconcilePayPal(row.mode,row.order_id,false);assert.equal(row.state,'review');assert.equal(ledger,0);
 fresh();providerOrder.purchase_units[0].payee.merchant_id='WRONGMERCHANT';await assert.rejects(server.reconcilePayPal(row.mode,row.order_id,true));assert.equal(row.state,'review');assert.equal(captureCalls,0);
 fresh();await server.reconcilePayPal(row.mode,row.order_id,false);assert.equal(captureCalls,0);assert.equal(row.state,'open');
 fresh();await server.reconcilePayPal(row.mode,row.order_id,true);await server.paypalWebhook(event('PAYMENT.CAPTURE.REFUNDED','EVENT67890',{id:'TESTREFUND1',supplementary_data:{related_ids:{order_id:row.order_id,capture_id:'TESTCAPTURE1'}}}),row.mode);assert.equal(row.state,'review');
 console.log('PayPal flow: signed/invalid webhooks, replay, sandbox isolation, one live ledger entry, pending, decline without repeated Sandbox capture, compliance restriction without recapture, cancellation, currency/amount/merchant checks, and refunds passed (simulated fixtures).');
})().catch(error=>{console.error(error);process.exitCode=1}).finally(()=>{global.fetch=originalFetch;});
