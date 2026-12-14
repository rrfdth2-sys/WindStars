import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
const [before,after,out]=process.argv.slice(2);
const [a,b]=[before,after].map(p=>JSON.parse(readFileSync(p)));
const id="loop-straight-cross-117";
for(const k of ["marks","lines","old"])assert.deepEqual(a[k],b[k]);
assert.equal(a.old,"original-miners-loop-slot-untouched");
for(const name of Object.keys(a.meshes))if(name!=="network/geology")assert.deepEqual(a.meshes[name],b.meshes[name]);
assert.notDeepEqual(a.meshes["network/geology"],b.meshes["network/geology"]);
assert.deepEqual(a.bearing,b.bearing.filter(o=>o.id!==id));assert.deepEqual(b.held,[]);
assert.equal(b.exactColliderInstances.length,1);
assert(b.exactColliderInstances[0].faces>a.exactColliderInstances[0].faces);
const frame=b.bearing.find(o=>o.id===id);
assert(frame?.profile);assert.equal(frame.sides.length,2);
assert(frame.sides.every(o=>o.roof.length===4&&o.footDelta<.015&&o.roofDelta<.015&&Math.abs(o.foot[1]+9.7)<.015));
assert(frame.profile.depthM.every(d=>d>=.32&&d<=.39));
assert(frame.profile.minHeadroomM>=3.15&&frame.profile.maxFitM<=.055);
assert.equal(a.poses.length,3080);assert.equal(a.poses.length,b.poses.length);
const lost=[],modified=[],crossings=[];
for(let i=0;i<a.poses.length;i++){
 const [k,v]=[a.poses[i],b.poses[i]];
 assert.deepEqual(k.slice(0,3),v.slice(0,3));assert.deepEqual(k.slice(4,6),v.slice(4,6));
 if(k[3]&&k[6]&&(!v[3]||!v[6]))lost.push(k.slice(0,3));
 if(k[6]&&v[6]&&Math.hypot(...k[6].map((n,i)=>n-v[6][i]))>.015)modified.push(k.slice(0,3));
}
assert.equal(a.pathSamples.length,42);assert.equal(a.pathSamples.length,b.pathSamples.length);
for(let i=0;i<a.pathSamples.length;i++){
 const [k,v]=[a.pathSamples[i],b.pathSamples[i]];
 assert.deepEqual(k.slice(0,3),v.slice(0,3));assert.deepEqual(k.slice(4),v.slice(4));
 if(Math.hypot(...k[3].map((n,i)=>n-v[3][i]))>.04||b.walking[i].advanced<4.50||b.walking[i].air>a.walking[i].air+2||b.walking[i].wall>a.walking[i].wall+2)
  crossings.push(k.slice(0,3));
}
const images=[a,b].map(o=>o.images.find(v=>v.id===id));assert.notEqual(images[0].sha,images[1].sha);
const report={fixture:b.sha,frame,localPoseCount:b.poses.filter(o=>o[0]===id).length,allPoseCount:a.poses.length,
 oldLegal:a.poses.filter(o=>o[3]&&o[6]).length,localRoutes:b.walking.filter(o=>o.id===id).length,allRoutes:b.walking.length,
 collisionTrianglesAdded:b.exactColliderInstances[0].faces-a.exactColliderInstances[0].faces,lost,modified,crossings,images,android:"NOT RUN"};
writeFileSync(out,JSON.stringify(report,null,2)+"\n");
assert.deepEqual(lost,[]);assert.deepEqual(modified,[]);assert.deepEqual(crossings,[]);
console.log(JSON.stringify(report));
