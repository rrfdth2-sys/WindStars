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
 assert.equal(all.length,trial?11529:14467);assert.equal(w.timestep,Math.fround(step));assert.equal(step,1/60);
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
 put("44-diag-"+mode,{edges,failedKeys,contact,full});
 console.log(JSON.stringify(contact.map(({s,side,bank,slope,y,d,half})=>[s,side,bank,slope,y,d,half.x])));
 if(!trial)console.log(JSON.stringify(edges.map(e=>[Math.round(e.s),e.n,+e.bank.toFixed(3),+e.slope.toFixed(3),e.failed])));
 w.free();
}finally{await v.close()}
