// Read-only checks on the committed M03 receipts. Does not simulate gameplay.
import {readFileSync as read} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const url=p=>new URL(p,import.meta.url),raw=p=>read(url(p));
const receipt=p=>JSON.parse(raw(p+'.json')),sha=p=>createHash('sha256').update(raw(p)).digest('hex');
const replay=receipt('replay'),build=receipt('build'),cases=receipt('gates');
assert.equal(replay.archive,receipt('provenance').archive);
assert.equal(replay.patch,sha('runtime.patch'));assert.equal(replay.replay,'exact');
assert.equal(replay.reverseFilesRestored,replay.sourceFiles);
assert.deepEqual(replay.after,build.sources);assert.equal(cases[0].sha256,build.sources['src/main.ts']);
for(const {calls} of cases){
  assert.deepEqual(calls.enabled,['pair']);assert.deepEqual(calls.both,['pair']);
  for(const key of ['clear','off','malformed','public','unsealed','nonunified','android','legacyRiver','notACopy'])
    assert(!calls[key].includes('pair'));
}
for(const mode of ['off','zero'])assert.deepEqual(build.builds.clean,build.builds[mode]);
const primary=receipt('joint-on'),joint=receipt('joint-parity'),all=receipt('native-parity'),geo=receipt('geometry');
const {silver,tide}=all.pairs;
for(const [id,v,tag]of [['silver',silver,'silver'],['s12',tide,'tide']]){
  const f='native-'+id,q=receipt(f);
  assert.equal(v.on,sha(f+'.json'));assert.equal(q.trace,v.trace);
  assert(q.sameCollider&&q.walk.rail.nearest.gap<.8&&q.stops.every(t=>t.ground&&t.stand));
  assert.equal(receipt('support-'+tag).source,q.trace);
}
assert(joint.strict==='HOLD'&&Object.values(joint.pairs).every(q=>q.byteEqual));
assert.equal(joint.rawStepEquality,joint.cross.feedback.equal);
assert.equal(joint.cross.strict.exit,joint.rawStepEquality?0:1);
assert.equal(joint.pairs.fixed.controls,joint.controls);assert(joint.cross.sameInput.sameControls);
assert.equal(joint.pairs.single.trace,silver.trace);assert.equal(joint.pairs.joint.trace,primary.trace);
assert.equal(joint.on,sha('joint-on.json'));assert.equal(joint.single,silver.on);
assert.equal(primary.trace,joint.trace);assert.equal(geo.trace,silver.trace);
assert.deepEqual(primary.start,primary.end);assert.deepEqual(primary.start,primary.reseated);
assert.deepEqual(joint.atStart,primary.start);assert.deepEqual(joint.atEnd,primary.end);
assert.deepEqual(primary.markers.map(m=>m[0]),['silver','moon','moon','silver']);
assert.equal(primary.births.length,2);for(const b of primary.births)assert.deepEqual(b.before,b.after);
assert(primary.sameCollider&&!primary.air.length&&!primary.faults.length);
assert.equal(primary.roster.length,3);assert(primary.roster.every(v=>v[2]===0&&v[3]===0));
assert.deepEqual(geo.before,geo.after);assert(!geo.pavilion.original.stand&&geo.pavilion.reroute.every(d=>d.stand));
const alt=receipt('steering');assert.deepEqual(alt.map(q=>q.heldSteps),[6,12,18,24]);
assert(alt.every(q=>!q.air&&!q.wall&&!q.swim&&!q.climb&&q.minimumPavilionXZ>1));
const crest=receipt('s12-contact');
assert.equal(crest.trace,tide.trace);assert.equal(tide.air,crest.windows.reduce((s,w)=>s+w.fixedSteps,0));
assert(tide.air>0&&all.legacy.decision==='HOLD'&&all.gates.release==='HOLD');
const strict=receipt('strict-exit'),r=spawnSync(process.execPath,[fileURLToPath(url('strict.mjs'))],{encoding:'utf8'});
assert.equal(strict.exit,1);assert.equal(r.status,strict.exit);assert.equal(r.signal,null);
assert.deepEqual(r.stderr.trim().split('\n'),strict.messages);
for(const file of ['s12-web-hold','pavilion-hold','pavilion-web-hold']){
  const fail=receipt(file);assert.equal(fail.status,'HOLD');assert.deepEqual(fail.build,build.builds.on.result);
}
const records=[receipt('web-silver')];
for(const v of records){
  assert.equal(v.status,'RETURNED_TO_SAME_CART');assert.equal(v.release,'HOLD');
  assert.deepEqual(v.build,build.builds.on.result);assert.deepEqual(v.errors,[]);assert(v.verifiedTouch);
  for(const f of ['route.mjs','observer.mjs','web.mjs'])assert.equal(v.scripts[f],sha(f));
  assert.deepEqual(v.stepOrder.map(t=>t[1][1].rev),[1,2,3]);
  assert.deepEqual(v.stepOrder[0][1][1].p,v.stepOrder[2][1][1].p);
  assert.deepEqual(v.extra.locks.stable,[true,false,true,false,10,2,false,3]);
  assert.equal(v.extra.locks.through,v.totalFrames);assert(v.extra.locks.frames>=v.stats.samples);
  assert(v.legacy.length===2&&v.legacy.every(k=>k.oldCount===7&&k.unchanged));
}
for(const label of ['silver','moon','overlook','silver-return']){
  const q=records[0].images[label];assert(q.samePose&&q.change.changed>0&&q.main[0]>0);
}
const near=records[0].extra.visualStandOff;
assert.equal(near.thresholdM,1);assert.equal(near.status,'HOLD');assert.equal(near.expectedExit,1);
assert.deepEqual(near.misses.map(q=>q.frame),[252,253]);assert(near.misses.every(q=>q.gap>0&&q.gap<=1&&q.grounded));
const side=receipt('s12-web-hold');
assert(!records[0].observeSettling&&side.status==='HOLD'&&side.exit===1&&!side.reboardObserved);
assert(side.side.min<.8&&side.side.frames===side.side.grounded&&side.actorCapsuleKept);
const viewer=receipt('proof-qa');assert(viewer.screens.length===3);
assert(viewer.screens.every(q=>q.allToggles&&q.noRemoteRequests&&q.allDecoded&&q.pairs===4));
console.log({scope:'Committed summaries only. No replay of private inputs or WebGL frames.',
  metres:primary.walk.metres,steps:primary.ticks,webMetres:records[0].stats.metres,s12WebSideOnly:side.side.metres,
  visualStandOff:near.status,strictExit:r.status,exactCrossHostExit:joint.cross.strict.exit,release:all.gates.release,viewer:viewer.sha256});
