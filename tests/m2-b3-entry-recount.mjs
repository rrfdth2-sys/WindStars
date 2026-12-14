// Recount an already captured candidate and same-run reference. No engine run.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";

const [report,trace]=process.argv.slice(2).map(x=>readFileSync(x));
const p=JSON.parse(report),raw=JSON.parse(trace);
const sha=createHash("sha256").update(trace).digest("hex");
assert.equal(p.comparisonPrivateRawSha256,sha);
assert.equal(p.authority,"HOLD");
assert.equal(p.android,"NOT RUN");
assert.equal(p.furtherTravel,"NOT RUN");
assert.equal(raw.tests.length,2);
const cases=[p.baseline,p.candidate].map((record,index)=>{
 const {lost,tripStop}=record,{rows,entry}=raw.tests[index];
 const f=rows[0].frames;
 assert.equal(rows.length,1);
 assert.equal(f.length,record.observedTicks);
 assert.equal(entry.length,(f.length-100)*6);
 assert.equal(tripStop.firstBrakeTick,lost.tick+1);
 assert(tripStop.held&&tripStop.protected&&tripStop.refusedThrow);
 assert(record.stop.speedMps<.001 && !record.offRail.length && record.sameHardware);
 const zeros=raw.wheelIds.map((_,i)=>6*f.length-f.reduce((a,r)=>a+r[12+i][1],0));
 const blank=raw.wheelIds.map((_,i)=>f.reduce((a,r)=>a+r[12+i][0],0));
 const first=entry.find(r=>r[7].some(w=>w[5]===0));
 assert.deepEqual(first.slice(0,2),[lost.tick,lost.substep]);
 assert.equal(first[7].findIndex(w=>w[5]===0),lost.wheel);
 assert.equal(first[7][lost.wheel][4],1);
 const peak=entry.slice(0,entry.indexOf(first)+1).reduce((mx,r)=>
   Math.max(mx,...r[7][lost.wheel][6].map(v=>v[1])),0);
 assert.equal(peak,record.wheels[lost.wheel].peakFlangeBeforeCut.flange[1]);
 assert.deepEqual(zeros,record.wheels.map(w=>w.zeroSubsteps));
 assert.deepEqual(blank,record.wheels.map(w=>w.noManifoldWitnesses));
 const maxWheelX=Math.max(...entry.flatMap(r=>r[7].map(w=>w[0])));
 assert.equal(maxWheelX,record.range.maxWheelX);
 assert(maxWheelX+.212<record.range.heelM);
 return {observedTicks:f.length,zeroReactionSubsteps:zeros,missingManifoldSubsteps:blank,peakRawFlangeNs:peak};
});
console.log(JSON.stringify({schema:"m2.b3.entry.recount.v1",traceSha256:sha,cases,
  physicsGate:"HOLD",device:"NOT RUN"},null,2));

