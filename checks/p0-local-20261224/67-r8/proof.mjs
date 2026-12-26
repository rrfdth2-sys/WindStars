// Compare the narrow validation amendment to the measured B1 and owner fallback.
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
process.umask(0o077);
const sha=b=>createHash('sha256').update(b).digest('hex');
const file=f=>read(new URL(f,import.meta.url)),json=f=>JSON.parse(read(f));
const n=JSON.parse(file('native.json')),m=JSON.parse(file('more.json'));
const strict='87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f';
const fault=['broken','partial'];
function collect(root,dir){
 const stage=json(join(dir,'stage.json')),result={stage,runs:{}};
 function load(base,lane){
   const path=join(base,lane),r=json(join(path,'private.json'));
   assert.equal(sha(read(join(path,'yard.mjs'),'utf8')+read(join(path,'host.ts'),'utf8')),r.test);
   assert.equal(r.state,'PASS_RIDE');assert.equal(r.arm,'B');assert.equal(r.main,m.main);
   assert.equal(r.inputs.manifest,n.stage.web);assert.deepEqual(r.bootstrap.buffers,[true,true]);
   assert.equal(r.source,base===root?n.stage.candidate:strict);
   assert(!r.error&&r.path.noRescueWarp&&r.settlement&&r.ticks===r.path.worldSteps&&r.ticks===r.samples.length);
   assert(r.samples.every((s,i)=>s.tick===i+1&&s.health===100&&s.solves===1&&s.outers===1&&
     s.full-(r.samples[i-1]?.full??1)===s.trees));
   return r;
 }
 const b=load(root,'B1'),owner=load(root,'unknown');
 assert.equal(b.test,n.runs.B1.driver);assert.equal(owner.test,m.guards.unknown.driver);
 for(const name of ['ride',...fault]){
   const r=load(dir,name),ref=name==='ride'?b:owner;
   assert.equal(r.lane67,name);
   for(const k of ['events','path','state67','audit67','dock67','atOpen','negative','firstFallback'])assert.deepEqual(r[k],ref[k],k);
   for(const [i,s] of r.samples.entries()){
     for(const k of ['position','action','animation','ground','air','fly','climb','swim','speed','health',
       'active','fallback','trees','reads'])assert.deepEqual(s[k],ref.samples[i][k],k);
   }
   const segment=r.samples.slice(1378);
   const sum=k=>segment.reduce((a,s)=>a+s[k],0);
   result.runs[name]={driver:r.test,ticks:r.ticks,state:r.state67,contacts:r.audit67.pairHash,
     legacy:r.negative?.legacy??r.events.find(e=>e.s==='ordinary-reload').legacy,
     opened:r.atOpen.active,last:segment.at(-1).active,bypass:r.solver.bypass,first:r.firstFallback??null,
     trees:sum('trees'),reads:sum('reads'),simMeanMs:+(sum('sim')/segment.length).toFixed(4)};
 }
 return result;
}
const pack=process.argv.length===4&&process.argv[2]==='--patch';
assert(pack||[2,5].includes(process.argv.length),'node proof.mjs [--patch NEW_PATCH | ORIGINAL_OUTPUT STRICT_OUTPUT NEW_JSON]');
const r=process.argv.length!==5?JSON.parse(file('proof.json')):collect(resolve(process.argv[2]),resolve(process.argv[3]));
const s=r.stage;
assert.equal(s.base,n.stage.base);assert.equal(s.candidate,strict);
assert.equal(s.patch,sha(file('coach-on-65.patch')));assert.equal(s.proof,sha(file('proof-on-67.patch')));
assert.equal(s.patch,n.stage.patch);assert(s.typecheck&&s.forwardReverseForward&&s.saveCases===30);
assert.deepEqual(s.changed.filter(c=>c.path!=='src/world/p0-coach67.ts'),
 n.stage.changed.filter(c=>c.path!=='src/world/p0-coach67.ts'));
const b=r.runs.ride;
assert(b.state===n.same.state&&b.contacts===n.same.contacts.pairHash&&b.legacy===8&&b.ticks===2444);
assert(!b.bypass&&!b.first&&b.opened===106&&b.last===106&&b.trees===80&&b.reads===61712);
for(const name of fault){
 const f=r.runs[name];assert.deepEqual(f.first,m.guards.unknown.first);
 assert(f.ticks===1388&&f.legacy===8&&f.bypass===10&&f.opened===7784&&f.last===7784);
}
if(process.argv.length===5)write(resolve(process.argv[4]),JSON.stringify(r,null,2)+'\n',{flag:'wx'});
console.log('PASS proof amendment. Normal dock and both malformed witness fallbacks');

// Produce one directly applicable patch without any private files or dependencies.
const lines=file('coach-on-65.patch').toString().split('\n'),idx=lines.indexOf('@@ -0,0 +1,155 @@');
assert(idx>0&&lines[idx-1]==='+++ b/src/world/p0-coach67.ts');
const delta=file('proof-on-67.patch').toString().trimEnd().split('\n');
assert.equal(delta[3],'@@ -29,15 +29,22 @@');
// The final common blank line is part of this exact hunk.
const hunk=file('proof-on-67.patch').toString().split('\n').slice(4,-1);
const part=omit=>hunk.filter(l=>l[0]!==omit).map(l=>'+'+l.slice(1));
assert.deepEqual(lines.slice(idx+29,idx+44),part('+'));
assert.equal(part('-').length,22);lines.splice(idx+29,15,...part('-'));
lines[idx]='@@ -0,0 +1,162 @@';
const patch=lines.join('\n');
assert.equal(sha(patch),'bb78742aa9aa0ce8288de63d4ec8e1f19a8e977f411d57f71f2da787bc70cc8f');
if(pack)write(resolve(process.argv[3]),patch,{flag:'wx'});
console.log('Portable patch SHA256',sha(patch));
