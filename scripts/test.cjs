// One repeatable local/CI test command; no production credentials required.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process'),ts=require('typescript');
const output=fs.mkdtempSync(path.join(os.tmpdir(),'lucber-qa-'));
try{
 for(const name of ['paypal-api','currency'])fs.writeFileSync(path.join(output,name+'.js'),ts.transpileModule(fs.readFileSync(path.join(__dirname,'../lib',name+'.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText);
 const files=fs.readdirSync(path.join(__dirname,'../tests')).filter(f=>f.endsWith('.test.cjs')).map(f=>path.join(__dirname,'../tests',f));
 const result=cp.spawnSync(process.execPath,['--test',...files],{stdio:'inherit',env:{...process.env,PP_QA_BUILD:output}});
 process.exitCode=result.status??1;
}finally{fs.rmSync(output,{recursive:true,force:true});}
