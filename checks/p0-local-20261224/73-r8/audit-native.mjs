// Public-data check only. Reject altered counts and any attempt to relabel the run.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
const load=name=>read(new URL(name,import.meta.url));
const data=JSON.parse(load('native-ABBA.json')),profile=JSON.parse(load('profile.json'));
const patch=load('east-on-69.patch'),sha=createHash('sha256').update(patch).digest('hex');
assert.equal(sha,'c3904bd01fd24ad46bdc13a6787bc4d4cd4cf2c4d56429920436a5082ec9dcb4');
assert.equal(patch.toString().match(/^diff --git/gm)?.length,1);
const near=(a,b)=>assert(Math.abs(a-b)<.0011,JSON.stringify([a,b]));
function checkSummary(s,a){
 const col=i=>a.map(r=>r[i]),sum=i=>col(i).reduce((x,y)=>x+y,0);
 assert.equal(s.steps,a.length);assert.equal(s.solves,a.length);
 assert.equal(s.trees,sum(5));assert.equal(s.reads,sum(4));
 assert(a.every(x=>x.length===6&&x.every(Number.isSafeInteger)&&x[0]>=x[1]&&x[1]>0&&x[2]>0&&x[3]>0&&x[4]>0&&x[5]===1));
 for(const [i,key] of ['sim','query','rapier','tree'].entries())near(s[key],sum(i)/a.length/1000);
 for(const [i,key] of ['p95','query95','rapier95'].entries())near(s[key],col(i).sort((x,y)=>x-y)[Math.ceil(a.length*.95)-1]/1000);
}
function verify(d,p){
 assert(d.status==='HOLD'&&p.status==='HOLD');assert.equal(d.on.patch,sha);
 assert.equal(d.on.baseCommit,'f9ce431b961a466cb44cfa655973a391966fcc55');
 assert(d.on.on73&&!d.on.on72&&d.on.on67&&d.on.sameFixed===70&&d.on.flags===35&&d.on.sourceCount===849&&d.on.unchangedInputs);
 assert(d.inverse.flags===34&&d.inverse.sameWebBytesByName===100&&d.inverse.completeRollback&&d.inverse.forwardAndInverse);
 assert.equal(d.inverse.manifest.sha256,'809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a');
 assert.equal(d.on.manifest.sha256,'80ab2cd8adcdf589d87e90eb47d1b5bea1ad46400072d5609b9a347330fd4922');
 assert.equal(d.on.manifest.sha256,d.launcher.build);assert.equal(d.launcher.release,'HOLD');
 assert.deepEqual(d.runs.map(r=>r.id),['A1','B1','B2','A2']);
 const a=d.runs[0];
 assert.equal(a.state,'4529f8d2103c8f1be0a03e1aebd67abe8be1ffee952c91e68f04bd7147ecb2a1');
 for(const r of d.runs){
   const b=r.id[0]==='B';
   assert.equal(r.source,b?d.on.buildSource:d.inverse.buildSource);
   assert(r.keys===8&&r.ticks===1932&&r.activeBefore===106&&r.activeAfter===7784&&r.reason==='new-attachment');
   assert(r.gateChecks===288&&r.peakSeatGap===0&&r.doorAttachments===1&&r.contactChecks===3776&&!r.penetrations);
   assert(r.hold==='user-stop'&&r.speedBefore>1&&r.firstStopV===0&&r.stopDelta===0&&r.brake.steps===30&&r.brake.solves===30);
   assert.deepEqual(r.buffers,[true,true]);assert.deepEqual(r.checks,{heads:27732,body:4622});
   for(const k of ['state','route','contactDigest','why'])assert.deepEqual(r[k],a[k]);
   assert(r.recall.steps===630&&r.recall.solves===630&&r.recall.trees===630&&r.recall.reads===479945);
   assert(r.steady.steps===192&&r.steady.reads===(b?130408:173678)&&r.steady.trees===192);
   assert(r.outbound.reads===(b?181890:259552)&&r.outbound.trees===260);
   checkSummary(r.steady,r.series);
 }
 for(const arm of ['A','B']){
   const x=d.runs.filter(r=>r.id[0]===arm);checkSummary(d.pooled[arm].steady,x.flatMap(r=>r.series));
   for(const key of ['recall','outbound','brake'])for(const k of ['sim','rapier','query','tree'])
    near(d.pooled[arm][key][k],(x[0][key][k]+x[1][key][k])/2);
 }
 const repeat=p.frames.find(r=>r.tick===1860).rows['intersectionWithShape/grant/fine'];
 assert(repeat.n===644&&repeat.repeated===598&&repeat.different===0);
 assert.equal(p.frames.length,11);
 for(const x of p.frames){
  assert.equal(x.trees,1);
  assert.equal(x.trigger,x.tick<1352?'intersectionWithShape occupied':x.tick===1352?'recall/safeFloor':'post-solve');
  assert.equal(x.reads,Object.values(x.rows).reduce((n,r)=>n+r.n,0));
 }
}
verify(data,profile);
const negatives=[
 d=>d.status='PASS',d=>d.runs.reverse(),d=>d.runs[1].series[0][4]++,d=>d.runs[0].checks.heads--,
 d=>d.runs[1].checks.body--,d=>d.runs[2].firstStopV=.01,d=>d.runs[3].stopDelta=.01,
 d=>d.runs[1].buffers.pop(),d=>d.runs[2].gateChecks--,d=>d.runs[1].keys--,d=>d.runs[1].state='x',
 d=>d.on.on72=true,d=>d.inverse.sameWebBytesByName--,d=>d.pooled.B.steady.p95--,
 (d,p)=>p.frames[0].trigger='post-solve',(d,p)=>p.frames.at(-2).rows['intersectionWithShape/grant/fine'].repeated++
];
for(const bad of negatives){const d=structuredClone(data),p=structuredClone(profile);bad(d,p);assert.throws(()=>verify(d,p));}
console.log('HOLD. Verified 4 native runs, 11 caller samples, reversal and',negatives.length,'corruption checks.');
