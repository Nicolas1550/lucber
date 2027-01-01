const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const input=fs.readFileSync(path.join(__dirname,'../lib/admin-workspace.ts'),'utf8');
const js=ts.transpileModule(input,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const mod={exports:{}};new Function('module','exports',js)(mod,mod.exports);
const {taskStorage,noteInput,noteRevision}=mod.exports;
test('review preserves legacy task status and clears review on later moves',()=>{
 assert.deepEqual(taskStorage('review'),{status:'doing',inReview:true});
 for(const status of ['todo','doing','done','archived'])assert.deepEqual(taskStorage(status),{status,inReview:false});
 assert.equal(taskStorage('invalid'),null);assert.equal(taskStorage({}),null);
});
test('note validation enforces limits, visibility and colors',()=>{
 const base={title:'  Idea  ',body:'  Texto  ',visibility:'private',color:'blue',pinned:false};
 assert.deepEqual(noteInput(base),{title:'Idea',body:'Texto',visibility:'private',color:'blue',pinned:false});
 for(const patch of [{title:'x'},{title:'x'.repeat(151)},{body:'x'.repeat(5001)},{visibility:'public'},{color:'red'},{pinned:'true'},{body:12}])assert.equal(noteInput({...base,...patch}),null);
});
test('note revisions reject stale malformed or out-of-range values',()=>{
 assert.equal(noteRevision(1),true);
 for(const v of ['1',0,-1,1.5,2147483647,null])assert.equal(noteRevision(v),false);
});
