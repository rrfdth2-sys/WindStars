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
 const full={rays:0,failed:0,minNormalY:1,maxError:0,examples:[]};
 for(const edge of lane.edges){
   const n=Math.ceil(edge.lengthM/.37);
   for(let i=0;i<=2*n;i++)for(const side of [-.53,.53]){
     const s=edge.s0+edge.lengthM*i/(2*n);
     if(s<1||s>lane.lengthM-1)continue; // physical buffer footprint
     const f=railFrame(lane.at(s)),p=f.p.clone().addScaledVector(f.right,side);p.y+=.38;
     const hit=w.castRayAndGetNormal(new R.Ray(p,new V(0,-1,0)),.29,true,undefined,undefined,undefined,undefined,c=>stage.steel.has(c.handle)&&c.isEnabled());
     full.rays++;
     if(!hit||hit.normal.y<.92||Math.abs(hit.timeOfImpact-.174)>.024){
       full.failed++;if(full.examples.length<8)full.examples.push([s,side,hit?.normal.y,hit?.timeOfImpact]);
     }
     if(hit){full.minNormalY=Math.min(full.minNormalY,hit.normal.y);full.maxError=Math.max(full.maxError,Math.abs(hit.timeOfImpact-.174))}
   }
 }
 registerSealedCells(w,all.map(c=>c.handle),[...stage.buffers],stage.meshBounds);armSealedCells(phys,canvas);
 const at=s=>railFrame(lane.at(s)),up=new V(0,1,0),down=new V(0,-1,0),walk=[];
 const readState=()=>{const q=canvas.__p0SealedRead();return {steps:q.steps,buffers:q.buffers,fallback:q.fallback,predicted:q.predicted,active:q.active}};
 const start=readState();
 // Actual Physics.move including terrain streaming, walking controller, autostep,
 // snap and the original world step. Only the intended walking velocity is scripted.
 for(const [s,x] of (trial?[[40.06,0],[240.70,-1.43],[758.12,1.43],[961.28,0],[454.186,-.53]]:[[454.186,-.53]])){
  const f=at(s),dir=f.f.clone().setY(0).normalize(),p=f.p.clone().addScaledVector(f.right,x);
  phys.stream(p);const floor=phys.surface(p.x,p.y,p.z);p.y=floor+.02;
  const body=p.clone().addScaledVector(up,.86);
  phys.body.setTranslation(body,true);phys.body.setNextKinematicTranslation(body);
  w.propagateModifiedBodyPositionsToColliders();w.updateSceneQueries();
  const p0=p.clone(),rows=[];let vy=0;
  for(let k=0;k<40;k++){
   const speed=k<34?3:0,vel=dir.clone().multiplyScalar(speed);
   vel.y=phys.grounded?-.7-.085*speed:vy-9.81*step;
   phys.move(p,vel,(start.steps+walk.length*40+k)*step);vy=vel.y;
   const diff=p.y-phys.surface(p.x,p.y,p.z);
   const obstacle=w.intersectionWithShape(phys.body.translation(),{x:0,y:0,z:0,w:1},new R.Capsule(.56,.3),undefined,undefined,phys.capsule);
   rows.push([+phys.grounded,+phys.wall,p.clone().sub(p0).dot(dir),diff,+!!obstacle,...p.toArray()]);
  }
  walk.push({s,x,floor,canStand:phys.canStand(p),state:readState(),rows});
 }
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
   stats.wheel++;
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
 if(!trial){
   put('44-base',{mode,full,walk,visualHash,sameSeal,start,stock:all.length,visualParts:stage.partCount});
   console.log(JSON.stringify({mode,full,walk:walk[0].rows.at(-1),start}));
 }else{
 const drives=[];
 for(const [s,mark,order] of [[38.4,40.9,"brake"],[239.1,241.6,"brake"],[756.5,759.0,"emergency"],[959.6,962.2,"brake"]]){
  const cart=createRailCart(stage.line,probe,{fixedLane:"main",startM:s});
  const deny=!cart.input("siding")&&cart.view().denied==="FIXED_LANE";assert(cart.input("power"));
  let braking=null,peak=0;const samples=[];
  for(let k=0;k<310;k++){
   const a=cart.view();if(!braking&&a.s>=mark){braking=[a.tick,a.s,a.v];assert(cart.input(order))}
   cart.step(step);const q=cart.view();peak=Math.max(peak,q.v);
   if(k%10===0||q.blockedBy||q.v===0&&braking)samples.push([q.tick,q.s,q.v,q.reason]);
   if(q.blockedBy||q.reason==="QUERY_FAULT"||braking&&q.v===0)break;
  }
  const q=cart.view();
  drives.push({s,mark,deny,order,peak,braking,final:[q.tick,q.s,q.v,q.reason,q.blockedBy],interventions:q.safetyInterventions,samples});
 }
 const finish=readState();
 // Public switches remain inaccessible on this sealed alignment. Probe the
 // two side passages and the civil/terminal joints without changing authority.
 const clear={stations:0,rays:0,failures:[],minWall:9,minRoof:9};
 const ray=(from,dir,max)=>w.castRay(new R.Ray(from,dir),max,true,undefined,undefined,phys.capsule,undefined,c=>!c.isSensor()&&c.isEnabled());
 for(const s of [16,16.7,...lane.edges.slice(1).map(e=>e.s0),...lane.edges.map(e=>(e.s0+e.s1)/2),lane.lengthM-16.7,lane.lengthM-16]){
  const f=at(s),o=f.p.clone().addScaledVector(f.u,1.35);
  for(const side of [-1,1]){
   const wall=ray(o,f.right.clone().multiplyScalar(side),3);
   const d=wall?.timeOfImpact??0;clear.rays++;clear.minWall=Math.min(clear.minWall,d);
   if(d<1.92||d>2.48)clear.failures.push([s,"wall",side,d]);
   const p=f.p.clone().addScaledVector(f.right,side*1.43).addScaledVector(f.u,.5);
   const hit=ray(p,f.u.clone().negate(),1.3);clear.rays++;
   if(!hit||!stage.roadbed.has(hit.collider.handle)||hit.timeOfImpact<.68||hit.timeOfImpact>1.04)clear.failures.push([s,"foot",side,hit?.timeOfImpact]);
  }
  const roof=ray(o,f.u,2.7),h=roof?.timeOfImpact??0;clear.rays++;clear.minRoof=Math.min(clear.minRoof,h);
  if(h<1.7||h>2.15)clear.failures.push([s,"roof",h]);clear.stations++;
 }

 // Synthetic storage only. Use the actual save reader, location and restore methods.
 // Avoid the display-only texture initializer in Node. No renderer is used.
 globalThis.document={createElement(tag){assert.equal(tag,"canvas");return {getContext(){return {createRadialGradient(){return {addColorStop(){}}},fillRect(){}}}}}};
 const {WorldCore}=await v.ssrLoadModule("/src/world/world.ts");
 const {SaveBook,migrate,SLOT,SITE_IDS}=await v.ssrLoadModule("/src/core/save.ts");
 const {sites,ground}=await v.ssrLoadModule("/src/land.ts");
 const {districts}=await load("active"),{networkId,layout}=await load("layout");
 const {belowIds}=await v.ssrLoadModule("/src/world/strata.ts");
 const origins=new Map();
 SITE_IDS.forEach((k,i)=>{const [,x,z]=sites[i];origins.set(k,new V(x,i===2?36:ground(x,z),z))});
 for(const d of districts)origins.set(networkId(d.id),new V());
 for(const f of layout.features)if(["tunnel","portal","island","lift"].includes(f.kind))origins.set(networkId(f.id),new V(...f.points[0].slice(0,3)));
 origins.set(belowIds["L-1"],new V(-144,-9.7,-90));origins.set(belowIds["L-2"],new V(-144,-26,-145));
 const core=Object.assign(Object.create(WorldCore.prototype),{phys,origins,structures:[]});
 const inspect=(name,position)=>{
  let writes=0;const input=JSON.stringify({...migrate({open:[0],found:[]}),position});
  const book=new SaveBook({getItem:k=>k===SLOT?input:null,setItem(){writes++}});
  const pos=book.writable&&book.data.position?core.restore(book.data.position):null;
  return {name,parsed:book.writable,originKnown:origins.has(position.region),accepted:!!pos,restoredY:pos?.y??null,writes};
 };
 const save=[],spawn=new V(0,ground(0,115),115),legal=core.locate(spawn,0);
 save.push(inspect("meadow",legal),inspect("invalid",{...legal,xyz:[9000,0,0]}));
 save.push(inspect("no-authority",{region:id,layer:"L-2",xyz:at(758.741946964589).p.toArray(),yaw:0}));
 for(const [name,p] of [["entry",at(40.71).p],["original-plate",new V(...targets[0])],["package",at(758.741946964589).p],["exit",at(961.84).p]]){
  save.push(inspect(name,core.locate(p,0)));
  save.push(inspect(name+"-forged",{region:belowIds["L-2"],layer:"L-2",xyz:p.clone().sub(origins.get(belowIds["L-2"])).toArray(),yaw:0}));
 }
 const out={mode,full,clear,kept,visualHash,sameSeal,save,engine:R.version(),dt:w.timestep,stock:all.length,visualParts:stage.partCount,shell,start,walk,stats,drives,finish,rideSHA256:sha(ride)};
 put("44-revised",out);console.log(JSON.stringify(full));
 console.log(JSON.stringify({mode,clear:{...clear,failures:clear.failures.slice(0,4)},save:save.map(s=>[s.name,s.parsed,s.accepted,s.restoredY]),shell,walk:walk.map(m=>[m.s,m.canStand,m.rows.at(-1).slice(0,5),m.rows.filter(x=>x[4]).length]),stats,drives:drives.map(d=>d.final),finish}));
 }
 w.free();
}finally{await v.close()}
