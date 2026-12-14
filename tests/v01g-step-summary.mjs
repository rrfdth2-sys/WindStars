// Consolidate already recorded diagnostics. Independent negative at G11 must not be cleared.
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
const source={};
function raw(p) {
  const b=readFileSync(p);
  source[p]=createHash("sha256").update(b).digest("hex");
  return b;
}
const read=p=>JSON.parse(raw(p));
const span=values=>[Math.min(...values),Math.max(...values)];
for(const k of ["steptrace","step-joint","cycle-joint","flex2"])raw("tests/v01g-"+k+".mjs");
function exercise(name,n){
  const run=read(".studio-build/g11-"+name+"/walk.json");
  assert.equal(run.status,"PASS scoped only");
  const {pressure:p,trace:t,cold:c}=run,{rows,anomalies}=t.floor;
  assert.equal(anomalies.length,0);
  assert.equal(p.length,n);
  assert(p.every(s=>s.inside&&s.height>=0&&s.height<.05));
  if(name==="cycle")
    assert(p.every(s=>s.opened===1&&s.closed===0&&s.stop>=0&&s.stop<.05));
  assert.equal(c.length,2);
  assert(c.every(v=>v.inside&&v.grounded&&v.sameProgress&&v.trace.steps===132));
  assert.equal(run.furniture.unload.removed,18);
  assert.equal(t.forced+t.climb+t.air,0);
  assert(rows.length>0);
  const hit=rows[0].which;
  assert(hit.startsWith("cw-loft:foundation_plinth#"));
  assert(rows.every(r=>r.grounded&&r.which===hit&&r.contacts.every(k=>k.id===hit)));
  const normals=rows.flatMap(r=>r.contacts.map(o=>({i:r.i,ny:o.normal[1],feetAboveFloor_m:r.dy})));
  const phases={shut:0,moving:0,open:0};
  for(const r of rows)phases[r.phase===0?"shut":r.phase===1?"open":"moving"]++;
  if(name==="cycle")assert(Object.values(phases).every(n=>n>0));
  return {
    routeSteps:t.steps,coldSteps:c.map(v=>v.trace.steps),coldErrMm:c.map(v=>v.errMm),
    forced:t.forced,air:t.air,climb:t.climb,
    pressureSamples:p.length,feetAboveFloor_m:span(p.map(s=>s.height)),
    closedPhaseFeet_m:name==="cycle"?span(p.map(s=>s.stop)):null,
    nonStepMax_m:t.maxPlainFloor,recordedRows:rows.length,rowsWithoutKccContact:rows.filter(r=>!r.contacts.length).length,
    postRayAndAllNonemptyContacts:hit.split("#")[0],phaseSamples:phases,
    minNormalY:Math.min(...normals.map(k=>k.ny)),
    normalsBelow098:normals.filter(s=>s.ny<.98),anomalies:anomalies.length,
    cabinetRemoved:run.furniture.unload.removed
  };
}
const step=exercise("step",72),cycle=exercise("cycle",192);
const isolated=read("flex.json");
assert.equal(isolated.drop,0);
const {worst,nBad,witness}=isolated;
assert(witness?.bad?.m?.y>0&&worst===Math.abs(witness.bad.m.y));
let setupFailure="not requested";
if(process.argv.includes("--archive")){
  raw("tests/v01g-door-joint.mjs");
  const f=read(".studio-build/g11-door/walk.json");
  assert(f.status==="HOLD"&&f.pressure.length===1&&f.pressure[0].closed===0&&f.pressure[0].opened===0);
  setupFailure={routeSteps:f.trace.steps,issue:"repeat key from shut door outside handle reach did not open",sample:f.pressure[0],error:f.error};
}
console.log(JSON.stringify({schema:"v01g-foundation-repro/1",
  references:{B09:"c704ba4e94519ef272ba1cf3425a099f60b300de",G8:"8a133bea0c4cee2df67ce3eecdb0f17f68efd0e9",G11:"ab57dba3c83c70946652963c769b2ebf62fc71ba"},
  source,step,cycle,setupFailure,
  scope:"B09 + G8, actual Chromium host KCC. Stored rows are sparse; trigger logs first >40 mm inside mismatch and context. See G11 for earlier uninstrumented failure.",
  isolated:{type:"standalone 32 m terrain patch + floor + Rapier KCC, not game frames",seed:1301199,
    requestedCases:450000,upOver2mmOrDownOver10mmOrUngrounded:nBad,downOver10mm:isolated.drop,
    worst_m:worst,example:witness.bad.m},
  previousFailure:"HOLD: step 4588 grounded=true inside=false; original collider unknown; not reproduced is not fixed",
  runtimeChanged:false,admission:"HOLD",Android:"NOT RUN"},null,2));
