// One repeatable local/CI test command; no production credentials required.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const files=fs.readdirSync(path.join(__dirname,'../tests')).filter(f=>f.endsWith('.test.cjs')).map(f=>path.join(__dirname,'../tests',f));
const result=cp.spawnSync(process.execPath,['--test',...files],{stdio:'inherit'});
process.exitCode=result.status??1;
