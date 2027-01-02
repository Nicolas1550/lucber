const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ts=require('typescript');
function load(file){const src=ts.transpileModule(fs.readFileSync(path.join(__dirname,'..','lib',file+'.ts'),'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;const m={exports:{}};new Function('module','exports','require',src)(m,m.exports,id=>load(id.replace(/^\.\//,'')));return m.exports}
const {architectureEstimate,architectureAreaLabel,demoInventory,roomAvailability,normalizeItinerary}=load('showcase-pro');
test('architecture estimate validates limits and responds to size, style and material',()=>{
 const base=architectureEstimate('Residencia nueva',180,'minimal','madera');
 assert.ok(base.max>base.min);
 assert.ok(architectureEstimate('Residencia nueva',360,'minimal','madera').min>base.min);
 assert.ok(architectureEstimate('Residencia nueva',180,'natural','piedra').min>base.min);
 for(const area of [0,39,1001,NaN,42.3])assert.equal(architectureEstimate('Residencia nueva',area,'minimal','madera'),null);
 assert.equal(architectureAreaLabel(250),'100–250 m²');
});
test('demo room inventory blocks only selected occupied nights, and respects capacity',()=>{
 const today='2027-01-01';
 assert.deepEqual(demoInventory(today,'suite'),['2027-01-13','2027-01-14']);
 assert.equal(roomAvailability(today,'2027-01-10','2027-01-13',2,'suite').available,true);
 assert.equal(roomAvailability(today,'2027-01-13','2027-01-15',2,'suite').available,false);
 assert.equal(roomAvailability(today,'2027-01-13','2027-01-15',2,'loft').available,true);
 assert.equal(roomAvailability(today,'2027-01-10','2027-01-12',3,'suite').reason,'Capacidad insuficiente');
 assert.equal(roomAvailability(today,'2027-01-10','2027-01-12',0,'suite').available,false);
 assert.equal(roomAvailability(today,'2026-12-30','2027-01-04',2,'cabin').available,false);
});
test('itinerary is unique, ordered, and clamped to current nights',()=>{
 const plan=normalizeItinerary(['sendero','canoa','sendero','mirador'],{sendero:10,canoa:0,mirador:2},3);
 assert.deepEqual(plan.map(x=>[x.id,x.day]),[['canoa',1],['mirador',2],['sendero',3]]);
});
