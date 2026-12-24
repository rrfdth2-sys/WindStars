// One two-cuboid replay at the exact first sampled transform, no world load.
// Only tie membership is invariant. Never infer a full-tree tie winner from this pair.
import R from "@dimforge/rapier3d-compat/rapier.es.js";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
await R.init();
assert.equal(R.version(),"0.17.3");
const p=JSON.parse(readFileSync("checks/p0/25-proof.json")).example;
const w=new R.World({x:0,y:-9.81,z:0});
const [x,y,z,r]=p.rotation;
const add=(k,half)=>{
 const c=w.createCollider(R.ColliderDesc.cuboid(...half).setTranslation(...p[k]).setRotation({x,y,z,w:r}));
 const q=c.rotation(),t=c.translation();
 assert.deepEqual([q.x,q.y,q.z,q.w],p.rotation);assert.deepEqual([t.x,t.y,t.z],p[k]);
 return c;
};
const plate=add("plate",[.085,.014,.11]),bolt=add("bolt",[.018,.013,.018]);
const name=c=>c===plate?"plate":c===bolt?"bolt":"unexpected";
const pos=bolt.translation(),ray=new R.Ray(pos,{x:0,y:-1,z:0});
function read(){
 w.updateSceneQueries();
 const points=[],ties=[];
 w.intersectionsWithPoint(pos,c=>{points.push(name(c));return true});
 w.intersectionsWithRay(ray,.1,true,h=>{ties.push([name(h.collider),h.timeOfImpact]);return true});
 return {points,ties,first:name(w.castRayAndGetNormal(ray,.1,true).collider)};
}
const original=read();bolt.setEnabled(false);const disabled=read();bolt.setEnabled(true);const restored=read();
assert.deepEqual([...original.ties].sort(),[["bolt",0],["plate",0]]);
assert.deepEqual(disabled.ties,[["plate",0]]);
assert.deepEqual([...restored.ties].sort(),[...original.ties].sort());
console.log(JSON.stringify({scope:"Two original Float32 transforms, local order plate then bolt. Not the full-world tie order.",s:p.indices[2],original,disabled,restored}));
w.free();
