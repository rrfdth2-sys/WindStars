// Test public verifiers on corrupted in-memory inputs. Files stay read-only.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {syncBuiltinESMExports} from 'node:module';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
const tests=[
 ['verify','build-on.json',x=>x.baseCommit='wrong'],
 ['verify','build-on.json',x=>x.flags--],
 ['verify','native.json',x=>x['2-grass-B1'].guard.dynamics--],
 ['verify','native.json',x=>x['3-lower-A2'].dt=1/59],
 ['verify','raw/1-grass-B1.csv',s=>s.replace('\n1,','\n1,0')],
 ['verify','raw/grass-states.csv',s=>s.replace(/[a-f0-9]{24}\n/,'ffffffffffffffffffffffff\n')],
 ['audit','audit.json',x=>x.proof.pair.B.proof.indexHash='wrong'],
 ['audit','audit.json',x=>x.under.pair.A.proof.saveHash='wrong'],
 ['audit','audit.json',x=>x.cross.event.halos[1]=false],
 ['audit','audit.json',x=>x.shape.event.onReturn=106],
 ['audit','audit.json',x=>x.guard.event.revoked=0],
 ['audit','audit.json',x=>x.fault.first.tick++],
 ['gc','gc.json',x=>x.B1.profileRows.pop()],
 ['gc','gc-summary.json',x=>x.diff=99],
 ['entry','q2-prefix.json',x=>x.rows[10].draw--],
 ['entry','entry.json',x=>x.reference.rows[3].reads--],
 ['entry','stage.json',x=>x.unchangedRuntime--]
];
if(process.argv.length===2){
 for(const name of new Set(tests.map(t=>t[0]))){
  const pass=spawnSync(process.execPath,[join(import.meta.dirname,name+'.mjs')],{encoding:'utf8'});
  assert.equal(pass.status,0,pass.stderr);assert(pass.stdout.includes('PASS'));
 }
 for(const [i,[name,file]] of tests.entries()){
  const run=spawnSync(process.execPath,[import.meta.filename,String(i)],{encoding:'utf8'});
  assert.equal(run.status,0,name+' '+file+' '+run.stderr);
  assert.equal(run.stdout.trim(),'REJECT '+i);
 }
 console.log('PASS 4 clean verifiers and '+tests.length+' rejected mutations');
}else{
 const i=Number(process.argv.pop()),[name,file,edit]=tests[i];
 const path=join(import.meta.dirname,file),read=fs.readFileSync;
 const original=read(path,'utf8');
 let modified;
 if(file.endsWith('.json')){
  const obj=JSON.parse(original);edit(obj);modified=JSON.stringify(obj,null,1)+'\n';
 }else modified=edit(original);
 assert.notEqual(modified,original);
 let intercepted=false;
 fs.readFileSync=(p,...args)=>{
  if(p!==path)return read(p,...args);
  intercepted=true;return modified;
 };
 syncBuiltinESMExports();
 await assert.rejects(import('./'+name+'.mjs'),err=>intercepted&&err.code==='ERR_ASSERTION');
 console.log('REJECT '+i);
}
