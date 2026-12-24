// P0-27 gameplay acceptance. Run in the isolated P0-23 and P0-24 work copies.
import * as T from "three";
import assert from "node:assert/strict";
import {open,V,id,sealed,sha,put} from "./p0-100-lib.mjs";
import {readFileSync as read} from "node:fs";
const mode=process.argv[2],trial=mode==="bend";assert(["solid","bend"].includes(mode));
process.env.NODE_ENV="production";
globalThis.location=new URL("https://appassets.androidplatform.net/index.html");
const {v,R,src,load,railFrame}=await open(trial);
try{
 const {Physics,step}=await v.ssrLoadModule("/src/physics.ts");
 const {registerSealedCells,armSealedCells}=await v.ssrLoadModule("/src/world/sealed-cells.ts");
 const {createRailCart}=await load("rail-cart"),{bogieOffsets}=await load("rail-volume");
 const phys=new Physics(),w=phys.world,canvas={dataset:{}},scene=new T.Scene(),offset=w.colliders.len();
 const stage=src.installUndergroundChain(id,sealed,phys,scene),all=w.colliders.getAll().slice(offset),lane=stage.line.routes.main;
 assert.equal(all.length,trial?49666:52211);assert.equal(w.timestep,Math.fround(step));assert.equal(step,1/60);
 const shell={meshes:0,boxes:0,triangles:0,openEdges:0,inverted:0};
 // Each source box must independently form a closed, outward oriented surface.
 if(trial)for(const h of stage.meshBounds.keys()){
  const c=w.getCollider(h),vv=c.vertices(),idx=c.indices();shell.meshes++;
  assert.equal(vv.length%24,0);assert.equal(idx.length,36*vv.length/24);
  for(let i=0;i<vv.length/24;i++){
   const xyz=k=>new V().fromArray(vv,3*k),mid=new V(),edges=new Map();
   for(let k=0;k<8;k++)mid.add(xyz(i*8+k));mid.multiplyScalar(1/8);
   for(let k=36*i;k<36*(i+1);k+=3){
    const q=[idx[k],idx[k+1],idx[k+2]];assert(q.every(t=>Math.floor(t/8)===i));
    const [a,b,d]=q.map(xyz);
    if(b.sub(a).cross(d.sub(a)).dot(a.clone().sub(mid))<=0)shell.inverted++;
    for(let n=0;n<3;n++){
     const x=q[n],y=q[(n+1)%3],key=Math.min(x,y)+"/"+Math.max(x,y),val=edges.get(key)??[0,0];
     val[0]++;val[1]+=x<y?1:-1;edges.set(key,val);
    }
    shell.triangles++;
   }
   for(const [count,balance] of edges.values())if(count!==2||balance!==0)shell.openEdges++;
   shell.boxes++;
  }
 }
 assert(!shell.openEdges&&!shell.inverted&&shell.boxes===(trial?1948:0));
 registerSealedCells(w,all.map(c=>c.handle),[...stage.buffers],stage.meshBounds);armSealedCells(phys,canvas);
 const at=s=>railFrame(lane.at(s)),up=new V(0,1,0),down=new V(0,-1,0),walk=[];
 const readState=()=>{const q=canvas.__p0SealedRead();return {steps:q.steps,buffers:q.buffers,fallback:q.fallback,predicted:q.predicted,active:q.active}};
 const start=readState();
 // Actual Physics.move including terrain streaming, walking controller, autostep,
 // snap and the original world step. Only the intended walking velocity is scripted.
 for(const [s,x] of [[359.33,0],[453.30,1.43],[459.33,-1.43]]){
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
 const drives=[];
 for(const [s,mark,order] of [[357.7,360.4,"brake"],[451.4,454.45,"brake"],[457.4,460.3,"emergency"]]){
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
 const out={mode,engine:R.version(),dt:w.timestep,stock:all.length,visualParts:stage.partCount,shell,start,walk,stats,drives,finish,rideSHA256:sha(ride)};
 put("27-"+mode,out);
 console.log(JSON.stringify({mode,shell,walk:walk.map(m=>[m.s,m.canStand,m.rows.at(-1).slice(0,5),m.rows.filter(x=>x[4]).length]),stats,drives:drives.map(d=>d.final),finish}));
 w.free();
}finally{await v.close()}
