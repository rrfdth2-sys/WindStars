// Recompute measured percentiles without running the game or requiring private game assets.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const get=n=>readFileSync(new URL(n,import.meta.url));
const audit=JSON.parse(get('audit.json')), raw=get('diagnosis.json'), state=JSON.parse(raw);
const sha=b=>createHash('sha256').update(b).digest('hex');
assert.equal(sha(raw),audit.files['diagnosis.json']);
assert.equal(sha(get('p0-39-park.mjs')),audit.files['p0-39-park.mjs']);
assert.equal(audit.runtimeChanged,false);
assert.equal(state.version,'0.17.3');
assert(Math.abs(state.stepsPerSecond-60)<0.00001);
assert.deepEqual(state.trials.map(z=>z.mode),['original','velocity','confirm']);
assert.equal(state.leaves,852);
const round=x=>Number(x.toFixed(4));
const rows=state.trials.map(z=>{
 assert.equal(z.enabled,state.leaves);assert.equal(z.kinematic,state.leaves);
 const t=z.times.slice().sort((x,y)=>x-y);
 assert.equal(t.length,24);assert(t.every(n=>Number.isFinite(n)&&n>0));
 const q=p=>t[Math.ceil(t.length*p)-1];assert.equal(q(.5),z.p50);
 return {mode:z.mode,p50ms:round(q(.5)),p95ms:round(q(.95)),meanMs:round(t.reduce((a,b)=>a+b,0)/t.length),
  moving:z.moving,changedPose:z.changed,maxComponentDelta:z.maxDelta,maxLinearSpeed:z.maxV,maxAngularSpeed:z.maxW};
});
const [first,trial,last]=rows;
const gainAgainstFirst=round(first.p50ms-trial.p50ms), gainAgainstRecheck=round(last.p50ms-trial.p50ms);
const baselineDelta=round(first.p50ms-last.p50ms);
const walks=audit.history.map(({name,sum,web})=>{
 assert.equal(web,audit.web.sha256);assert.equal(sum.controllerCalls,sum.step);assert.equal(sum.step,6*sum.frames);
 const mean=k=>round(sum[k]/sum.frames);
 return {name,frames:sum.frames,steps:sum.step,simulationMs:mean("sim"),nativeStepMsPerFrame:mean("native"),
  warmMs:mean("warm"),maskMs:mean("mask"),treeMs:mean("tree"),kinematicWritesPerStep:sum.writes/sum.step,
  queriesPerStep:round(sum.queries/sum.step),nativePercentOfSimulation:round(100*sum.native/sum.sim)};
});
console.log(JSON.stringify({stage:"P0-39",decision:gainAgainstRecheck<=0?"HOLD":"REVIEW",
 scope:"Isolated native CPU measurements, not FPS. First and last are independent restores of the same unchanged yard. No game runtime patch.",
 nearestRank:true,rows,gainAgainstFirst,gainAgainstRecheck,baselineDelta,walks,
 notRun:["new full-world FPS or image A/B","new player, rider and interlock regression","real saves","Android"]},null,2));
