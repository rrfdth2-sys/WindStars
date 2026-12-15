import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {Vector3} from "three";
import {loadForge} from "../tools/forge-loader.mjs";

const recipe=JSON.parse(readFileSync("studio/examples/m01-gameplay-line.json"));
const {compileRailLine}=await loadForge("/src/cartography/rail-line.ts");
const {railFrame,railSteels}=await loadForge("/src/cartography/rail-volume.ts");
const line=compileRailLine(recipe);
const flat=structuredClone(recipe);
for(const e of [...flat.common,...flat.branches.main,...flat.branches.siding])delete e.bankDeg;
const previous=compileRailLine(flat);
const results={};
for(const branch of ["main","siding"]){
  const r=line.routes[branch], old=previous.routes[branch];
  assert.equal(r.lengthM,old.lengthM);assert.equal(r.berthM,old.berthM);
  for(const e of r.edges){
    assert(Math.abs(e.at(0).bankRad)<1e-8&&Math.abs(e.at(e.lengthM).bankRad)<1e-8);
    const middle=e.at(e.lengthM/2),frame=railFrame(middle);
    const heightRightMinusLeft=line.gaugeM*frame.right.y;
    const travelForward=new Vector3(1,0,0).applyQuaternion(frame.q);
    assert(travelForward.distanceTo(new Vector3(...middle.tangent))<1e-8,"one shared tangent drives frame");
    if(e.bankDeg){
      assert.equal(Math.sign(heightRightMinusLeft),-Math.sign(e.bankDeg));
      assert(Math.abs(heightRightMinusLeft)>.075&&Math.abs(heightRightMinusLeft)<.128);
      assert.equal(old.at(e.s0+e.lengthM*.5).bankRad,0);
      results[e.id]={bankDeg:e.bankDeg,actualHeadHeightDifferenceM:heightRightMinusLeft};
    }
  }
}
assert.equal(railSteels.length,3);
const main=line.routes.main;
const up=main.edges.find(e=>e.id==="copper.uphill"),down=main.edges.find(e=>e.id==="copper.downhill");
const ups=up.at(up.lengthM*.5),downs=down.at(down.lengthM*.5),rise=up.at(up.lengthM).position[1]-up.at(0).position[1];
assert(ups.tangent[1]>.12&&downs.tangent[1]<-.10);
assert(Math.abs(rise-1.30)<1e-9);
assert(Math.abs(down.at(down.lengthM).position[1]-up.at(0).position[1])<1e-8);
const invalid=structuredClone(recipe);invalid.common[1].bankDeg=8;
assert.throws(()=>compileRailLine(invalid),/bank angle/);
console.log(JSON.stringify({schema:"windstars.rail.qa3-geometry.v1",unchangedTopology:true,
  railProfiles:railSteels.length,riseM:rise,banks:results,upGrade:ups.tangent[1]/Math.hypot(ups.tangent[0],ups.tangent[2]),
  downGrade:downs.tangent[1]/Math.hypot(downs.tangent[0],downs.tangent[2]),joinsZeroRoll:true,excessBankRejected:true}));
