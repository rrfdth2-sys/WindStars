import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
const [stock,next,out,mode]=process.argv.slice(2);
assert(stock&&next&&out);
const a=JSON.parse(readFileSync(stock)),b=JSON.parse(readFileSync(next));
assert.equal(a.mode,"stock");assert.equal(b.mode,"candidate");assert.equal(a.sha,b.sha);
if(mode==="west-raised"){
 const immutable=Object.keys(a.meshes).filter(k=>k!=="network/geology");
 assert(immutable.includes("network/rock"));
 immutable.forEach(k=>assert.deepEqual(a.meshes[k],b.meshes[k]));
 assert.notDeepEqual(a.meshes["network/geology"],b.meshes["network/geology"]);
 const refit=b.bearing?.filter(x=>x.profile)??[];
 assert.equal(refit.length,1);
 const [{id,profile}]=refit;
 assert.equal(id,"west-brace");
 assert(profile.span>=4.8&&profile.stations>=60&&profile.maxFitM<.055);
 assert(profile.minHeadroomM>=3.30&&profile.depthM.every(d=>d>=.30&&d<=.4));
}else assert.deepEqual(a.meshes,b.meshes);
assert.deepEqual(a.marks,b.marks);assert.deepEqual(a.lines,b.lines);
assert.equal(a.old,"original-miners-loop-slot-untouched");assert.equal(a.old,b.old);
assert.equal(a.poses.length,b.poses.length);assert.equal(a.pathSamples.length,b.pathSamples.length);
assert.equal(b.bearing.length,4,JSON.stringify(b.bearing));
for(const row of b.bearing){
 assert.equal(row.sides.length,2,row.id);
 for(const f of row.sides){
  assert(Math.abs(f.foot[1]+9.7)<.025&&f.footDelta<.016,row.id+" toe");
  assert.equal(f.roof.length,4,row.id);
  assert(f.roofDelta<.016&&f.roof.every(p=>p[1]>-5.96),row.id+" roof");
 }
}
assert.equal(b.exactColliderInstances.length,1);
const oldFeet=a.poses.filter(p=>p[3]&&p[6]).length;
const lost=[], altered=[];
for(let i=0;i<a.poses.length;i++){
 const old=a.poses[i],curr=b.poses[i];
 assert.deepEqual(old.slice(0,3),curr.slice(0,3));
 assert.deepEqual(old.slice(4,6),curr.slice(4,6));
 if(old[3]&&old[6]&&(!curr[3]||!curr[6]))lost.push(old.slice(0,3));
 if(old[6]&&curr[6]&&Math.hypot(...old[6].map((v,k)=>v-curr[6][k]))>.015)altered.push([old,curr]);
}
const pathChanged=[];
for(let i=0;i<a.pathSamples.length;i++){
 const x=a.pathSamples[i],y=b.pathSamples[i];
 assert.deepEqual(x.slice(0,3),y.slice(0,3));
 if(JSON.stringify(y.slice(4))!==JSON.stringify(x.slice(4))||
  Math.hypot(...x[3].map((v,k)=>v-y[3][k]))>.04||b.walking[i].advanced<4.50||
  b.walking[i].air>a.walking[i].air+2||b.walking[i].wall>a.walking[i].wall+2)
  pathChanged.push([x,y,a.walking[i],b.walking[i]]);
}
const images=a.images.map((x,i)=>({id:x.id,stock:x.sha,candidate:b.images[i].sha,
 changed:x.sha!==b.images[i].sha}));
const report={mode:mode??"stock",westRefit:b.bearing.find(x=>x.id==="west-brace")?.profile??null,oldFeet,auditedPoseCount:a.poses.length,routePasses:a.pathSamples.length,
 measuredBearings:b.bearing.map(r=>({id:r.id,feet:r.sides.map(s=>s.foot),roofRays:r.sides.reduce((s,x)=>s+x.roof.length,0),
 maxPhysicalDelta:Math.max(...r.sides.flatMap(s=>[s.footDelta,s.roofDelta]))})),
 collisionTriangles:b.exactColliderInstances[0].faces,lost,altered,pathChanged,images,
 storageAndStableWorldUnchanged:true,android:"NOT RUN"};
writeFileSync(out,JSON.stringify(report,null,2)+"\n");console.log(JSON.stringify(report));
assert.deepEqual(lost,[]);assert.deepEqual(altered,[]);assert.deepEqual(pathChanged,[]);assert(images.every(x=>x.changed));
