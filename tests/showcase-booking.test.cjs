const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ts=require('typescript');
function load(file){const source=ts.transpileModule(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;const m={exports:{}};new Function('module','exports',source)(m,m.exports);return m.exports}
const {bookingQuote,nextDay}=load('lib/showcase-booking.ts');
const {projects}=load('lib/content.ts');
test('quotes lodging by night and unique activities per person',()=>{
 const result=bookingQuote('2027-01-10','2027-01-13',2,'suite',['canoa','canoa','sendero'],'2027-01-01');
 assert.deepEqual(result,{valid:true,nights:3,lodging:585,activities:160,total:745});
 assert.deepEqual(bookingQuote('2027-01-10','2027-01-12',4,'cabin',[]),{valid:true,nights:2,lodging:640,activities:0,total:640});
});
test('rejects past, impossible, reversed, excessive dates and invalid capacities',()=>{
 for(const [a,b,g,s,today] of [['2027-02-30','2027-03-04',2,'suite',''],['2027-01-12','2027-01-12',2,'suite',''],['2027-01-12','2027-01-11',2,'suite',''],['2027-01-01','2027-02-01',2,'suite',''],['2027-01-01','2027-01-08',2,'suite','2027-01-02'],['2027-01-01','2027-01-08',4,'suite',''],['2027-01-01','2027-01-08',0,'cabin','']]){
  assert.equal(bookingQuote(a,b,g,s,[],today).valid,false);
 }
 assert.equal(nextDay('2027-12-31'),'2028-01-01');
 assert.equal(nextDay('2027-02-30'),'');
});
test('portfolio keeps the three existing projects and adds two routable demos',()=>{
 assert.deepEqual(projects.map(p=>p.slug).sort(),['arista','austral','botic','pulso','veta']);
 for(const p of projects){
  assert.ok(fs.existsSync(path.join(__dirname,'..','public',p.image)));
  if(p.demo)assert.ok(fs.existsSync(path.join(__dirname,'..','app',p.href,'page.tsx')));
 }
});
