// Offline audit. Needs only Node 24 and the redacted directory. Does not load private content.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const at=k=>fileURLToPath(new URL('./'+k,import.meta.url));
const get=k=>JSON.parse(readFileSync(at(k+'.json')));
const H=k=>createHash('sha256').update(readFileSync(at(k))).digest('hex');
assert.equal(process.argv.length,2,'node audit.mjs');
for(const k of ['verify','accounting','windows','web','edges']){
 execFileSync(process.execPath,[at(k+'.mjs')],{encoding:'utf8'});
 console.log('PASS',k);
}
const on=get('build-on'),off=get('build-off'),reverse=get('build-reverse');
const stage=get('stage'),stage0=get('stage-off'),offRun=get('check-off'),i=get('inventory');
assert.equal(on.patch,H('grid71.patch'));
assert.equal(off.mode,'off');assert.equal(off.flags,33);
for(const k of ['changes','baseCommit','baseSource','baseWeb','patch','source','workers','typecheck','scope','guarded','roundTrip','hostInputsRechecked','identicalFixed','identicalNonScript','worldSourceIdentical','graph'])
 assert.deepEqual(on[k],off[k],k);
assert.equal(i.worker,on.workers[0].sha256);assert.equal(i.readOnlyLinks,845);
assert.equal(stage.oldWeb,reverse.web.sha256);assert.equal(stage0.oldWeb,stage.oldWeb);
assert.equal(stage0.oldPlay,stage.oldPlay);assert.equal(stage0.web,off.web.sha256);
assert.equal(offRun.web,stage0.web);assert(stage.verified&&stage0.verified);
assert.equal(stage0.profile,'R8-71-OFF');
assert(offRun.offline&&!offRun.workerHook&&!offRun.workerAsset&&offRun.workers===0&&offRun.assets===88);
assert(offRun.steps>=36&&offRun.owned===7784&&offRun.active===106&&offRun.bodies===1414&&offRun.ground);
assert(offRun.halo&&!offRun.fallback&&offRun.quality===2&&offRun.width===1280&&offRun.height===720);
assert.deepEqual(offRun.errors,[]);
const c=get('cases'),f=get('browser-fault'),z=get('proof'),q=get('summary');
assert.equal(c.worker,i.worker);assert.equal(f.worker,c.worker);
assert(c.tests===35&&c.passed.length===35&&c.calls===744&&c.peakOutstanding===1&&c.transfers===497);
assert(f.matched===8&&f.missing&&f.offline&&f.boots===2&&f.starts===2&&f.errors===1&&f.received===2);
assert(f.late===1&&f.failedRows===1&&f.staleRows===1&&f.discarded===2&&f.hits===1&&!f.pending&&f.disabled);
assert.equal(f.engine,offRun.browser);
assert.equal(z.grass.records+z.lower.records,141);
assert.equal(z.grass.handlesCompared+z.lower.handlesCompared,15231);
for(const v of [z.grass,z.lower]){
 assert(/^[a-f0-9]{64}$/.test(v.matchedInputsResultsAndOrder));
 assert(v.hits>0&&v.A.n===v.B.n&&v.A.p50>v.B.p50&&v.A.p95>v.B.p95);
}
const [obstacle,motion]=get('lift-full').checks;
assert(!obstacle.moved&&obstacle.steps===90&&obstacle.stepsRestored===90);
assert(motion.steps===3300&&motion.stepsRestored===3300&&motion.firstMovingStep===99&&motion.firstUpperDock===3179);
for(const s of [obstacle,motion])assert(s.remotePlateEnabledDuringSolve.every(Boolean)&&s.noMotionWithPin&&s.includesSnapshotAndPredicateOrder);
const w=get('web');
assert.equal(w.steps,624);assert.equal(w.clamped,104);
for(const id of ['B1','B2']){
 const t=w.runs[id].worker;
 assert.equal(t.submitted,t.ready+t.discarded+t.outstandingRows);
 assert.equal(t.outstandingRows,6);
 assert(t.received>0&&t.hits>0&&t.misses>0&&t.errors===0&&t.maxLatencyMs>t.maxApplyMs);
}
assert(q.total===5904&&q.measured===5184&&!q.consistent);
assert(q.wins.grass.p95===3&&q.wins.flight.p95===3&&q.wins.lower.cpuMean===0&&q.wins.walk.sum6p95===1);
console.log('PASS recorded builds, fault cases, ordered plans, lift, real web launches, OFF and rollback. Performance decision remains HOLD.');

