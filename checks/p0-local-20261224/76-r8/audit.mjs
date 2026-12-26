// Offline evidence audit. Node standard library only. Does not start a game.
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {nativeStats,sum,webStats} from './stats.mjs';
const bytes=f=>read(new URL(f,import.meta.url)),json=f=>JSON.parse(bytes(f));
const n=json('native.json'),w=json('web.json'),d=json('diagnostics.json'),first=json('first-pair.json');
assert.equal(createHash('sha256').update(bytes('occupancy-on-69.patch')).digest('hex'),n.on.patch);
assert.equal(n.on.patch,'fb6c9e1dd4db6d0b587b8cf86257dba850dc3c5ab68e2cf5d10941de67aced4a');
assert.deepEqual(n.on,first.verifiedBuild);assert.equal(n.on.baseCommit,'f9ce431b961a466cb44cfa655973a391966fcc55');
assert(n.on.on76&&!n.on.on72&&n.on.flags===35&&n.on.sameFixed===70&&n.on.sourceCount===849);
assert(n.off.flags===34&&n.off.completeRollback&&n.off.sameWebBytesByName===100&&n.off.buildSource===n.on.restoredSHA);
assert(n.scopeChecks===30&&n.invalidEntries===6&&n.stage.release==='HOLD'&&n.on.manifest.sha256===n.stage.build);
assert([n,w,d,first].every(x=>x.status==='HOLD'));
const seq=bytes('native.csv').toString().trim().split('\n').slice(1).map(x=>x.split(',').map(Number));
assert(seq.length===630&&seq.every((x,i)=>x[0]===i+717&&x[1]>=x[2]&&x[3]===1&&x[4]===1&&x.length===13&&x.every(Number.isSafeInteger)));
assert.deepEqual(nativeStats(seq),n.recap);
assert.deepEqual(n.runs.map(x=>x.id),['A1','B1','B2','A2']);
for(const [i,r] of n.runs.entries()){
 const a=r.windows.recall,t=n.recap.perRun[i];
 assert.equal(a.reads,i===0||i===3?479945:458603);
 for(const k of ['reads','steps','trees','cpuMs','wallMs'])assert.deepEqual(t[k],a[k]);
 assert.equal(r.ticks,1932);assert.equal(r.state,n.runs[0].state);assert.equal(r.route,n.runs[0].route);
 assert.deepEqual(r.contact,n.runs[0].contact);assert(r.contact.checks===3776&&r.contact.penetrations===0&&r.contact.ungrounded===0);
 assert.equal(r.legacy,8);assert.deepEqual(r.buffers,[true,true]);
 assert(r.stopBefore>1&&r.stopAfter===0&&r.stopM===0&&r.hold==='user-stop'&&r.gateChecks===288&&r.newGate===1&&r.peakGap===0);
 assert(r.fallback==='new-attachment'&&r.windows.steady.trees===192&&r.windows.steady.reads===173678&&r.checks.heads===27732&&r.checks.body===4622);
}
const [a,b]=d.calls;assert.equal(a.signature,b.signature);assert.equal(a.occupiedOrder,b.occupiedOrder);
assert.equal(a.ticks,691);assert.equal(a.logical,506886);assert.equal(a.hits,228972);assert.deepEqual(a.counts,b.counts);
for(const x of [a,b]){
 assert.equal(x.logical,sum(Object.values(x.worldByKind).map(z=>z.reads)));
 assert.equal(x.world,sum(Object.values(x.worldByKind).map(z=>z.world)));
 assert.equal(x.hits,sum(Object.values(x.worldByKind).map(z=>z.hit)));
 assert.equal(x.contactHash,n.runs[0].contact.pairHash);assert.equal(x.otherPipelineReads,2);
}
assert.equal(a.world-b.world,21538);assert.equal(b.direct.broadTests+b.direct.fineTests,35012);
assert.equal(b.direct.ties,383);assert.equal(b.worldByKind['east/fine'].world,383);
assert(d.topology.total===21793&&d.topology.map===3406&&d.roster.length===3&&d.roster.every(x=>x.enabled&&!x.sensor&&x.parts===1));
const f=d.forcing;
for(const x of [...f.counts,...f.leaf,...f.stacks,f.flow])assert.equal(sum(Object.values(x)),630);
assert.deepEqual(f.flow,{'prepare -> carrierOccupancy':92,'prepare -> carrierRail':234,'prepare -> prepare':130,
 'tail -> tail':6,'feet -> feet':30,'prepare -> platform':37,'prepare -> dispatchOccupancy':8,'platform -> platform':93});
for(const k in d.samples[0])for(const field of ['changed','points'])assert.deepEqual(d.samples[0][k][field],d.samples[1][k][field]);
assert(f.postWindowTests.length===4&&f.postWindowTests.every(e=>e.active===7784&&e.original&&e.buffers.every(Boolean)));
assert.deepEqual(d.hazard.map(r=>r.variant),['A','B']);assert.equal(d.hazard[0].route,d.hazard[1].route);
for(const e of d.hazard){
 assert(e.arm==='emergency'&&e.at===965&&e.emergencyAt===966&&e.haltAt===967&&e.readback===e.speed&&e.speed>2&&e.v===0);
 assert(e.bodiesStill&&e.advance===0&&e.permitDelta===0&&e.held===9&&e.receiver&&!e.door&&e.legacy===8);
 assert(e.details.occupants===2&&e.details.rejected&&e.details.externalHit&&e.details.localRejected&&e.reason==='route-blocked-or-storage-full');
}
assert.deepEqual(d.hazard[1].details.checks,{fourthVehicle:true,intrusion:true,identity:true,roster:true});
assert.deepEqual(w.runs.map(x=>x.arm),['A','B','B','A']);
for(const r of w.runs){
 assert.deepEqual(webStats(r.rows),r.metrics);assert.equal(r.route,w.runs[0].route);
 assert(r.rows.length===24&&r.rows.every(z=>z[0]===6&&z[1]===6&&z[2]===6&&z[4]>0&&z[5]>0&&z[9]>0&&z[10]>0));
 assert(r.fresh&&r.offline&&r.legacy===8&&r.buffers===2&&!r.errors);
 assert.equal(r.metrics.reads,r.arm==='A'?96803:92432);assert.equal(r.web,(r.arm==='A'?n.off:n.on).manifest.sha256);
}
for(const p of w.pooled)assert.deepEqual(p,{arm:p.arm,...webStats(w.runs.filter(r=>r.arm===p.arm).flatMap(r=>r.rows))});
const c=w.controls;
assert(c.arrivalSteps===696&&c.arrivalSpeed===0&&c.insideRefusal&&c.walk.every(m=>m.ground&&m.cabin));
assert(c.stopM===0&&c.stopSpeed===0&&c.heldFrames>=6&&c.doorLocked&&c.seatRetained&&c.gateDelta===1&&c.peakGap===0);
assert(c.activeBefore===106&&c.activeAfter===7784&&c.wheelChecks===27732&&c.bodyChecks===4622&&w.steady.trees===192);
assert.deepEqual(w.prior69.original,{steps:630,reads:487085,trees:631});assert.deepEqual(w.prior69.current,{steps:630,reads:465743,trees:631});
console.log('HOLD • 630 / 630 native trees, 144 / 144 Web trees, unchanged state, contacts, locks and hazard response');
