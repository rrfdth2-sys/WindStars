import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync} from "node:fs";
const read=p=>JSON.parse(readFileSync(p,"utf8"));
const spec=read("tests/fixtures/g07-m01-west-realcopy-18m.json");
const witness=read("checks/g07-west/bypass-probe-3be35a8.json");
const legacy=read("checks/g07-west/bypass-comparison.json");
assert.equal(witness.districtSha,spec.base.cookedSha256);
assert.deepEqual(spec.anchors,legacy.anchors);
assert.deepEqual(spec.legacyIds,legacy.originalIDs);
const round=n=>+n.toFixed(6);
const zone=spec.tunnel,pass=spec.limits;
const floor=zone.floorDatum.y,end=zone.endY, rise=end-floor;
const fromX=zone.centerX[1][1],toX=zone.centerX[2][1],
 fromZ=zone.floorDatum.holdToZ,toZ=zone.localScopeXZ[3];
const monotoneMaxLength=Math.abs(toX-fromX)+Math.abs(toZ-fromZ);
let smoothPlan=0;
for(let i=0;i<2000;i++){
 const x=t=>fromX+(toX-fromX)*(3*t*t-2*t*t*t);
 smoothPlan+=Math.hypot(x((i+1)/2000)-x(i/2000),(toZ-fromZ)/2000);
}
const slope={heldLegacyFloor:floor,rejoinFloor:end,rise:round(rise),
 monotoneMaxLength:round(monotoneMaxLength),maximumRiseEvenAtWeldTolerance:round(pass.maximumGrade*monotoneMaxLength+2*pass.maximumWeldDistanceM),
 minimumRunAt22PercentAndZeroWeldMismatch:round(rise/pass.maximumGrade),smoothedRun:round(smoothPlan),
 smoothedMinimumAverageGrade:round(rise/smoothPlan),
 result:"HOLD_MONOTONE_WELD_AND_GRADE_INCOMPATIBLE"};
assert(rise>slope.maximumRiseEvenAtWeldTolerance);
const centered=witness.samples.filter(s=>s.section==="west-foldback"&&s.offset===0);
assert(centered[0].standAtFloor&&Math.abs(centered[0].floorDelta)>pass.maximumWeldDistanceM);
assert(centered.slice(1).every(p=>!p.standAtFloor));
assert(witness.samples.filter(s=>s.section==="common-rejoin").every(p=>!p.standAtFloor));

const [project,cooked,receipt]=process.argv.slice(2);
let forgeResult=null;
if(project||cooked||receipt){
 assert(project&&cooked&&receipt,"usage: node tests/g07-m01-west-realcopy-preflight.mjs copied-project.json cooked.json receipt.json");
 const source=read(project),exact=read(cooked),digest=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
 assert.equal(digest(exact),spec.base.cookedSha256);
 const {loadForge}=await import("../tools/forge-loader.mjs");
 const forge=await loadForge(),run=p=>forge.assertReady(forge.compiler()(p));
 assert.deepEqual(run(source),exact);
 function candidate(withNewLayout){
  const draft=structuredClone(source),a=draft.areas.find(a=>a.id==="windstars-underground-review"),
     child=a.caveStudy.production.find(a=>a.id==="underground-dry-survey");
  child.bounds[0]=Math.min(child.bounds[0],zone.localScopeXZ[0]);child.bounds[3]=toZ;
  const [x0,x1,z0,z1]=zone.localScopeXZ;
  child.caveStudy.regional.cuts.push({target:zone.id,box:[x0,x1,z0,z1],profile:"adit",relief:.5});
  if(withNewLayout)child.features.push({id:zone.id,title:"隔离西绕18米",kind:"tunnel",
      points:[[fromX,floor,z0,"L-1"],[fromX,floor,fromZ,"L-1"],[toX,end,toZ,"L-1"]],
      width:pass.minimumWidthM,height:pass.minimumHeadroomM,curve:.7});
  return draft;
 }
 function rejected(draft,re){
  try{run(draft);}catch(e){assert.match(e.message,re);return e.message;}
  throw Error("unexpected authority to cut the shared stock shell");
 }
 forgeResult={newLocalCut:rejected(candidate(false),/只能雕绘既有隧道或旧坡道/),
    authorTopologyInSameDryCut:rejected(candidate(true),/不得更改地形、拓扑|不允许.*路网/),stockUnchanged:true};
 assert.deepEqual(run(source),exact);
}
const report={mode:"exact B22 source-backed data/geometry preflight only",envelope:zone.localScopeXZ,slope,
 positiveWeldEvidence:false,
 observedCenter:centered.map(q=>[q.stationZ,q.floorDelta,q.standAtFloor]),
 maxLegacyShiftAllowed:pass.maximumWeldDistanceM,forgeResult,
 anchorMetadataUnchanged:true,physicalSeparatorClearanceWeldTraverseAndSave:"NOT RUN",
 productionGeometryWritten:false};
if(receipt)writeFileSync(receipt,JSON.stringify(report,null,2)+"\n",{flag:"wx"});
console.log(JSON.stringify(report,null,2));
