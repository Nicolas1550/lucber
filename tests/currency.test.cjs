const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
function load(file){
 const code=ts.transpileModule(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const m={exports:{}};
 new Function('require','module','exports',code)(require,m,m.exports);
 return m.exports;
}
const currency=load('lib/currency.ts');
test('USD prices equal ARS divided by P2P rate, without markup even for a legacy quote',()=>{
 const quote={rate:1500,updatedAt:new Date().toISOString(),internationalMarkupPct:25.1};
 assert.equal(currency.internationalUSDCents(39000,quote),2600);
 assert.equal(currency.internationalUSDCents(79000,quote),5267);
 assert.equal(currency.internationalUSDCents(120000,quote),8000);
 assert.match(currency.rateDescription(quote),/sin recargo.*Binance P2P/);
 assert.match(currency.priceFor(39000,'USD',quote),/26,00 USD$/);
 assert.match(currency.priceFor(39000,'ARS',quote),/39\.000 ARS$/);
 assert.match(currency.priceFor(39000,'USD',null),/39\.000 ARS$/);
});
test('exchange uses fresh Binance P2P net bid with no legacy markup configuration',async()=>{
 const {getExchangeRate}=load('lib/exchange-rate.ts');
 const originalFetch=global.fetch;
 const originalMarkup=process.env.INTERNATIONAL_PRICE_MARKUP_PCT;
 const now=Math.floor(Date.now()/1000);
 let data={totalBid:1500,totalAsk:1590,time:now};
 process.env.INTERNATIONAL_PRICE_MARKUP_PCT='25.1';
 try{
  global.fetch=async(url,options)=>{
   assert.equal(url,'https://criptoya.com/api/binancep2p/usdt/ars/100');
   assert.equal(options.next.revalidate,60);
   return {ok:true,json:async()=>data};
  };
  assert.deepEqual(await getExchangeRate(),{rate:1500,updatedAt:new Date(now*1000).toISOString()});
  data={...data,time:now-901};
  await assert.rejects(getExchangeRate(),/exchange_invalid/);
  data={totalBid:0,time:now};
  await assert.rejects(getExchangeRate(),/exchange_invalid/);
 } finally {
  global.fetch=originalFetch;
  if(originalMarkup===undefined)delete process.env.INTERNATIONAL_PRICE_MARKUP_PCT;else process.env.INTERNATIONAL_PRICE_MARKUP_PCT=originalMarkup;
 }
});
