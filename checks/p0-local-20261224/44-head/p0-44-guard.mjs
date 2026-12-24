// P0-44. Native differential through the first/last retained solids and package join.
import * as T from "three";
import assert from "node:assert/strict";
import {open,V,id,sealed,sha,put} from "./p0-44-lib.mjs";
import {readFileSync as read} from "node:fs";
const mode=process.argv[2],trial=mode==="head";assert(trial||mode==="base");
process.env.NODE_ENV="production";
globalThis.location=new URL("https://appassets.androidplatform.net/index.html");
const {v,R,src,load,railFrame,track}=await open(trial);
try{
 const {Physics,step}=await v.ssrLoadModule("/src/physics.ts");
 const {registerSealedCells,armSealedCells}=await v.ssrLoadModule("/src/world/sealed-cells.ts");
 const {createRailCart}=await load("rail-cart"),{bogieOffsets}=await load("rail-volume");
 const phys=new Physics(),w=phys.world,canvas={dataset:{}},scene=new T.Scene(),offset=w.colliders.len();
 const stage=src.installUndergroundChain(id,sealed,phys,scene),all=w.colliders.getAll().slice(offset),lane=stage.line.routes.main;
 assert.equal(all.length,trial?12460:14467);assert.equal(w.timestep,Math.fround(step));assert.equal(step,1/60);
 const mesh=stage.meshBounds??new Map(),targets=track(stage.line).filter(r=>r.role==="plate"&&r.s>=241.3018&&r.s<242).map(r=>r.position.toArray());
 assert.equal(mesh.size,518);
 const kept={steel:stage.steel.size,footing:stage.footing.size,roadbed:stage.roadbed.size,buffer:stage.buffers.length};
 const shell={meshes:mesh.size,boxes:0,triangles:0};
 for(const [h] of mesh){
  const c=w.getCollider(h);
  assert.equal(c.vertices().length%24,0);assert.equal(c.indices().length,36*c.vertices().length/24);
  shell.boxes+=c.vertices().length/24;shell.triangles+=c.indices().length/3;
 }
 assert.equal(shell.boxes,17964);
 const view=[];scene.getObjectByName(id).traverse(m=>{if(m.isInstancedMesh)view.push([m.name,m.count,m.material.type,m.material.color.getHex(),sha(new Uint8Array(m.instanceMatrix.array.buffer))])});
 const visualHash=sha(JSON.stringify(view)),sameSeal=stage.buffers.map((h,j)=>{
  const f=railFrame(lane.at(j?lane.lengthM:0)),dir=f.f.clone().multiplyScalar(j?1:-1);
  const from=f.p.clone().addScaledVector(f.u,1.3).addScaledVector(dir,-.6);
  const hit=w.castRay(new R.Ray(from,dir),1,true,undefined,undefined,undefined,undefined,c=>c.handle===h&&c.isEnabled()&&!c.isSensor());
  assert(hit);return hit.timeOfImpact;
 });
 // Original bogie acceptance on both running surfaces at every emitted
 // span centre and edge joint. No vehicle grant or mounting on the closed line.
 const edges=[],failedKeys=[];
 const full={rays:0,failed:0,minNormalY:1,maxError:0,examples:[]};
 for(const edge of lane.edges){
   const n=Math.ceil(edge.lengthM/.37),e={id:edge.id,s:edge.s0,n,bank:0,slope:0,failed:0};edges.push(e);
   for(let i=0;i<=2*n;i++)for(const side of [-.53,.53]){
     const s=edge.s0+edge.lengthM*i/(2*n);
     if(s<1||s>lane.lengthM-1)continue; // physical buffer footprint
     const f=railFrame(lane.at(s)),p=f.p.clone().addScaledVector(f.right,side);p.y+=.38;
     const hit=w.castRayAndGetNormal(new R.Ray(p,new V(0,-1,0)),.29,true,undefined,undefined,undefined,undefined,c=>stage.steel.has(c.handle)&&c.isEnabled());
     full.rays++;e.bank=Math.max(e.bank,Math.abs(f.right.y));e.slope=Math.max(e.slope,Math.abs(f.f.y));
     if(!hit||hit.normal.y<.92||Math.abs(hit.timeOfImpact-.174)>.024){
       full.failed++;e.failed++;failedKeys.push(full.rays);if(full.examples.length<8)full.examples.push([s,side,hit?.normal.y,hit?.timeOfImpact]);
     }
     if(hit){full.minNormalY=Math.min(full.minNormalY,hit.normal.y);full.maxError=Math.max(full.maxError,Math.abs(hit.timeOfImpact-.174))}
   }
 }

 const contact=[];
 for(const axle of bogieOffsets)for(const side of [-.53,.53]){
 const s=240.91423238633539+axle,f=railFrame(lane.at(s)),p=f.p.clone().addScaledVector(f.right,side);p.y+=.38;
 const h=w.castRayAndGetNormal(new R.Ray(p,new V(0,-1,0)),.29,true,undefined,undefined,undefined,undefined,c=>stage.steel.has(c.handle)&&c.isEnabled());
 const c=h.collider;
 contact.push({s,side,bank:f.right.y,slope:f.f.y,y:h.normal.y,d:h.timeOfImpact,center:c.translation(),half:c.halfExtents(),rotation:c.rotation()});
 }
 // Sample each new upward-facing end at the real wheel lateral offset.
 // The force-bearing surface is checked using the production support guard.
 const {headRuns}=await v.ssrLoadModule("/studio/forge/p0-head-runs.ts");
 const gen=headRuns(stage.line),parts=track(stage.line),seams=[];
 for(const p of parts)if(p.role==="head")gen.collect(p);
 gen.finish((b,id,hand,row,i,n)=>{
   if(n<2)return;
   const e=lane.edges.find(z=>z.id===id),unit=e.lengthM/row.length,mid=e.s0+(i+n/2)*unit;
   const fm=railFrame(lane.at(mid)),side=Math.sign(b.p.clone().sub(fm.p).dot(fm.right))*.53;
   const inv=b.q.clone().invert(),down=new V(0,-1,0).applyQuaternion(inv),end=-Math.sign(down.x);
   if(end===0)return;
   const origin=s=>{const f=railFrame(lane.at(s));return f.p.clone().addScaledVector(f.right,side).add(new V(0,.38,0))};
   // Aim just inside the upper edge of this end, not at an arbitrary track centre.
   const at=s=>{
     const p=origin(s).sub(b.p).applyQuaternion(inv);
     return p.x+down.x*(b.size[1]/2-.00025-p.y)/down.y-end*b.size[0]/2;
   };
   let lo=mid+end*n*unit/2-.22,hi=lo+.44;
   assert(at(lo)<0&&at(hi)>0);
   for(let j=0;j<20;j++){const m=(hi+lo)/2;if(at(m)<0)lo=m;else hi=m}
   const s=(lo+hi)/2;
   const h=w.castRayAndGetNormal(new R.Ray(origin(s),new V(0,-1,0)),.29,true,undefined,undefined,undefined,undefined,c=>stage.steel.has(c.handle)&&c.isEnabled());
   const ok=!!h&&h.normal.y>=.92&&Math.abs(h.timeOfImpact-.174)<=.024;
   seams.push([s,side,ok,h?.normal.y,h?.timeOfImpact]);
 });
 const signature=sha(JSON.stringify(seams.map(a=>a.slice(0,2))));
 const guard={samples:seams.length,signature,fail:seams.filter(a=>!a[2]).length};
 const old=trial?JSON.parse(read("checks/p0/44-end-base.json","utf8")):seams;
 if(!trial)put("44-end-base",seams);
 assert.equal(seams.length,748);assert.equal(signature,sha(JSON.stringify(old.map(a=>a.slice(0,2)))));
 const lost=seams.map((x,j)=>[x,old[j]]).filter(([x,y])=>!x[2]&&y[2]);
 guard.baseFailures=old.filter(a=>!a[2]).length;guard.newFailures=lost.length;guard.examples=lost.slice(0,4);
 const ref=JSON.parse(read("checks/p0/44-diag-base.json","utf8")).failedKeys;
 guard.newGridFailures=failedKeys.filter(x=>!ref.includes(x)).length;guard.sameGrid=JSON.stringify(ref)===JSON.stringify(failedKeys);
 put("44-guard-"+mode,{guard,full,contact,failedKeys});console.log(JSON.stringify({mode,guard,contact:contact.map(h=>h.y)}));
 w.free();
}finally{await v.close()}