// Reconcile the original asynchronous Delta failure and deterministic seat
// observations in Echo (control) and Foxtrot (camera only). A different
// speed, player origin, local service or saved region invalidates the pair.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';

const [base,dest,control,candidate,...rejected]=process.argv.slice(2);
assert(candidate,'node tools/u01-sight-receipt.mjs TEST_ROOT OUTPUT E_TRACE F_TRACE [FAILED_TRACES...]');
const sha=p=>createHash('sha256').update(read(p)).digest('hex');
const json=p=>JSON.parse(read(p)), raw=name=>json(join(base,name+'.json'));
const e=json('checks/u01/scope-e.json'),f=raw('web-f.scope'),b=raw('web-f.receipt');
const fault=join(base,'d1-jade-south','jade-south-active.png'),legacy=raw('d1-jade-south/receipt');
assert.equal(legacy.source.canonicalSHA256,json('checks/u01/scope-d.json').web.sha256);
assert.equal(sha(fault),'4d7c8bcdfa49ca62d0492465b92b38d216a767b8fc3f412dfbc1816f35efe6b1');
for(const k of ['district','unmodifiedPublicFiles','sceneryGLB','S6B','village','newLogicalAssets','railway'])
 assert.deepEqual(e[k],f[k],k);
assert.deepEqual(b.result,f.web);
assert.equal(b.source.riderSight,'seat-geometry-v1');
const guards=raw('guards-f'),geometry=raw('sight-l1-f');
assert(guards.recovered&&guards.negative.length===21);
assert.equal(geometry.tree.glb,f.sceneryGLB);
assert(geometry.hitSamples>0&&geometry.after===0&&geometry.witness.hits>0&&geometry.witness.unresolved===0);
const id='m02.jade-south',harness=sha('tests/m02-world-ride.mjs');
const traces=[[control,'base',e],[candidate,'fixed',f]].map(([dir,mode,scope])=>{
 const file=join(dir,'receipt.json'),q=json(file),s=q.source;
 assert.equal(q.result,'PASS joint production touch jade-south');
 assert.equal(s.canonicalSHA256,scope.web.sha256);assert.equal(s.web,scope.railHarnessOrderedSHA);
 assert.equal(s.harness,harness);assert.equal(s.localService,id);assert.equal(s.terrain,f.district);
 assert.equal(s.scenery,scope.village.E09.overlay);
 assert(q.saveIsolation.startsWith('PASS original v2 slots unchanged'));
 assert.equal(q.saveIdentity.region,'windstars.base.network.jade-valley');assert.equal(q.saveIdentity.layer,'L0');
 assert.equal(q.faults.length,0);assert(q.motionSamples>0&&q.walkTouchSamples>0);
 const [start,move,atlas,cancel]=q.events;
 assert(start.ground&&start.collider&&start.phase==='walk');
 assert(move.active===id&&move.v>0&&move.target===id+'.east'&&move.actualFixedMotion[0]>0);
 assert.equal(atlas.actual,'10/21/4');assert.deepEqual(atlas.owners,[id]);assert.equal(atlas.idle.length,4);
 assert(cancel.active===id&&!cancel.target&&!cancel.v&&cancel.s>11);
 assert.equal(q.sight.mode,mode);
 const [foot,seat,clear]=q.sight.observations;
 assert.equal(foot.view,null);assert.equal(foot.phase,'walk');assert.equal(seat.phase,'ride');
 assert.equal(seat.s,3.6);assert.equal(seat.v,0);assert(clear.v>0&&clear.s>11.3);
 if(mode==='fixed'){
   assert(seat.view.hits>0&&!seat.view.blocked&&seat.view.rangeM<seat.view.baseM-.25);
   assert(clear.view.hits===0&&Math.abs(clear.view.baseM-clear.view.rangeM)<.025);
 }else assert(seat.view===null&&clear.view===null);
 for(const name of ['sight-foot','sight-seat','sight-clear','jade-south-active','jade-south-atlas'])
    assert.equal(sha(join(dir,name+'.png')),q.snapshots[name]);
 return {mode,source:s,receiptSHA:sha(file),renderer:q.renderer,client:q.client,
   walkingSamples:q.walkTouchSamples,motionSamples:q.motionSamples,observation:q.sight.observations,
   movingS:move.s,cancelS:cancel.s,otherIdle:atlas.idle,layer:atlas.actual,
   save:q.saveIsolation,savedRegion:q.saveIdentity.region,snapshots:q.snapshots};
});
for(const i of [0,1]){
 const a=traces[0].observation[i],z=traces[1].observation[i];
 assert.deepEqual(a.p,z.p);assert.deepEqual(a.cart,z.cart);
}
const proof={schema:'windstars.u01.seated-sight/1',status:'PASS scoped Jade visual correction and touch smoke',
 baseline:'8a968720494b3b92753459b4e4a50a7cdf8bd2fe',source:'234b9dc59b88befce09c1df23ac5657ecd13f4ed',
 original:{build:legacy.source.canonicalSHA256,sha:sha(fault),precedingMotionS:legacy.events[1].s,
  caveat:'D asynchronous frame after the sample; moving-frame visual defect preserved. Not the static A/B pose.'},
 guards,geometry,builder:b,scopeSHA:sha(join(base,'web-f.scope.json')),baseWeb:e.web,
 deltaBytes:f.web.bytes-e.web.bytes,serviceCount:f.railway.services,layerCounts:f.railway.layers,
 visualCheck:'Same stationary seat: control foliage occupies most of the upper-right view. F reveals the rider, opposite bank, sign and trees while leaving leaves at the frame edge. Same foot pose: unchanged framing; independent weather/animation, not byte-identical frames.',
 traces,negative:rejected.map(dir=>{const p=join(dir,'receipt.json'),q=json(p);assert(!q.result.startsWith('PASS'));
  return {receiptSHA:sha(p),source:q.source,reason:String(q.error||q.result).split('\n')[0]};}),
 scope:'E/F cold boots with a v2 fixture, same on-foot and stationary seated positions; later moving frames only test recovery. No shader/wind or whole-route occlusion guarantee. No release, hardware or throughput claim.',
 android:'NOT RUN',release:'HOLD',signing:'NOT RUN'};
write(dest,JSON.stringify(proof,null,2)+'\n',{flag:'wx',mode:0o600});
