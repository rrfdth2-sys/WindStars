// Run only on the public records. Each test mutates its own temporary copy.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdtempSync,mkdirSync,copyFileSync,symlinkSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
process.umask(0o077);
const ref=dirname(fileURLToPath(import.meta.url));
const root=mkdtempSync(join(tmpdir(),'ws66-verify-'));
const sha=data=>createHash('sha256').update(data).digest('hex');
let i=0;
function run(test,script,file,change,update){
 const dir=join(root,String(++i));mkdirSync(dir);mkdirSync(join(dir,'raw'));
 for(const folder of ['','raw'])for(const name of readdirSync(join(ref,folder))){
   const key=join(folder,name);if(key==='raw'||key===file||key===update?.meta)continue;
   const src=join(ref,key),dest=join(dir,key);
   if(key===script)copyFileSync(src,dest);else symlinkSync(src,dest);
 }
 const get=k=>read(join(ref,k),'utf8');
 if(file){
   const initial=get(file),value=change(initial);assert.notEqual(initial,value);
   write(join(dir,file),value,{flag:'wx'});
   if(update){
     const x=JSON.parse(get(update.meta));update.set(x,sha(value));write(join(dir,update.meta),JSON.stringify(x),{flag:'wx'});
   }
 }
 const r=spawnSync(process.execPath,[join(dir,script)],{encoding:'utf8'});
 if(!file)assert.equal(r.status,0,r.stderr);
 else assert(r.status===1&&r.stderr.includes('AssertionError')&&r.stderr.includes(script),r.stderr);
 console.log(file?'rejected':'accepted',test);
}
const json=f=>s=>{const x=JSON.parse(s);f(x);return JSON.stringify(x)};
const csv=(tick,key,val)=>s=>{const lines=s.split('\n'),j=lines[0].split(',').indexOf(key),row=lines[tick].split(',');
 assert(j>=0&&row[j]!==String(val));row[j]=String(val);lines[tick]=row.join(',');return lines.join('\n')};
const revised=(meta,set)=>({meta,set});
const raw=k=>revised('boundaries.json',(x,h)=>{x.results[k].sha256=h});
const step=k=>revised('native.json',(x,h)=>{x[k].sha256=h});
const a='verify.mjs',b='boundaries.mjs';
run('unmodified ABBA',a);run('unmodified boundaries',b);
run('wrong base',a,'build-on.json',json(x=>{x.baseCommit='0'.repeat(40)}));
run('six-step clock changed',a,'native.json',json(x=>{x['2-grass-B2'].dt=1/50}));
run('one read missing',a,'raw/2-grass-B2.csv',csv(43,'reads',58),step('2-grass-B2'));
run('pose changed',a,'raw/3-lower-A1.csv',csv(98,'pose','0'.repeat(24)),step('3-lower-A1'));
run('fault scan skipped',b,'raw/fault-B.csv',csv(25,'n',0),raw('fault-B'));
run('blocked request not measured',b,'raw/guard-B.csv',csv(135,'n',0),raw('guard-B'));
run('door open on stop',b,'boundaries.json',json(x=>{x.results['brake-B'].emergency.door=true}));
run('unequal keys',b,'raw/planner.csv',csv(31,'collectCount',0),raw('planner'));
run('one triangle removed',b,'q2-prefix.json',json(x=>{x.rows[10].tri--}),
  revised('boundaries.json',(x,h)=>{x.prefix=h}));
