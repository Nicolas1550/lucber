const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
function load(file,mocks={}){
 const source=ts.transpileModule(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,m={exports:{}};
 new Function('require','module','exports',source)(id=>{if(Object.hasOwn(mocks,id))return mocks[id];if(id.startsWith('node:'))return require(id);throw Error('Unexpected import '+id)},m,m.exports);return m.exports;
}
const shared=load('lib/partners-shared.ts'),server=load('lib/partners-server.ts',{'./metrics-server':{},'./portal-server':{},'./portal-shared':{},'./partners-shared':shared,'./commercial-shared':{}});
test('20% commission uses integer cents; normalized contacts cannot duplicate by formatting',()=>{
 assert.equal(shared.commissionCents(12000000,2000),2400000);
 assert.equal(shared.commissionCents(101,2000),20);
 assert.equal(shared.normalizedContact(' QA@Example.INVALID '),'qa@example.invalid');
 assert.equal(shared.normalizedContact('+54 (2964) 123456'),'542964123456');
});
test('partner URLs only allow safe local referral slugs',()=>{
 assert.equal(shared.validPartnerSlug('juan-tiktok'),true);
 assert.equal(shared.partnerSlug('Juán Río Grande'),'juan-rio-grande');
 for(const bad of ['','../admin','https://evil.test','juan?x=y','JUAN','%2F'])assert.equal(shared.validPartnerSlug(bad),false);
 assert.equal(shared.referralSeconds,2592000);
});
test('opaque cookie cannot be supplied by request body and privacy preferences disable it',()=>{
 const tok='a'.repeat(64),url='https://www.lucberdigital.com/api/chat/lead/';
 const make=(headers)=>new Request(url,{headers});
 const h=server.partnerVisitHash(make({cookie:'lucber_partner_visit='+tok}));
 assert.match(h,/^[a-f0-9]{64}$/);assert.notEqual(h,tok);
 assert.equal(server.partnerVisitHash(make({cookie:'lucber_partner_visit=juan-tiktok'})),'');
 for(const headers of [{dnt:'1'},{'sec-gpc':'1'},{cookie:'lucber_partner_visit='+tok+'; lucber_tracking_optout=1'}])
  assert.equal(server.partnerVisitHash(make({...headers,cookie:headers.cookie||'lucber_partner_visit='+tok})),'');
});
test('partner portal scopes queries to verified identity, never submitted partner id',async()=>{
 let user=null,calls=[];const route=load('app/api/partners/route.ts',{
  '@/lib/partners-shared':shared,'@/lib/partners-server':{partnerIdentity:async()=>user,partnerData:async id=>{calls.push(id);return {partners:[],referrals:[],commissions:[]}},createPartnerLink:async id=>{calls.push(id);return {id:'1'}}},
  '@/lib/chat-server':{json:(data,status=200)=>Response.json(data,{status}),readBody:async()=>({action:'link',id:'99',label:'TikTok',channel:'tiktok'}),validOrigin:()=>true}
 });
 assert.equal((await route.GET()).status,401);assert.deepEqual(calls,[]);
 user={id:'7',email:'qa@example.invalid'};
 assert.equal((await route.GET()).status,200);
 assert.equal((await route.POST(new Request('https://example.invalid'))).status,200);assert.deepEqual(calls,['7','7']);
});
test('admin partners rejects unverified access before database interaction',async()=>{
 const route=load('app/api/admin/partners/route.ts',{
  'node:crypto':require('node:crypto'),'@/lib/admin-auth':{adminSession:async()=>null},'@/lib/metrics-server':{database:()=>{throw Error('Unauthorized query')}},
  '@/lib/chat-server':{json:(data,status=200)=>Response.json(data,{status}),validOrigin:()=>true},'@/lib/portal-server':{},'@/lib/portal-shared':{},'@/lib/partners-server':{},'@/lib/partners-shared':shared
 });
 assert.equal((await route.GET()).status,401);assert.equal((await route.POST(new Request('https://example.invalid'))).status,401);
});

test('automatic network kit, campaign slugs and page bounds',()=>{
 assert.deepEqual(Object.keys(shared.partnerChannels),['tiktok','instagram','facebook','youtube','whatsapp','linkedin','other']);
 assert.equal(shared.campaignBase('🎬🎥'),'campana');
 assert.equal(shared.campaignBase('Campaña de enero'),'campana-de-enero');
 assert.equal(shared.campaignBase('a'.repeat(90)).length,40);
 assert.equal(shared.partnerPage('12'),12);
 for (const value of [undefined,null,'0','-2','NaN','10001','2.5'])assert.equal(shared.partnerPage(value),1);
 assert.equal(shared.conversionRate(2,8),25);
 assert.equal(shared.conversionRate(1,0),0);
});
test('admin filter and pagination are validated before querying partner data',async()=>{
 const calls=[];
 const route=load('app/api/admin/partners/route.ts',{
  'node:crypto':require('node:crypto'),'@/lib/admin-auth':{adminSession:async()=>({email:'admin@example.invalid'})},
  '@/lib/metrics-server':{},'@/lib/chat-server':{json:(data,status=200)=>Response.json(data,{status})},
  '@/lib/portal-server':{},'@/lib/portal-shared':{isId:v=>/^[1-9][0-9]{0,15}$/.test(v)},'@/lib/partners-shared':shared,
  '@/lib/partners-server':{partnerData:async(...args)=>{calls.push(args);return {ok:true}}}
 });
 assert.equal((await route.GET(new Request('https://example.invalid?partner=bad'))).status,400);
 assert.deepEqual(calls,[]);
 assert.equal((await route.GET(new Request('https://example.invalid?partner=7&refPage=2&payPage=4'))).status,200);
 assert.deepEqual(calls,[['7',true,2,4]]);
});
