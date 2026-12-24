import fs from "node:fs";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {fileURLToPath} from "node:url";
const path=process.argv[2]??fileURLToPath(new URL("../21-queries/moving.json",import.meta.url));
const raw=fs.readFileSync(path);
const blob=createHash("sha1").update("blob "+raw.length+"\0").update(raw).digest("hex");
assert.equal(blob,"a050669f4e66710089864a5ecab8e80feed96007");
const records=JSON.parse(raw).map(s=>{
  const rows=s.trace.rows,avg=k=>s.frames.reduce((x,y)=>x+y[k],0)/s.frames.length;
  const i=rows.findIndex((r,k)=>k&&r[2]<0&&rows[k-1][2]>=0);
  assert(i>0);
  const air=rows.findIndex((r,k)=>k>=i&&!r[5]);
  const land=rows.findIndex((r,k)=>k>air&&r[5]);
  assert(air>i&&land>air);
  const fixed=rows.slice(1).map((r,k)=>r[1]-rows[k][1]);
  assert(fixed.every(n=>n===6));
  const sample=r=>({step:r[1],p:r.slice(2,5),ground:r[5]});
  assert(rows.every(r=>r[1]===r[9]&&r[9]===r[10]));
  const steps=s.pre.cells.steps,scans=s.pre.cells.scans;
  return {mode:s.mode,sourceGate:s.releaseGate,frames:s.frames.length,
    avg:{raf:avg("raf"),sim:avg("sim"),solver:avg("solver"),rapier:avg("rapier"),
      simLessRapier:avg("sim")-avg("rapier"),steps:avg("fixed"),queryOther:avg("queryOther"),render:avg("render")},
    steps,scans,scansPerSweep:scans/(steps+1),events:s.trace.events,
    firstNegative:sample(rows[i]),next:sample(rows[i+1]),air:sample(rows[air]),land:sample(rows[land]),
    deltaToAir:rows[air][1]-rows[i][1],sampledAirSpan:rows[land][1]-rows[air][1],
    lastYChange:rows[air][3]-rows[air-1][3],final:sample(rows.at(-1))};
});
console.log(JSON.stringify({source:blob,kind:"Prior Windows observations, six steps per sample. Inputs differ. No stage 22 desktop measurement.",records},null,2));
