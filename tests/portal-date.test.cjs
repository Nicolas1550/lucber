// Regression for the server-rendered client portal. Neon parses a Postgres timestamptz
// as a Date, while the admin JSON endpoint serializes the same value as a string.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ts=require('typescript');
const {types}=require('@neondatabase/serverless');
const file=path.join(__dirname,'..','lib','portal-shared.ts');
const source=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
const m={exports:{}};
new Function('module','exports',source)(m,m.exports);
const {niceDate}=m.exports;
test('formats the actual timestamp type produced by the Neon driver',()=>{
 const ts=types.getTypeParser(1184)('2027-01-01 03:00:00+00');
 assert.ok(ts instanceof Date);
 assert.equal(niceDate(ts),niceDate('2027-01-01T03:00:00.000Z'));
 assert.notEqual(niceDate(ts),'Sin fecha');
});
test('formats database date text, ISO, and date-only strings consistently',()=>{
 assert.equal(niceDate('2027-01-01 03:00:00+00'),niceDate('2027-01-01'));
 assert.notEqual(niceDate('2027-01-01'),'Sin fecha');
});
test('missing or malformed dates never crash the portal',()=>{
 for(const v of [null,undefined,'','invalid','2027-02-30','2027-13-01',new Date(NaN)])assert.equal(niceDate(v),'Sin fecha');
});
