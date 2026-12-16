import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import R from "../node_modules/@dimforge/rapier3d-compat/rapier.es.js";
const bytes=readFileSync(process.argv[2]);
assert.equal(createHash("sha256").update(bytes).digest("hex"),"ce333baa5fb565369404baa2b4c8e422e024e1c2f29bb7b5abdf04a68b5e820f");
const src=JSON.parse(bytes).sections.find(x=>x.id==="rev3-true-shape").partGroups.flat();
const rail=src.filter(p=>/\.head2[23]\.-0\.53$/.test(p.id));assert.equal(rail.length,2);
const o=[320.5765414346803,22.090770622276597,105.27823416256918];
await R.init();
function proof(anchor,omit){
 const w=new R.World({x:0,y:-9.81,z:0});const own=new Map();
 for(const p of rail.filter(p=>!p.id.includes(omit??"!"))){
   const a=Float32Array.from(p.positions),at=anchor??[0,1,2].map(j=>a.reduce((x,y,k)=>k%3===j?x+y/(a.length/3):x,0));
   const local=a.map((x,j)=>x-at[j%3]);
   const b=w.createCollider(R.ColliderDesc.trimesh(local,new Uint32Array(p.indices),R.TriMeshFlags.FIX_INTERNAL_EDGES).setTranslation(...at));
   own.set(b.handle,p.id);
 }
 w.updateSceneQueries();
 const ray=(dx,dz)=>{
  const hit=w.castRayAndGetNormal(new R.Ray({x:o[0]+dx,y:o[1],z:o[2]+dz},{x:0,y:-1,z:0}),.29,true);
  return hit?{id:own.get(hit.collider.handle),toi:hit.timeOfImpact,y:hit.normal.y}:null;
 };
 const out={exact:ray(0,0),inboard:ray(-.002,0),outboard:ray(.002,0),forward:ray(0,-.002),backward:ray(0,.002)};
 w.free();return out;
}
console.log(JSON.stringify({o,steel:rail.map(x=>x.id),default:proof(),shared:proof([321,22,105]),missing22:proof([321,22,105],"head22"),missing23:proof([321,22,105],"head23")},null,2));
const origin=[321,22,105],rails=src.filter(p=>p.role==="running-head");
const groups=[-.53,.53].map(side=>rails.filter(p=>p.id.endsWith("."+side)).sort((a,b)=>Number(a.id.match(/head(\d+)/)[1])-Number(b.id.match(/head(\d+)/)[1])));
function faces(common){
 const w=new R.World({x:0,y:-9.81,z:0}),by=new Map();
 for(const p of rails){
  const a=Float32Array.from(p.positions),at=common?origin:[0,1,2].map(j=>a.reduce((x,y,k)=>k%3===j?x+y/(a.length/3):x,0));
  const c=w.createCollider(R.ColliderDesc.trimesh(a.map((x,k)=>x-at[k%3]),new Uint32Array(p.indices),R.TriMeshFlags.FIX_INTERNAL_EDGES).setTranslation(...at));
  by.set(c.handle,p.id);
 }
 w.updateSceneQueries(); let calls=0,maxError=0;const misses=[];
 for(const g of groups)for(let i=0;i<g.length-1;i++){
  const p=g[i],n=g[i+1];assert.deepEqual(p.positions.slice(12,24),n.positions.slice(0,12));
  const a=p.positions;
  const f=[a[18]-a[6],a[20]-a[8]],l=Math.hypot(...f);
  for(const span of [.30,.35,.40,.45,.50,.55,.60,.65,.70])for(const d of [-.002,-.0003,-.00003,-.000003,0,.000003,.00003,.0003,.002]){
   const x=a[18]+(a[21]-a[18])*span+d*f[0]/l,z=a[20]+(a[23]-a[20])*span+d*f[1]/l,h=a[19];
   const q=w.castRayAndGetNormal(new R.Ray({x,y:h+.174,z},{x:0,y:-1,z:0}),.29,true);
   calls++;if(!q||q.normal.y<.92){misses.push({p:p.id,n:n.id,span,d,x,z});continue;}
   maxError=Math.max(maxError,Math.abs(q.timeOfImpact-.174));assert(by.has(q.collider.handle));
  }
 }
 w.free();return {calls,maxError,misses};
}
const oldFaces=faces(false),newFaces=faces(true);
assert.equal(proof().exact,null);assert(proof(origin).exact);
assert.equal(proof(origin,"head22").inboard,null);assert.equal(proof(origin,"head23").outboard,null);
assert.equal(newFaces.misses.length,0);
console.log(JSON.stringify({old:{...oldFaces,examples:oldFaces.misses.slice(0,3),misses:oldFaces.misses.length},shared:{...newFaces,misses:newFaces.misses.length},twoOriginalSteelNegatives:true},null,2));
