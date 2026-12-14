import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {restitchDetachedTrim as run,measureUntouchedTrimRecords} from "./detached-trim-restitch.mjs";
const receipt=process.argv[2]?JSON.parse(readFileSync(process.argv[2],"utf8")):null;
const tri=(a,b,c,d)=>[[a,b,c],[a,c,d]];
function model(){
 const owner={generator:"caverns/longitudinal-shell",part:"trim-side",depthMm:[74000,79000],localXSign:1};
 const outer={u0:0,u1:8602,v0:-9700,v1:1000},aperture={u0:300,u1:6400,v0:-9600,v1:-6600};
 const y=-7470, a=[0,outer.v0,0],b=[8602,outer.v0,0],c=[8602,y,0],d=[0,y,0],e=[8602,outer.v1,0],f=[0,outer.v1,0];
 const tag=(parts,name)=>parts.map((triangle,i)=>({id:name+"-"+i,role:name,triangle}));
 const sourceFaces=[
  ...tag(tri(a,b,c,d),"owned-lower"),
  {id:"protect-creek",role:"data-only protected creek control",triangle:[[.12,2.6,3.45],[4.321,6.7,6.4],[-1.2,1,-0]]},
  ...tag(tri(d,c,e,f),"owned-upper"),
  {id:"protect-floor",role:"data-only protected floor control",triangle:[[0,-9700,0],[0,-9700,500],[8602,-9700,0]]},
 ];
 return {mode:"read-only-math",schema:"windstars.lab.m01-detached-trim.1",owner,outer,aperture,sleeveDepthMm:250,oldSplitMm:y,sourceFaces};
}
test("two-tier rectangular collar preserves directed old outer perimeter and every retained face",()=>{
 const p=model(), before=structuredClone(p), a=run(p);
 assert.deepEqual(p,before);assert.equal(a.status,"DETACHED_MATH_ONLY");
 assert.equal(a.actualWeld,"NOT RUN");assert.equal(a.compileAllowed,false);assert.equal(a.separator6p5,"NOT RUN");
 assert(a.adjacency.allInternalPaired);assert.equal(a.adjacency.boundaryEdges,12);
 assert.equal(a.restitch.length,12);assert.equal(a.sleeve.length,12);assert.equal(a.removedFaceIds.length,4);
 const keep=p.sourceFaces.filter(x=>!a.removedFaceIds.includes(x.id));
 assert.deepEqual(keep.map(x=>x.id),["protect-creek","protect-floor"]);
 assert.equal(measureUntouchedTrimRecords(keep),a.protection.digest);
 assert.equal(a.protection.untouchedCount,2);
 assert.equal(a.candidateOuterMouth[0][2],250);
 const b=model();
 b.sourceFaces[2].triangle[2][2]=0;
 assert.notEqual(run(b).protection.digest,a.protection.digest); // exact protected -0 encoded
 assert.deepEqual(run(model()),a);
});
test("unknown owner/face orientation or missing, non-planar upper plate must be refused",()=>{
 const bad=model();bad.owner.localXSign=-1;assert.throws(()=>run(bad),/RESTITCH_OWNER/);
 const absent=model();absent.sourceFaces.splice(3,2);assert.throws(()=>run(absent),/TIER_SOURCE_REQUIRED/);
 const reversed=model();reversed.sourceFaces[0].triangle.reverse();assert.throws(()=>run(reversed),/TIER_NOT_EXACT_PLANAR_SOURCE/);
 const bent=model();bent.sourceFaces[4].triangle[1][2]=5;assert.throws(()=>run(bent),/TIER_NOT_EXACT_PLANAR_SOURCE/);
});
test("actual proposed threshold y−9.70 would touch the protected floor; free-standing sample is not a waiver",()=>{
 const p=model();p.aperture.v0=-9700;
 assert.throws(()=>run(p),/SHARED_FRAME_TOUCH/);
 const q=model();q.aperture.v0=-7400;q.aperture.v1=-4400;assert.throws(()=>run(q),/DOES_NOT_SPAN_BOTH_TIERS/);
});
test("actual immutable old wall witness corroborates declared scope, not an upper boundary",()=>{
 assert(receipt,"pass original exact B22 rim receipt");
 assert.equal(receipt.districtSha,"2e20a3ca2722d9977140f4a545c9545a0dbba4fd75f335b3deba03537830df2d");
 const ref=receipt.witness.agreeingFaces.find(x=>x.triangleOrdinal===461);
 assert.deepEqual(ref.generatorPanel,{part:"trim-side",span:[74,79],localXSign:1});
 assert(ref.minHeightM< -9.69999&&ref.minHeightM> -9.70001);
 assert(ref.maxHeightM< -7.46999&&ref.maxHeightM> -7.47001);
 const pure=model();pure.sourceFaces=pure.sourceFaces.filter(x=>x.role!=="owned-upper");
 assert.throws(()=>run(pure),/TIER_SOURCE_REQUIRED/);
 console.log(JSON.stringify({observedOnly:"verified lower wall witness; unknown new/old physical boundary",triangleOrdinal:ref.triangleOrdinal,realCut:"NOT RUN",status:"HOLD"}));
});
