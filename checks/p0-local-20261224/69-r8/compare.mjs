// This is a recheck of prior native evidence. The production station run has its own record.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
const file=f=>read(new URL(f,import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const local=f=>JSON.parse(file(f));
const c=process.argv[2]&&resolve(process.argv[2]);
const spec=local('source.json'),pkg=local('package-proof.json'),web=local('web-coach.json');
const on=local('on.json'),off=local('off.json'),gate=local('gate-only.json');
const src='e7e760101cc69290c3f646a91bc1e2a87b6508b70a48a72b2c2396f2835f9e3d';
const strict='87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f';
const base='d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406';
const patch=file('coach-strict-on-65.patch');
assert.equal(patch.length,24545);
assert.equal(sha(patch),'bb78742aa9aa0ce8288de63d4ec8e1f19a8e977f411d57f71f2da787bc70cc8f');
assert.equal(spec.original,src);assert.equal(spec.strict,strict);
assert.equal(spec.manifest,web.recipe);
assert.deepEqual([...patch.toString().matchAll(/^diff --git a\/(\S+) b\/\1$/gm)].map(m=>m[1]),spec.paths.map(p=>p.path));
assert(spec.paths.length===4&&spec.paths.filter(p=>p.before===null).length===1&&spec.paths.every(p=>p.result===p.strict&&p.before!==p.result));
for(const [i,r] of [on,off,gate].entries()){
 assert.equal(r.mode,['on','off','gate-only'][i]);
 assert(r.on62&&r.on63&&r.on67===(i===0)&&r.flags===(i===0?34:33));
 assert(r.forwardAndInverse&&r.restoredSHA===src&&r.strictSHA===strict&&r.patch===sha(patch)&&r.bytes===patch.length);
 assert(r.unchangedInputs&&r.sameFixed===70&&r.manifest.files===100);
 assert.equal(r.buildSource,i===1?src:strict);assert.equal(r.sourceCount,i===1?848:849);
 assert.equal(r.completeRollback,i===1);assert.equal(r.sameWebBytesByName,i===1?100:82);
 assert.equal(r.manifest.bytes,[28063063,28055334,28056130][i]);
}
assert.equal(off.manifest.sha256,base);assert.notEqual(gate.manifest.sha256,base);
assert.deepEqual(on.manifest,web.manifest);
assert.equal(web.source,strict);assert.equal(web.manifest.sha256,pkg.build);assert.equal(web.receipt,pkg.webReceipt);
assert(web.typecheck&&web.scope===30&&web.entry.refusedBeforeRead===6&&web.worldSourceIdentical&&web.buildToolsUnmodified);
assert(web.android==='NOT RUN'&&web.signing==='NOT RUN'&&web.graph===28&&web.owners['p0-warm59']===1);
assert.equal(Object.keys(web.allowList).length,34);
for(const k of ['S43_62','WARM59','COACH_67','FORGE_58','TERRAIN59'])assert.equal(web.allowList['VITE_WS_PRIVATE_P0_'+k],'1');
assert(!Object.keys(web.allowList).some(k=>/COACH_VIEW|_60$|_64$|_66$|_68$/.test(k)));
assert.equal(pkg.tools['dash.mjs'],sha(file('dash.mjs')));assert(pkg.files===129&&pkg.web===100&&pkg.runtime===17);
console.log('PASS exact patch, 3 builds, inverse recovery, static inventory and package metadata');
if(c){
 const refs={'native.json':'ddc0865529ec65286a5e32bed7e1aabc06c8ad4bcb9bb7c62742642fd5371035',
 'more.json':'b92fa8672d2f1be9b8a222dd8437af65ee865185187c0c8ab98a425c866f401e',
 'proof.json':'2d99a7cd5b3f1072466a4fd97bfb143d957ba84f934b327230983a750880e3a0',
 'timing.tsv':'3e89ea2115c938a26e2dc204c9b33e6e1a67274f63489808dc74f2c047da5075'};
 const load=k=>{const b=read(join(c,k));assert.equal(sha(b),refs[k],k);return k.endsWith('.json')?JSON.parse(b):b.toString()};
 const n=load('native.json'),m=load('more.json'),p=load('proof.json'),samples=load('timing.tsv').trim().split('\n').slice(1);
 assert.equal(samples.length,4264);assert.equal(p.stage.candidate,web.source);
 assert.deepEqual(p.stage.changed,spec.paths.map(({path,before,result})=>({path,before,after:result})));
 assert.equal(p.runs.ride.state,n.same.state);assert.equal(p.runs.ride.contacts,n.same.contacts.pairHash);
 assert.equal(p.runs.ride.ticks,2444);assert.equal(p.runs.ride.legacy,8);assert.equal(p.runs.ride.opened,106);
 assert.equal(p.runs.ride.trees,80);assert(!p.runs.ride.first&&!p.runs.ride.bypass);
 assert.equal(n.same.contacts.walk,562);assert.equal(n.same.contacts.checks,8992);assert(!n.same.contacts.penetrations&&!n.same.contacts.ungrounded);
 const recheck={source:'P0-67 native ABBA before validation amendment. No Web timing.',controls:{},strict:p.runs.ride,
  guards:{},walk:n.same.contacts.walk,carriedBySeatController:n.same.contacts.carried,checks:n.same.contacts.checks,penetrations:n.same.contacts.penetrations};
 for(const arm of ['A','B']){
   const v=n.order.filter(k=>k.startsWith(arm)).map(k=>n.runs[k]);
   const avg=f=>+(v.reduce((sum,r)=>sum+f(r),0)/v.length).toFixed(4);
   const t=samples.filter(r=>r[0]===arm).map(r=>r.split('\t').slice(1).map(Number));
   assert.equal(t.length,2132);
   const mean=i=>+(t.reduce((a,b)=>a+b[i],0)/t.length/1000).toFixed(4);
   for(const [i,r] of t.entries()){
     assert.equal(r[0],1379+i%1066);assert.equal(r[6],arm==='A'?7784:r[0]>=2184&&r[0]<=2280?1164:106);
   }
   recheck.controls[arm]={callbackMs:avg(r=>r.deployMs),firstStepMs:avg(r=>r.first.sim.mean),callbackPlusStepMs:avg(r=>r.deployPlusStepMs),
    segmentMeanMs:mean(1),rapierSolverMeanMs:mean(3),trees:t.reduce((a,b)=>a+b[4],0)/2,queryCalls:t.reduce((a,b)=>a+b[5],0)/2};
 }
 for(const [k,x] of Object.entries({...m.guards,broken:p.runs.broken,partial:p.runs.partial})){
   assert.equal(x.first.active,7784);assert.equal(x.legacy,8);
   recheck.guards[k]={tick:x.first.tick,why:x.first.why,active:x.first.active,strict:['broken','partial'].includes(k)};
 }
 assert.equal(recheck.guards.seal.tick,1645);assert.equal(recheck.guards.seal.why,'new-attachment');
 if(process.argv[3])write(resolve(process.argv[3]),JSON.stringify(recheck,null,2)+'\n',{flag:'wx'});
 else assert.deepEqual(recheck,local('native-recheck.json'));
 console.log('PASS pinned 67 summaries and timings',recheck.controls);
}
