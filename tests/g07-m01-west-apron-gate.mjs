import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
const [real80,out]=process.argv.slice(2);
assert(real80,"usage: node tests/g07-m01-west-apron-gate.mjs exact-80-B22-receipt.json [new-output.json]");
const bytes=readFileSync(real80),actual=JSON.parse(bytes);
const hash=createHash("sha256").update(bytes).digest("hex");
assert.equal(hash,"63a0c3c5b44245fe4d3d2464344c92eff75f0661064f954c315152b90c9fed62");
assert.equal(actual.districtSha,"2e20a3ca2722d9977140f4a545c9545a0dbba4fd75f335b3deba03537830df2d");
const first=actual.samples.filter(p=>p.section==="longer-side-loop"&&p.stationZ===.25);
assert.deepEqual(first.map(a=>a.offset),[-3,-2.7,0,2.7,3]);
assert.equal(first.filter(a=>a.standAtFloor).length,3);
assert(first.every(p=>!p.standAtFloor||p.floorRegion==="windstars.base.selenite"&&p.floorRestoreErrorM===0));
const lane=first.find(p=>p.offset===0), axis=[-3/Math.sqrt(130),11/Math.sqrt(130)];
const r=v=>+v.toFixed(6);
const strata=[.35,1,1.7,2.6].map(h=>{
 const {hit}=lane.walls.find(a=>a.h===h&&a.side===-1);
 return {heightAboveDesign:h,stockDistance:hit.m,colliderShape:hit.shape,
  wallXZ:[r(lane.x+hit.m*axis[0]),r(lane.z+hit.m*axis[1])], inwardNormal:hit.normal};
});
const [min,max]=[Math.min(...strata.map(x=>x.stockDistance)),Math.max(...strata.map(x=>x.stockDistance))];
const witness=strata[2];
const trueLength=Math.hypot(witness.inwardNormal[0],witness.inwardNormal[2]);
const inward=[r(witness.inwardNormal[0]/trueLength),r(witness.inwardNormal[2]/trueLength)];
const tangent=[r(-inward[1]),r(inward[0])]; // strict 90° plan rotation
const proposal={shape:"single stock wall normal, no cut/mesh",outerWallXZ:witness.wallXZ,
 floorDatumM:lane.floor,fromProbeXZ:[lane.x,lane.z],inward,tangent,
 apronRowsInwardM:[.1,.75,1.5,2.25,3],crossOffsetsM:[-3,-2.7,-2,-1,0,1,2,2.7,3],
 noTargetRemeshWithoutSafePlane:true};
const result={mode:"exact measured near-mouth P4 gate; zero excavation",sourceSha256:hash,
 first:first.map(x=>({offset:x.offset,standAtFloor:x.standAtFloor,floor:x.floor,headroom:x.headroomFromDesign,legacy:x.floorRegion,restoreErrorM:x.floorRestoreErrorM})),
 measuredStockWall:strata,observedSameAxisDriftM:r(max-min),
 identicalFullWidthWeldStation:"NOT PROVEN",
 geometry:"HOLD_PATCH_NOT_APPLICABLE_AT_B_ORIGINAL_STATION",
 reason:"Only 3/5 samples recover legacy landing; no certified 6m by 3m common seam. The ray travel difference is not a future seam error but excludes assuming a vertical stock wall from one height.",
 proposal,separation6p5:"UNKNOWN; no neighboring opposing void paired at this reservation",
 authoritativeMapChanged:false,localGeometryAndTwoWayMovement:"NOT RUN"};
assert(result.observedSameAxisDriftM>.05);
if(out)writeFileSync(out,JSON.stringify(result,null,2)+"\n",{flag:"wx"});
console.log(JSON.stringify(result,null,2));
