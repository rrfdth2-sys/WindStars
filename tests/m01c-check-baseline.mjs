import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const read = p => JSON.parse(readFileSync(p));
const digest = p => createHash("sha256").update(readFileSync(p)).digest("hex");
const [beforePath, afterPath] = process.argv.slice(2);
const golden = read("checks/m01m/combined-three-shaft-roundtrip.json");
const before = read(beforePath), after = read(afterPath);
const receipt = {
  base: "130c77b5c15fe436d23c66b310a5f012e6eaf4e4",
  kind: "Chromium / WindStars Physics / Rapier; isolated straight only",
  fixture: digest("tests/m01m-three-shaft-fixture.mjs"),
  rawBefore: digest(beforePath), rawAfter: digest(afterPath),
  controller: after.controllerPin.controllerA, archive: after.controllerPin.sourceArchive,
  g07: after.g07SHA, dt: after.dt,
  handover: "A v3 zero-motion transition; G07 measured detents",
  note: "Same input pins, compare every tick and archived samples. Do not equate end-to-end WASM runs, generated modules with randomized staging comments or screenshots byte-for-byte."
};
for(const r of [before,after]) {
  assert(r.calibration && r.hostUnchanged);
  assert.equal(r.dt,1/60); assert.equal(r.g07SHA,golden.g07SHA);
  for(const key of ["controllerA","baseA","version","sourceArchive"])
    assert.equal(r.controllerPin[key],golden.controllerPin[key]);
  for(const key of ["nominal","jammed"]) {
    const {rows,unintended} = r[key];
    assert.equal(unintended,null); assert.equal(rows.length,golden[key].ticks);
    assert(rows.every((v,i)=>v.tick===i && v.support>=2 && v.sAfter>=2.5 && v.sAfter<=7.55));
    if (key==="nominal") {
      assert.equal(rows.at(-1).phase,"returned");
      assert(rows.slice(-12).every(v=>v.speed<=.001 && v.angular<=.001 && Math.abs(v.s-2.55)<=.05));
      assert(rows.some(v=>v.phase==="transition" && v.grant.moveGrantM===0 && Math.abs(v.delta)<=1e-6));
      assert(rows.some(v=>v.mode==="manual-measured-progressive"&&v.engagement>0&&v.engagement<1));
      assert(rows.some(v=>v.mode==="signed-measured-power"&&v.grant.direction===-1));
    } else {
      assert(rows.some(v=>v.jamContact>0)); assert(rows.some(v=>v.emergency));
      assert(rows.filter(v=>v.emergency).every(v=>v.mode==="bypass-emergency"));
      assert(!rows.some(v=>v.acceptedBrake>=3||v.resume||v.grant?.direction===-1));
    }
  }
}
for(const key of ["nominal","jammed"]) {
  const ref=before[key].rows, act=after[key].rows;
  const maxDelta={};
  for(let i=0;i<ref.length;i++) {
    const a=ref[i],b=act[i];
    for (const k of ["tick","mode","phase","manual","emergency","resume","gFault","power","gear","brake","acceptedPower","acceptedBrake","returnedRest","support","dwell","unintended"])
      assert.deepEqual(b[k],a[k],key+"@"+i+"/"+k);
    for (const k of ["direction","tick","turnout","stopReason"]) assert.equal(b.grant[k],a.grant[k]);
    for (const k of ["s","sAfter","speed","vx","vz","net","angular","engagement"])
      maxDelta[k]=Math.max(maxDelta[k]??0,Math.abs(b[k]-a[k]));
    for (const k of ["moveGrantM","targetSpeedMps"])
      maxDelta[k]=Math.max(maxDelta[k]??0,Math.abs(b.grant[k]-a.grant[k]));
  }
  for (const [k,n] of Object.entries(maxDelta)) assert(n<=(["s","sAfter","moveGrantM"].includes(k)?1e-6:1e-4),k+": "+n);
  const exact=golden[key].sample.filter(x=>Object.keys(x).every(k=>JSON.stringify(x[k])===JSON.stringify(act[x.tick][k]))).length;
  // Cross-check every scalar in the independent archived subset as well.
  // No tolerance for flags, tick numbers, controls, IDs or unknown fields.
  const archiveDrift = {};
  function compare(sample, actual, path) {
    if (sample && typeof sample === "object") {
      assert(actual && typeof actual === "object" && Array.isArray(sample) === Array.isArray(actual), path);
      if (Array.isArray(sample)) assert.equal(actual.length, sample.length, path);
      for (const [field, value] of Object.entries(sample)) compare(value, actual[field], path ? path + "." + field : field);
    } else if (typeof sample === "number") {
      assert(Number.isFinite(actual), path);
      const delta = Math.abs(sample - actual);
      const limit = ["s","sAfter","grant.moveGrantM"].includes(path) ? 1e-6 :
        ["speed","vx","vz","net","angular","engagement","grant.targetSpeedMps"].includes(path) ? 1e-4 : 0;
      assert(delta <= limit, key + "." + path + ": " + delta);
      if (delta) archiveDrift[path] = Math.max(archiveDrift[path] ?? 0, delta);
    } else assert.equal(actual, sample, path);
  }
  for (const row of golden[key].sample) compare(row, act[row.tick], "");
  receipt[key]={ticks:act.length,maxDelta,archivedSamples:golden[key].sample.length,exactArchivedSamples:exact,archiveDrift,station:act.at(-1).s,speed:act.at(-1).speed,phase:act.at(-1).phase};
}
console.log(JSON.stringify({...receipt,status:"PASS_ISOLATED_BENCH_REGRESSION",rider:"NOT RUN"},null,2));
