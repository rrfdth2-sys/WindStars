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
 registerSealedCells(w,all.map(c=>c.handle),[...stage.buffers],stage.meshBounds);armSealedCells(phys,canvas);
 const at=s=>railFrame(lane.at(s)),up=new V(0,1,0),down=new V(0,-1,0),walk=[];
 const readState=()=>{const q=canvas.__p0SealedRead();return {steps:q.steps,buffers:q.buffers,fallback:q.fallback,predicted:q.predicted,active:q.active}};
 const start=readState();
 // Production RailCart stepping. Diagnostic query reproduces the closed-sample
 // body and bogie guards, and provides no service, driver seat or route grant.
 const ride=read("src/cartography/m02-world-ride.ts","utf8");
 for(const t of ["chassisThicknessM=.14,chassisCenterM=.44","chassisCenterM-chassisThicknessM/2-.018","sampleTop=2.775",
  "new R.Cuboid(1.70,(sampleTop-occupiedEnvelopeBottom)/2,1.145)","Math.ceil(length/.26)","bodyShape,.022,1,true",
  "hit.normal.y<.92||Math.abs(hit.timeOfImpact-.174)>.024"])assert(ride.includes(t),t);
 const shape=new R.Cuboid(1.7,(2.775-.352)/2,1.145),pos=f=>new V(0,(2.775+.352)/2,0).applyQuaternion(f.q).add(f.p);
 const solid=c=>c.handle!==phys.capsule.handle&&!c.isSensor()&&c.isEnabled();
 const stats={wheel:0,maxError:0,minNormal:1,sweeps:0,overlaps:0,failures:[]};
 function probe(a,b){
  const len=Math.abs(b-a),n=Math.max(1,Math.ceil(len/.26));
  let prev=at(a);phys.stream(prev.p);
  const fail=why=>{if(stats.failures.length<8)stats.failures.push([a,b,why]);return {freeM:0,blockerId:why}};
  for(const axle of bogieOffsets)for(const side of [-.53,.53]){
   const f=at(b+axle),origin=f.p.clone().addScaledVector(f.right,side).addScaledVector(up,.38);
   const h=w.castRayAndGetNormal(new R.Ray(origin,down),.29,true,undefined,undefined,undefined,undefined,c=>stage.steel.has(c.handle)&&c.isEnabled());
   stats.wheel++;if(h&&h.normal.y<.92)hits.push({s:b+axle,side,normalY:h.normal.y,toi:h.timeOfImpact,half:h.collider.halfExtents()});
   if(!h||h.normal.y<.92||Math.abs(h.timeOfImpact-.174)>.024)return fail("support");
   stats.maxError=Math.max(stats.maxError,Math.abs(h.timeOfImpact-.174));stats.minNormal=Math.min(stats.minNormal,h.normal.y);
  }
  for(let j=1;j<=n;j++){
   const f=at(a+(b-a)*j/n),start=pos(prev),end=pos(f);stats.sweeps++;
   if(w.castShape(start,prev.q,end.clone().sub(start),shape,.022,1,true,undefined,undefined,undefined,undefined,solid))return fail("sweep");
   stats.overlaps++;if(w.intersectionWithShape(end,f.q,shape,undefined,undefined,undefined,undefined,solid))return fail("overlap");
   prev=f;
  }
  return {freeM:len,blockerId:null};
 }

 // Reproduce one new support rejection using the unmodified cart's own
 // stationary 1.25 m look-ahead and front bogie. No movement grant.
 const hits=[],goal=JSON.parse(read("checks/p0/44-guard-head.json","utf8")).guard.examples[0][0][0];
 const startM=goal-Math.max(...bogieOffsets)-1.25;
 const cart=createRailCart(stage.line,probe,{fixedLane:"main",startM});
 assert(cart.input("power"));
 const trace=[];
 for(let i=0;i<6;i++){
   cart.step(step);const t=cart.view();trace.push([t.tick,t.s,t.v,t.reason,t.blockedBy]);
 }
 const out={mode,startM,goal,bogieOffsets,stock:all.length,dt:w.timestep,visualHash,sameSeal,hits,stats,trace,finish:readState(),rideSHA256:sha(ride),cartSHA256:sha(read("src/cartography/rail-cart.ts"))};
 put("44-stop-"+mode,out);
 console.log(mode,trace[0],trace.at(-1),hits[0],stats.wheel,stats.sweeps);
 w.free();
}finally{await v.close()}
