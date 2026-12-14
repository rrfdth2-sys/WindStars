// Challenge the report reader itself. No simulation or device is run here.
// Provide the same three arguments as the steel-strict trace recount.
import assert from "node:assert/strict";
import {mkdtempSync,readFileSync,unlinkSync,rmdirSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
const [file,trace,oldTrace]=process.argv.slice(2);
const source=JSON.parse(readFileSync(file));
assert.equal(source.scenario,"steel-strict");
const validator=fileURLToPath(new URL("./m2-b3-recount.mjs",import.meta.url));
const dir=mkdtempSync(join(tmpdir(),"m2-stop-audit-"));
const inspect=doc=>{
  const path=join(dir,"input.json");
  writeFileSync(path,JSON.stringify(doc));
  const child=spawnSync(process.execPath,[validator,path,trace,oldTrace],{encoding:"utf8"});
  if(child.error||child.signal)throw child.error??Error(child.signal);
  return child;
};
const tamper={
  missingAssemblyHash:r=>{delete r.sourceSha256["m2-b3-assembly.mjs"];},
  downgraded:r=>{r.scenario="steel-critical";},
  promoted:r=>{r.throughDrive="PASS";},
  inventedDeviceResult:r=>{r.rolling.android="PASS";},
  leakedCommand:r=>{r.negatives.find(n=>n.kind==="cut_blade").permit=true;},
  missingReadback:r=>{r.negatives.find(n=>n.kind==="offset_blade").observed.missing=[];},
  lostData:(_,t)=>{delete t.lost.shaftNs;},
  fakeClear:(_,t)=>{t.lost.occupied=false;},
  positiveSupport:(_,t,l)=>{l.everyWheelSubstepLoaded=true;},
  missingReaction:(_,t,l)=>{l.wheels[t.lost.wheel].zeroReactionChecks.shift();},
  inflatedGap:(_,t,l)=>{l.wheels[t.lost.wheel].zeroReactionChecks[0].shape.minSeparationM+=.0001;},
  lateBrake:(_,t,l)=>{l.tripStop.firstBrakeTick++;},
  tractiveCommand:(_,t,l)=>{l.tripStop.rows[0][2]=3.2;},
  occupiedReversal:(_,t,l)=>{l.tripStop.refusedThrow=false;},
  claimedEarlierStop:(_,t,l)=>{l.tripStop.firstStillTick--;},
  overstatedTravel:(_,t,l)=>{l.tripStop.signedTravelM+=.01;}
};
try{
  const control=inspect(source);
  assert.equal(control.status,0,control.stderr);
  const rejected=[];
  for(const [id,patch] of Object.entries(tamper)){
    const clone=structuredClone(source),t=clone.rolling.trials.at(-1);
    patch(clone,t,t.legs.at(-1));
    const c=inspect(clone);
    // Crashes, syntax errors or file errors are NOT valid rejections.
    assert(c.status===1&&/AssertionError/.test(c.stderr),id);
    rejected.push(id);
  }
  console.log(JSON.stringify({schema:"m2.strict.audit.v1",scope:"checker only",
    control:"ORIGINAL_ACCEPTED_FOR_RECOUNT",trace:source.rolling.privateTraceSha256,
    rejected,authority:"HOLD",android:"NOT RUN"},null,2));
}finally{
  unlinkSync(join(dir,"input.json"));
  rmdirSync(dir);
}
