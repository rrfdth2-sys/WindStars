// Reduce the three retained G11 game receipts without replacing the originals.
// Use after running the G11 trial; retain failed attempts and process them separately.
import fs from 'node:fs';import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const hash=x=>createHash('sha256').update(x).digest('hex');
const read=name=>fs.readFileSync(".studio-build/g11-"+name+"/walk.json");
const doc=name=>JSON.parse(read(name));
const scripts=Object.fromEntries(['tests/v01g-pantry-joint.mjs','tests/v01g-foot.mjs','tests/v01g-foot-joint.mjs','tests/v01b-camera.mjs','src/physics.ts','studio/forge/rustic-camera.ts','studio/forge/rural-pantry.ts','studio/forge/rural-contact.ts'].map(f=>[f,hash(fs.readFileSync(f))]));
const [base,attempt,tracked]=['control','room','foot'].map(doc);
assert(!base.protectedView&&attempt.protectedView&&tracked.protectedView);
for (const trial of [base,attempt,tracked]) {
  assert.equal(trial.camera.length,18);
  for(const k of ['inputProof','base','pair','contracts','assets','chromium','water','start'])assert.deepEqual(trial[k],base[k]);
  for(const [i,frame] of trial.camera.entries()){
    assert(frame.inside&&frame.grounded&&frame.actorVisible&&frame.door===1);
    assert.deepEqual(frame.grid,[41,23]);assert.equal(frame.visual,frame.contacts);assert.equal(frame.contacts,frame.both);
    assert(Math.hypot(...frame.actor.map((n,j)=>n-base.camera[i].actor[j]))<.03);
    assert(Math.hypot(...frame.doorCentre.map((n,j)=>n-base.camera[i].doorCentre[j]))<.001);
    if(trial.protectedView)assert(!frame.both&&frame.change_m<.25);
  }
}
assert.equal(base.status,'CONTROL reproduced');
assert(base.camera[4].both>235&&base.camera[4].centre.doorHit<0);
const trace=tracked.trace.floor;
const tested=trace.rows.filter(r=>r.i>=4400&&r.i<=4650);
const post=attempt.stops.at(-1);
const proof=['control','room','foot'].map(name=>{
  const t=doc(name),{floor,...motion}=t.trace;
  return {name,sha:hash(read(name)),view:t.protectedView,status:t.status,error:t.error??null,
    steps:motion.steps,totalM:motion.totalM,maxOrdinaryFloorGap_m:motion.maxPlainFloor,maxStep_m:motion.maxStep,
    openedTouch:t.furniture.events.filter(e=>e.label==="touch cupboard").map(e=>[e.id,e.phase,e.grounded]),
    shots:Object.fromEntries(Object.entries(t.shots).filter(([id])=>id.endsWith("-cupboard")).map(([id,e])=>[id,e.sha256])),
    cold:t.cold.map(r=>({id:r.id,errMm:r.errMm,precheckMm:r.restoreMm,sameProgress:r.sameProgress,guard:r.guard,steps:r.trace?.steps})),
    furniture:t.furniture.unload,terminal:t.stops.at(-1),camera:t.camera.map(({id,delta,visual,both,change_m,actor,centre})=>({id,delta,visual,both,change_m,actor,centre}))};
});
console.log(JSON.stringify({schema:"ws.v01g.paired-view.1",host:base.host,source:base.source,base:base.base,pair:base.pair,water:base.water,
  chromium:base.chromium,scripts,proof,camera:"scoped indoor ray pass only",combination:"HOLD",device:"NOT RUN",
  firstIncident:{post,observedFloor:base.homes.find(o=>o.id==='cw-loft').entry[1],firstContactSource:"UNKNOWN",
    note:"First failing frame had no hit-source tracing. A subsequent instrumented run cannot prove the original contact."},
  trackedPlinth:trace.targets[0],trackedAnomalies:trace.anomalies,trackedApproach:tested,compare:tracked.compare},null,2));
