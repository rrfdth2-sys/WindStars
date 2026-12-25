/**
 * P0-50 playable collision prototype (native isolate; not a runtime patch).
 * Source @ e768c60b7231301c9dfad9fbabfe53f363a9690c; reconstructs original
 * public-to-project Forge source (52,211 parts/colliders), two exact checked-in
 * sealed batches, and P0-30 civilRuns from its archived runtime patch.
 * Does NOT reconstruct the private P0-49 full-world runtime or its active index.
 * P0-49 prior 14,467 Forge count is historical only, not this A/B baseline.
 *
 * Candidate B: preserve every render instance (52,211) and last/first edge solid
 * train parts, end stoppers, sealed source geometry and P0-30 solid civil work.
 * Ordinary 18 edges: drop 18,920 decorative web/base/plate/bolt colliders,
 * group bed/sleeper boxes into 159 local triangle meshes, and replace individual
 * rail-head solids with 160 continuous 6 m raised rail-surface meshes.
 * Width 0.110 m of proxy surface vs visual 0.077 m at rail head. No render change.
 * This intentionally does not preserve submillimetre manifolds/solid interior
 * semantics. The shape is only for game movement on ordinary sealed geometry.
 *
 * Usage from a checkout of this feature branch (Node 24, Rapier 0.17.3)
 *   node checks/p0-local-20261224/50-playable/p0-50-native.mjs
 *   node checks/p0-local-20261224/50-playable/p0-50-native.mjs --bench
 * Set WS_P0_50_DEPS to a compatible existing dependency root if required.
 * Read-only script, no network, no writes, no private assets.
 * Exact source and data fingerprints are checked before mounting.
 *
 * Evidence 2026-12-26 Beijing: actual Linux cloud native in-memory execution via
 * existing Node v24.24.0 and Rapier dependencies. No renderer or full game host.
 * A/B benchmark ABBA, all static colliders enabled and then a 32 m radius proxy
 * visibility window centered at 454.186 m; both true physical buffers retained.
 * Each case 8 warmup + 40 measured fixed steps with a scripted kinematic capsule,
 * explicit world.updateSceneQueries and four wheel support queries per step.
 * This is synthetic activation, not the production sealed-cells policy.
 * Time is cloud CPU wall clock, not user Windows/Android FPS or full-world timing.
 * Capsule uses Rapier controller, not project Physics.move or actual avatar.
 * RailCart uses original code; diagnostic RailProbe checks original wheel,
 * clearance/sweeps. No route grants, public boarding, actual lift, turnout,
 * real save persistence, camera/rendered image, long-term, Android or APK.
 * Original 742 support failures at sampled rail coordinates vs candidate zero;
 * the historical 49.094978 and 241.694232 m false-stop coordinates pass.
 * Collision count 52,211→7,784; same visual matrix/material signature.
 * Isolated tests pass; full game integration and promotion HOLD.
 * This file alone changes. No production/app source, map, B25, or PR changed.
 */
import {createRequire} from "node:module";
import {posix as path,resolve} from "node:path";
import {readFileSync} from "node:fs";
import {fileURLToPath,pathToFileURL} from "node:url";
import {createHash} from "node:crypto";
import {performance} from "node:perf_hooks";
import assert from "node:assert/strict";
const root=fileURLToPath(new URL("../../../",import.meta.url)),deps=process.env.WS_P0_50_DEPS||root;
const nr=createRequire(resolve(deps,"package.json")),ts=nr("typescript"),T=nr("three");
const {default:R}=await import(pathToFileURL(resolve(deps,"node_modules/@dimforge/rapier3d-compat/rapier.es.js")).href);
await R.init();assert.equal(R.version(),"0.17.3");
const paths=["src/cartography/rail-line.ts","src/cartography/rail-volume.ts","src/cartography/rail-fixed-track.ts","src/cartography/rail-cart.ts","studio/forge/m02-underground-batch.ts"];
const sources=Object.fromEntries(paths.map(p=>[p,readFileSync(resolve(root,p),"utf8").replace(/\r\n/g,"\n")]));
const civilPatch=readFileSync(resolve(root,"checks/p0-local-20261224/30-civil/runtime-from-29.patch"),"utf8").replace(/\r\n/g,"\n");
sources["studio/forge/p0-civil-runs.ts"]=civilPatch.split("+++ b/studio/forge/p0-civil-runs.ts\n")[1].split("\n").filter(l=>l.startsWith("+")).map(l=>l.slice(1)).join("\n");
const batches=["bluedepth-west-trunk.candidate","bluedepth-northwest-arc.candidate"].map(n=>JSON.parse(readFileSync(resolve(root,"studio/examples/m02/"+n+".json"),"utf8")));
const sha=x=>createHash("sha256").update(x).digest("hex");
assert.equal(sha(JSON.stringify(sources)),"224a4ac48c3a21b753a730cd5cbe502cf8c44bc2fe974d72ea3859241119cc8e","source differs from tested origin; do not apply blindly");
assert.equal(sha(JSON.stringify(batches)),"2f2ec69b03962adbdfdac3458cf2e192a0f4e255c526da16699ee80a611242fe","construction coordinates differ from tested origin");
const cache={};function req(p){if(cache[p])return cache[p].exports;const module={exports:{}};cache[p]=module;const code=ts.transpileModule(sources[p],{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;new Function("require","exports","module",code)(name=>name==="three"?T:name==="@dimforge/rapier3d-compat"?{__esModule:true,default:R}:req(path.normalize(path.join(path.dirname(p),name+".ts"))),module.exports,module);return module.exports;}
const src=req("studio/forge/m02-underground-batch.ts"),{civilRuns}=req("studio/forge/p0-civil-runs.ts"),{mountRailTrack}=req("src/cartography/rail-fixed-track.ts"),{railFrame,railHeadTopM,bogieOffsets}=req("src/cartography/rail-volume.ts"),{createRailCart}=req("src/cartography/rail-cart.ts");
const id="m02.forge.recovered.closed-survey",chain=src.compileUndergroundChain(id,batches),lane=chain.line.routes.main,V=T.Vector3;

function buildLite(){
 const w=new R.World({x:0,y:-9.81,z:0}),scene=new T.Scene(),root=new T.Group();root.name=id;scene.add(root);
 const steel=new Set(),footing=new Set(),roadbed=new Set(),boxes=new Map(),records=[],meshBounds=new Map(),types={solidTrack:0,walkMesh:0,railStrip:0,civil:0,buffers:0}, stats={removedDecorative:0,pooledBeds:0,pooledTies:0,pooledHeads:0};
 const draw=(p,q,size,color)=>{const list=boxes.get(color)??[];list.push(new T.Matrix4().compose(p,q,new V(...size)));boxes.set(color,list)};
 const solid=(p,q,size,type)=>{ const c=w.createCollider(R.ColliderDesc.cuboid(...size.map(x=>x/2)).setTranslation(p.x,p.y,p.z).setRotation(q));records.push({c,p:p.clone(),r:Math.hypot(...size)/2});types[type]++;return c.handle };
 const newMesh=(v,indices,kind)=>{const c=w.createCollider(R.ColliderDesc.trimesh(new Float32Array(v),new Uint32Array(indices)));const lo=new V(Infinity,Infinity,Infinity),hi=new V(-Infinity,-Infinity,-Infinity);for(let i=0;i<v.length;i+=3){let p=new V(v[i],v[i+1],v[i+2]);lo.min(p);hi.max(p)} const p=lo.clone().lerp(hi,.5),r=p.distanceTo(hi);records.push({c,p,r});meshBounds.set(c.handle,{p,r});types[kind]++;return c.handle};
 const parts=[];mountRailTrack(chain.line,[],()=>false,true,null,p=>{if(p.kind!=="support"){parts.push(p);draw(p.position,p.rotation,p.size,p.color)}},root);
 const endEdges=new Set([lane.edges[0].id,lane.edges.at(-1).id]); const chunks=new Map(); let j=0;
 function trackPart(e,s,k){
  const p=parts[j++];assert.equal(p.id,e.id);assert.equal(p.kind,k);
  if(endEdges.has(e.id)){let h=solid(p.position,p.rotation,p.size,"solidTrack");if(k==="steel")steel.add(h);return}
  const key=e.id+"@"+Math.floor(s/6),chunk=chunks.get(key)??{v:[],indices:[]};chunks.set(key,chunk);
  if(k==="steel"&&p.color===0xc1d4d3){stats.pooledHeads++;return}
  if(k==="bed"||k==="tie"&&(p.color===0x71564a||p.color===0x7c6152)){
   const ix=chunk.v.length/3,[x,y,z]=p.size.map(a=>a/2);const vs=[[-x,-y,-z],[-x,-y,z],[-x,y,-z],[-x,y,z],[x,-y,-z],[x,-y,z],[x,y,-z],[x,y,z]];
   for(let a of vs){let p0=new V(...a).applyQuaternion(p.rotation).add(p.position);chunk.v.push(...p0.toArray())}
   chunk.indices.push(...[0,1,2,1,3,2,4,6,5,5,6,7,0,4,1,1,4,5,2,3,6,3,7,6,0,2,4,2,6,4,1,5,3,3,5,7].map(a=>a+ix));
   if(k==="bed")stats.pooledBeds++;else stats.pooledTies++;
  }else stats.removedDecorative++;
 }
 for(const e of lane.edges){
   const n=Math.ceil(e.lengthM/.37);for(let k=0;k<n;k++)for(let q=0;q<8;q++)trackPart(e,(k+.5)*e.lengthM/n,q<6?"steel":"bed");
   for(let s=.22;s<e.lengthM;s+=.62)for(let q=0;q<7;q++)trackPart(e,s,"tie");
   if(!endEdges.has(e.id)){
    for(let s=0;s<e.lengthM;s+=6){
     const stop=Math.min(s+6,e.lengthM),n=Math.max(1,Math.ceil((stop-s)/.18)),verts=[],faces=[];
     for(const side of [-1,1]){
      const off=verts.length/3;
      for(let k=0;k<=n;k++){
       const f=railFrame(e.at(s+(stop-s)*k/n)),ctr=f.p.clone().addScaledVector(f.right,.53*side).addScaledVector(f.u,railHeadTopM);
       for(const sign of [-1,1])verts.push(...ctr.clone().addScaledVector(f.right,sign*.055).toArray());
       if(k){const a=off+(k-1)*2,b=a+2;faces.push(a,a+1,b,a+1,b+1,b)}
      }
     }
     steel.add(newMesh(verts,faces,"railStrip"));
    }
   }
 }
 assert.equal(j,parts.length);
 for(const ch of chunks.values())if(ch.v.length)newMesh(ch.v,ch.indices,"walkMesh");
 civilRuns(lane,chain.regions,draw,({p,q,size},kind)=>{const h=solid(p,q,size,"civil");if(kind===0)footing.add(h);if(kind===1)roadbed.add(h)});
 const buffers=[0,lane.lengthM].map(s=>{const f=railFrame(lane.at(s)),p=f.p.clone().addScaledVector(f.u,1.3),size=[.32,3.20,4.1];draw(p,f.q,size,0x43494e);return solid(p,f.q,size,"buffers")});
 const g=new T.BoxGeometry(1,1,1);
 for(const [color,items] of boxes){const inst=new T.InstancedMesh(g,new T.MeshLambertMaterial({color}),items.length);items.forEach((m,i)=>inst.setMatrixAt(i,m));inst.computeBoundingSphere();root.add(inst)}
 w.updateSceneQueries();
 return {w,scene,stage:{line:chain.line,steel,footing,roadbed,buffers,partCount:[...boxes.values()].reduce((n,ls)=>n+ls.length,0)},records,meshBounds,types,stats};
}
function buildBase(){
 const w=new R.World({x:0,y:-9.81,z:0}),scene=new T.Scene(),stage=src.installUndergroundChain(id,batches,{world:w},scene);
 const records=w.colliders.getAll().map(c=>{const p=c.translation(),h=c.halfExtents();return {c,p:new V(p.x,p.y,p.z),r:Math.hypot(h.x,h.y,h.z)}});
 return {w,scene,stage,records};
}
function visual(x){const lists=[];x.scene.getObjectByName(id).traverse(m=>{if(m.isInstancedMesh)lists.push([m.count,m.material.type,m.material.color.getHex(),sha(new Uint8Array(m.instanceMatrix.array.buffer))])});return {count:lists.reduce((n,a)=>n+a[0],0),hash:sha(JSON.stringify(lists)),groups:lists.length};}
const up=new V(0,1,0),down=new V(0,-1,0),at=s=>railFrame(lane.at(s));
function fullRay(x){
 const {w,stage}=x;const out={rays:0,failed:0,failExamples:[],minNormal:1,maxErr:0,ordinary:0,ordinaryFailed:0,known:[]},ray=(s,side)=>{const f=at(s),p=f.p.clone().addScaledVector(f.right,side);p.y+=.38;
 return w.castRayAndGetNormal(new R.Ray(p,down),.29,true,undefined,undefined,undefined,undefined,c=>stage.steel.has(c.handle)&&c.isEnabled())};
 for(const e of lane.edges){const n=Math.ceil(e.lengthM/.37);for(let i=0;i<=2*n;i++)for(const side of [-.53,.53]){
  const s=e.s0+e.lengthM*i/(2*n);if(s<1||s>lane.lengthM-1)continue;
  const h=ray(s,side),fail=!h||h.normal.y<.92||Math.abs(h.timeOfImpact-.174)>.024;const ordinary=e!==lane.edges[0]&&e!==lane.edges.at(-1); out.rays++;if(ordinary)out.ordinary++;
  if(fail){out.failed++;if(ordinary)out.ordinaryFailed++;if(out.failExamples.length<5)out.failExamples.push([s,side,h?.normal.y??null,h?.timeOfImpact??null])}
  if(h){out.minNormal=Math.min(out.minNormal,h.normal.y);out.maxErr=Math.max(out.maxErr,Math.abs(h.timeOfImpact-.174))}
 }}
 for(let s of [49.094978,241.694232,454.186,758.741946964589])for(const side of [-.53,.53]){const h=ray(s,side);out.known.push([s,side,h?.normal.y??null,h?.timeOfImpact??null])}
 return out;
}
function checks(x){
 const {w,stage}=x;const shape=new R.Cuboid(1.7,(2.775-.352)/2,1.145),pos=f=>new V(0,(2.775+.352)/2,0).applyQuaternion(f.q).add(f.p),solid=c=>!c.isSensor()&&c.isEnabled();
 const stats={wheel:0,sweeps:0,overlap:0,failures:[]};
 function probe(a,b){const len=Math.abs(b-a),n=Math.max(1,Math.ceil(len/.26));let prev=at(a);const fail=why=>{if(stats.failures.length<8)stats.failures.push([a,b,why]);return {freeM:0,blockerId:why}};
  for(const axle of bogieOffsets)for(const side of [-.53,.53]){const f=at(b+axle),origin=f.p.clone().addScaledVector(f.right,side).addScaledVector(up,.38);const h=w.castRayAndGetNormal(new R.Ray(origin,down),.29,true,undefined,undefined,undefined,undefined,c=>stage.steel.has(c.handle)&&c.isEnabled());stats.wheel++;if(!h||h.normal.y<.92||Math.abs(h.timeOfImpact-.174)>.024)return fail("support")}
  for(let j=1;j<=n;j++){const f=at(a+(b-a)*j/n),start=pos(prev),end=pos(f);stats.sweeps++;if(w.castShape(start,prev.q,end.clone().sub(start),shape,.022,1,true,undefined,undefined,undefined,undefined,solid))return fail("sweep");stats.overlap++;if(w.intersectionWithShape(end,f.q,shape,undefined,undefined,undefined,undefined,solid))return fail("overlap");prev=f}
  return {freeM:len,blockerId:null};
 }
 const drives=[];
 for(const [s,mark,order] of [[47.064978,49.6,"brake"],[38.4,40.9,"brake"],[239.1,241.6,"brake"],[756.5,759,"emergency"],[959.6,962.2,"brake"]]){
  const cart=createRailCart(stage.line,probe,{fixedLane:"main",startM:s});const deny=!cart.input("siding")&&cart.view().denied==="FIXED_LANE";assert(cart.input("power"));
  let braking=null,peak=0,runs=0;for(let k=0;k<310;k++){const a=cart.view();if(!braking&&a.s>=mark){braking=[a.tick,a.s,a.v];assert(cart.input(order))}cart.step(1/60);const q=cart.view();if(q.reason==="RUN")runs++;peak=Math.max(peak,q.v);if(q.blockedBy||q.reason==="QUERY_FAULT"||braking&&q.v===0)break}
  const q=cart.view();drives.push({s,mark,order,deny,peak,runs,braking,final:[q.tick,q.s,q.v,q.reason,q.blockedBy]});
 }
 const buffers=stage.buffers.map((h,j)=>{const f=at(j?lane.lengthM:0),dir=f.f.clone().multiplyScalar(j?1:-1),from=f.p.clone().addScaledVector(f.u,1.3).addScaledVector(dir,-.6);return w.castRay(new R.Ray(from,dir),1,true,undefined,undefined,undefined,undefined,c=>c.handle===h&&c.isEnabled()&&!c.isSensor())?.timeOfImpact??null});
 const clear={stations:0,rays:0,failures:[],minWall:9,minRoof:9}, ray=(from,dir,max)=>w.castRay(new R.Ray(from,dir),max,true,undefined,undefined,undefined,undefined,solid);
 for(const s of [16,16.7,...lane.edges.slice(1).map(e=>e.s0),...lane.edges.map(e=>(e.s0+e.s1)/2),lane.lengthM-16.7,lane.lengthM-16]){
  const f=at(s),o=f.p.clone().addScaledVector(f.u,1.35);
  for(const side of [-1,1]){const wall=ray(o,f.right.clone().multiplyScalar(side),3),d=wall?.timeOfImpact??0;clear.rays++;clear.minWall=Math.min(clear.minWall,d);if(d<1.92||d>2.48)clear.failures.push([s,"wall",side,d]);const p=f.p.clone().addScaledVector(f.right,side*1.43).addScaledVector(f.u,.5),h=ray(p,f.u.clone().negate(),1.3);clear.rays++;if(!h||!stage.roadbed.has(h.collider.handle)||h.timeOfImpact<.68||h.timeOfImpact>1.04)clear.failures.push([s,"foot",side,h?.timeOfImpact])}
  const roof=ray(o,f.u,2.7),h=roof?.timeOfImpact??0;clear.rays++;clear.minRoof=Math.min(clear.minRoof,h);if(h<1.7||h>2.15)clear.failures.push([s,"roof",h]);clear.stations++;
 }
 return {drives,stats,buffers,clear};
}
function walking(x){
 const {world:w}= {world:x.w};const controller=w.createCharacterController(.01);
 controller.enableAutostep(.25,.20,true);controller.enableSnapToGround(.18);controller.setApplyImpulsesToDynamicBodies(false);controller.setMaxSlopeClimbAngle(Math.PI*.26);controller.setMinSlopeSlideAngle(Math.PI*.3);
 const body=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased()),col=w.createCollider(R.ColliderDesc.capsule(.56,.30),body);w.updateSceneQueries();
 const results=[];
 for(const [s,lat] of [[40.06,0],[49.094978,-.53],[240.70,-1.43],[454.186,-.53],[758.12,1.43],[961.28,0]]){
  const f=at(s),dir=f.f.clone().setY(0).normalize(),p=f.p.clone().addScaledVector(f.right,lat),o=p.clone().addScaledVector(up,2);
  const h=w.castRay(new R.Ray(o,down),4,true,undefined,undefined,col,undefined,c=>!c.isSensor()&&c.isEnabled());if(!h){results.push({s,lat,fail:"no floor"});continue}
  p.y=o.y-h.timeOfImpact+.87;
  body.setTranslation(p,true);body.setNextKinematicTranslation(p);w.propagateModifiedBodyPositionsToColliders();w.updateSceneQueries();const p0=p.clone();let ground=0,overlap=0;
  for(let k=0;k<40;k++){
   const desired=dir.clone().multiplyScalar(k<34?.05:0).addScaledVector(down,.018);
   controller.computeColliderMovement(col,desired);const d=controller.computedMovement();if(controller.computedGrounded())ground++;
   p.add(new V(d.x,d.y,d.z));body.setTranslation(p,true);body.setNextKinematicTranslation(p);w.propagateModifiedBodyPositionsToColliders();w.updateSceneQueries();
   const hits=w.intersectionWithShape(p,{x:0,y:0,z:0,w:1},new R.Capsule(.56,.30),undefined,undefined,col,undefined,c=>!c.isSensor()&&c.isEnabled());if(hits)overlap++;
  }
  results.push({s,lat,ground,overlap,travel:p.clone().sub(p0).dot(dir),dy:p.y-p0.y});
 }
 w.removeRigidBody(body);return results;
}

const expectedVisual="81c471232c0857f6c59237fc5e65b9da109166147902c2e485d263a27013cf52";
function runFunctional(){
 const reports={};for(const [name,fn] of [["A",buildBase],["B",buildLite]]){
  const t=performance.now(),x=fn(),buildMs=performance.now()-t;try{
   reports[name]={stock:x.w.colliders.len(),types:x.types,stats:x.stats,visual:visual(x),buildMs,fullRay:fullRay(x),checks:checks(x),walk:walking(x)};
  }finally{x.w.free()}
 }
 const {A,B}=reports;
 assert.equal(A.stock,52211);assert.equal(B.stock,7784);assert.equal(A.visual.hash,expectedVisual);assert.equal(B.visual.hash,A.visual.hash);assert.equal(B.visual.count,A.visual.count);assert.equal(B.fullRay.rays,11300);assert.equal(B.fullRay.failed,0);assert.equal(A.fullRay.failed,742);assert.equal(B.checks.clear.failures.length,0);assert.equal(B.checks.stats.failures.length,0);assert.deepEqual(A.checks.drives,B.checks.drives);assert.deepEqual(A.checks.buffers,B.checks.buffers);
 for(const [i,row] of B.walk.entries()){assert.equal(row.ground,40);assert(row.travel>1.4,"stuck capsule");assert(row.overlap<=A.walk[i].overlap,"new capsule overlap")}
 return reports;
}
const reports=runFunctional();
console.log(JSON.stringify({kind:"functional",engine:R.version(),sourceHash:sha(JSON.stringify(sources)),batchHash:sha(JSON.stringify(batches)),laneM:lane.lengthM,regionCount:chain.regions.length,edgeCount:lane.edges.length,reports,gate:"ISOLATED_PASS",fullGame:"NOT RUN",android:"NOT RUN",fps:"NOT RUN"}));

if(process.argv.includes('--bench')) {
function median(a){const s=[...a].sort((a,b)=>a-b);return s[Math.ceil(s.length*.5)-1]}function summary(a){return {n:a.length,mean:a.reduce((a,b)=>a+b,0)/a.length,p50:median(a),p95:[...a].sort((a,b)=>a-b)[Math.ceil(a.length*.95)-1]}}
function bench(x,local){
 const center=at(454.186).p, {w,stage}=x;let active=0,buf=new Set(stage.buffers);
 for(let {c,p,r} of x.records){const on=!local||buf.has(c.handle)||p.distanceTo(center)<=32+r;c.setEnabled(on);if(on)active++}
 w.updateSceneQueries();
 const body=w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(center.x,center.y+.99,center.z)),collider=w.createCollider(R.ColliderDesc.capsule(.56,.3),body);
 w.updateSceneQueries();
 const steps=[],refresh=[],query=[],temp=[];
 for(let i=0;i<48;i++){
   const s=454.186+(i%24)*.015,f=at(s),p=f.p.clone().addScaledVector(f.u,.99);
   body.setNextKinematicTranslation(p);let t=performance.now();w.step();steps.push(performance.now()-t);
   t=performance.now();w.updateSceneQueries();refresh.push(performance.now()-t);
   t=performance.now();let n=0;for(const axle of bogieOffsets)for(const side of [-.53,.53]){const frame=at(s+axle),origin=frame.p.clone().addScaledVector(frame.right,side).addScaledVector(up,.38);const h=w.castRayAndGetNormal(new R.Ray(origin,down),.29,true,undefined,undefined,undefined,undefined,c=>stage.steel.has(c.handle)&&c.isEnabled());if(h)n++}
   query.push(performance.now()-t);temp.push(n);
 }
 w.removeRigidBody(body);return {active,steps:summary(steps.slice(8)),refresh:summary(refresh.slice(8)),queries:summary(query.slice(8)),headHits:temp.slice(8).reduce((a,b)=>a+b,0),local};
}
const a=buildBase(),b=buildLite();for(const local of [false,true])for(const [name,x] of [["A",a],["B",b],["B",b],["A",a]])console.log(JSON.stringify({name,...bench(x,local)}));a.w.free();b.w.free();
}

/* Raw observed JSON lines from the native isolate (report rerun and first ABBA):
{
  "functional": {
    "kind": "functional",
    "engine": "0.17.3",
    "sourceHash": "224a4ac48c3a21b753a730cd5cbe502cf8c44bc2fe974d72ea3859241119cc8e",
    "batchHash": "2f2ec69b03962adbdfdac3458cf2e192a0f4e255c526da16699ee80a611242fe",
    "laneM": 1040.450733282509,
    "regionCount": 10,
    "edgeCount": 20,
    "reports": {
      "A": {
        "stock": 52211,
        "visual": {
          "count": 52211,
          "hash": "81c471232c0857f6c59237fc5e65b9da109166147902c2e485d263a27013cf52",
          "groups": 15
        },
        "buildMs": 503.13975099999993,
        "fullRay": {
          "rays": 11300,
          "failed": 742,
          "failExamples": [
            [
              86.06675229312597,
              -0.53,
              0.18138755857944489,
              0.16881045699119568
            ],
            [
              86.25044840278396,
              -0.53,
              0.18577149510383606,
              0.17075854539871216
            ],
            [
              86.25044840278396,
              0.53,
              0.18577416241168976,
              0.17074322700500488
            ],
            [
              86.43414451244196,
              -0.53,
              0.18577149510383606,
              0.17361591756343842
            ],
            [
              86.43414451244196,
              0.53,
              0.18577416241168976,
              0.17365172505378723
            ]
          ],
          "minNormal": 0.1807553470134735,
          "maxErr": 0.020635123014450085,
          "ordinary": 10028,
          "ordinaryFailed": 742,
          "known": [
            [
              49.094978,
              -0.53,
              0.9869607090950012,
              0.17130711674690247
            ],
            [
              49.094978,
              0.53,
              0.9890470504760742,
              0.17174623906612396
            ],
            [
              241.694232,
              -0.53,
              0.9912935495376587,
              0.1721857339143753
            ],
            [
              241.694232,
              0.53,
              0.990987241268158,
              0.17211663722991943
            ],
            [
              454.186,
              -0.53,
              0.9999441504478455,
              0.1740955114364624
            ],
            [
              454.186,
              0.53,
              0.9999402761459351,
              0.17411412298679352
            ],
            [
              758.741946964589,
              -0.53,
              0.9954726696014404,
              0.17306293547153473
            ],
            [
              758.741946964589,
              0.53,
              0.9955085515975952,
              0.1730693280696869
            ]
          ]
        },
        "checks": {
          "drives": [
            {
              "s": 47.064978,
              "mark": 49.6,
              "order": "brake",
              "deny": true,
              "peak": 1.9634899181289904,
              "runs": 161,
              "braking": [
                161,
                49.63157168965077,
                1.9634899181289904
              ],
              "final": [
                206,
                50.41319058904051,
                0,
                "BRAKE",
                null
              ]
            },
            {
              "s": 38.4,
              "mark": 40.9,
              "order": "brake",
              "deny": true,
              "peak": 2.1078387369354643,
              "runs": 148,
              "braking": [
                148,
                40.91924972579758,
                2.1078387369354643
              ],
              "final": [
                198,
                41.84925573382904,
                0,
                "BRAKE",
                null
              ]
            },
            {
              "s": 239.1,
              "mark": 241.6,
              "order": "brake",
              "deny": true,
              "peak": 2.697933035672067,
              "runs": 118,
              "braking": [
                118,
                241.6383312303645,
                2.697933035672067
              ],
              "final": [
                197,
                243.49594475805503,
                0,
                "BRAKE",
                null
              ]
            },
            {
              "s": 756.5,
              "mark": 759,
              "order": "emergency",
              "deny": true,
              "peak": 2.0004310786362476,
              "runs": 157,
              "braking": [
                157,
                759.0148072458398,
                2.0004310786362476
              ],
              "final": [
                180,
                759.3790746240135,
                0,
                "EMERGENCY",
                null
              ]
            },
            {
              "s": 959.6,
              "mark": 962.2,
              "order": "brake",
              "deny": true,
              "peak": 2.3827979678841467,
              "runs": 138,
              "braking": [
                138,
                962.2269120031644,
                2.3827979678841467
              ],
              "final": [
                199,
                963.5027180882267,
                0,
                "BRAKE",
                null
              ]
            }
          ],
          "stats": {
            "wheel": 7688,
            "sweeps": 9874,
            "overlap": 9874,
            "failures": []
          },
          "buffers": [
            0.43999794125556946,
            0.44000062346458435
          ],
          "clear": {
            "stations": 43,
            "rays": 215,
            "failures": [],
            "minWall": 2.1519582271575928,
            "minRoof": 1.9395383596420288
          }
        },
        "walk": [
          {
            "s": 40.06,
            "lat": 0,
            "ground": 40,
            "overlap": 1,
            "travel": 1.485021395800436,
            "dy": 0.22428921727259876
          },
          {
            "s": 49.094978,
            "lat": -0.53,
            "ground": 40,
            "overlap": 0,
            "travel": 1.5896844854657244,
            "dy": 0.2076157819465152
          },
          {
            "s": 240.7,
            "lat": -1.43,
            "ground": 40,
            "overlap": 0,
            "travel": 1.750751852832189,
            "dy": -0.22634976993867895
          },
          {
            "s": 454.186,
            "lat": -0.53,
            "ground": 40,
            "overlap": 0,
            "travel": 1.7092993213772778,
            "dy": -0.02740335049747955
          },
          {
            "s": 758.12,
            "lat": 1.43,
            "ground": 40,
            "overlap": 0,
            "travel": 1.6268195064607358,
            "dy": 0.15457213394256542
          },
          {
            "s": 961.28,
            "lat": 0,
            "ground": 40,
            "overlap": 0,
            "travel": 1.5681298802797299,
            "dy": -0.010899177359533496
          }
        ]
      },
      "B": {
        "stock": 7784,
        "types": {
          "solidTrack": 3935,
          "walkMesh": 159,
          "railStrip": 160,
          "civil": 3528,
          "buffers": 2
        },
        "stats": {
          "removedDecorative": 18920,
          "pooledBeds": 4996,
          "pooledTies": 1488,
          "pooledHeads": 4996
        },
        "visual": {
          "count": 52211,
          "hash": "81c471232c0857f6c59237fc5e65b9da109166147902c2e485d263a27013cf52",
          "groups": 15
        },
        "buildMs": 219.55180800000016,
        "fullRay": {
          "rays": 11300,
          "failed": 0,
          "failExamples": [],
          "minNormal": 0.9702969789505005,
          "maxErr": 0.006302033901214588,
          "ordinary": 10028,
          "ordinaryFailed": 0,
          "known": [
            [
              49.094978,
              -0.53,
              0.9874865412712097,
              0.17135602235794067
            ],
            [
              49.094978,
              0.53,
              0.9895569086074829,
              0.17179587483406067
            ],
            [
              241.694232,
              -0.53,
              0.9912793040275574,
              0.17218507826328278
            ],
            [
              241.694232,
              0.53,
              0.9909327626228333,
              0.17211604118347168
            ],
            [
              454.186,
              -0.53,
              0.9999388456344604,
              0.17400532960891724
            ],
            [
              454.186,
              0.53,
              0.9999335408210754,
              0.17400792241096497
            ],
            [
              758.741946964589,
              -0.53,
              0.9953383803367615,
              0.1730334758758545
            ],
            [
              758.741946964589,
              0.53,
              0.9953667521476746,
              0.17304043471813202
            ]
          ]
        },
        "checks": {
          "drives": [
            {
              "s": 47.064978,
              "mark": 49.6,
              "order": "brake",
              "deny": true,
              "peak": 1.9634899181289904,
              "runs": 161,
              "braking": [
                161,
                49.63157168965077,
                1.9634899181289904
              ],
              "final": [
                206,
                50.41319058904051,
                0,
                "BRAKE",
                null
              ]
            },
            {
              "s": 38.4,
              "mark": 40.9,
              "order": "brake",
              "deny": true,
              "peak": 2.1078387369354643,
              "runs": 148,
              "braking": [
                148,
                40.91924972579758,
                2.1078387369354643
              ],
              "final": [
                198,
                41.84925573382904,
                0,
                "BRAKE",
                null
              ]
            },
            {
              "s": 239.1,
              "mark": 241.6,
              "order": "brake",
              "deny": true,
              "peak": 2.697933035672067,
              "runs": 118,
              "braking": [
                118,
                241.6383312303645,
                2.697933035672067
              ],
              "final": [
                197,
                243.49594475805503,
                0,
                "BRAKE",
                null
              ]
            },
            {
              "s": 756.5,
              "mark": 759,
              "order": "emergency",
              "deny": true,
              "peak": 2.0004310786362476,
              "runs": 157,
              "braking": [
                157,
                759.0148072458398,
                2.0004310786362476
              ],
              "final": [
                180,
                759.3790746240135,
                0,
                "EMERGENCY",
                null
              ]
            },
            {
              "s": 959.6,
              "mark": 962.2,
              "order": "brake",
              "deny": true,
              "peak": 2.3827979678841467,
              "runs": 138,
              "braking": [
                138,
                962.2269120031644,
                2.3827979678841467
              ],
              "final": [
                199,
                963.5027180882267,
                0,
                "BRAKE",
                null
              ]
            }
          ],
          "stats": {
            "wheel": 7688,
            "sweeps": 9874,
            "overlap": 9874,
            "failures": []
          },
          "buffers": [
            0.43999794125556946,
            0.44000062346458435
          ],
          "clear": {
            "stations": 43,
            "rays": 215,
            "failures": [],
            "minWall": 2.1172242164611816,
            "minRoof": 1.922372579574585
          }
        },
        "walk": [
          {
            "s": 40.06,
            "lat": 0,
            "ground": 40,
            "overlap": 1,
            "travel": 1.4828382174882655,
            "dy": 0.22412229047404253
          },
          {
            "s": 49.094978,
            "lat": -0.53,
            "ground": 40,
            "overlap": 0,
            "travel": 1.5901003119494372,
            "dy": 0.20738069202343468
          },
          {
            "s": 240.7,
            "lat": -1.43,
            "ground": 40,
            "overlap": 0,
            "travel": 1.7387016966433775,
            "dy": -0.2086767016480735
          },
          {
            "s": 454.186,
            "lat": -0.53,
            "ground": 40,
            "overlap": 0,
            "travel": 1.709313937607053,
            "dy": -0.02744668645755155
          },
          {
            "s": 758.12,
            "lat": 1.43,
            "ground": 40,
            "overlap": 0,
            "travel": 1.6233482056109603,
            "dy": 0.15441815817757742
          },
          {
            "s": 961.28,
            "lat": 0,
            "ground": 40,
            "overlap": 0,
            "travel": 1.5681902084460477,
            "dy": -0.010874148796574445
          }
        ]
      }
    },
    "gate": "ISOLATED_PASS",
    "fullGame": "NOT RUN",
    "android": "NOT RUN",
    "fps": "NOT RUN"
  },
  "benchmark": [
    {
      "name": "A",
      "active": 52211,
      "steps": {
        "n": 40,
        "mean": 58.321200724999905,
        "p50": 56.13427200000115,
        "p95": 76.96777499999916
      },
      "refresh": {
        "n": 40,
        "mean": 13.389078850000033,
        "p50": 12.655856999999742,
        "p95": 17.957383999999365
      },
      "queries": {
        "n": 40,
        "mean": 0.30363792499979353,
        "p50": 0.1844889999993029,
        "p95": 0.725908000000345
      },
      "headHits": 160,
      "local": false
    },
    {
      "name": "B",
      "active": 7784,
      "steps": {
        "n": 40,
        "mean": 5.3959044250002535,
        "p50": 4.965249000000767,
        "p95": 8.166289000000688
      },
      "refresh": {
        "n": 40,
        "mean": 1.676817125000116,
        "p50": 1.5601590000005672,
        "p95": 1.8930720000007568
      },
      "queries": {
        "n": 40,
        "mean": 0.12755227500001637,
        "p50": 0.10770299999967392,
        "p95": 0.3371399999996356
      },
      "headHits": 160,
      "local": false
    },
    {
      "name": "B",
      "active": 7784,
      "steps": {
        "n": 40,
        "mean": 5.371858675000158,
        "p50": 5.344321000000491,
        "p95": 6.009938000001057
      },
      "refresh": {
        "n": 40,
        "mean": 1.6080082250001397,
        "p50": 1.5397479999992356,
        "p95": 1.9513709999991988
      },
      "queries": {
        "n": 40,
        "mean": 0.16690002499994988,
        "p50": 0.12220399999932852,
        "p95": 0.337760000000344
      },
      "headHits": 160,
      "local": false
    },
    {
      "name": "A",
      "active": 52211,
      "steps": {
        "n": 40,
        "mean": 57.375347775,
        "p50": 54.912624999999025,
        "p95": 70.20376800000122
      },
      "refresh": {
        "n": 40,
        "mean": 12.803626100000155,
        "p50": 12.313850000000457,
        "p95": 15.730557000000772
      },
      "queries": {
        "n": 40,
        "mean": 0.16434699999990698,
        "p50": 0.14011199999913515,
        "p95": 0.24113500000021304
      },
      "headHits": 160,
      "local": false
    },
    {
      "name": "A",
      "active": 3324,
      "steps": {
        "n": 40,
        "mean": 2.467413900000065,
        "p50": 2.4704660000006697,
        "p95": 2.7584810000007565
      },
      "refresh": {
        "n": 40,
        "mean": 0.7865831999999955,
        "p50": 0.7568139999984851,
        "p95": 1.0216550000004645
      },
      "queries": {
        "n": 40,
        "mean": 0.060809475000132805,
        "p50": 0.05062700000053155,
        "p95": 0.11316100000112783
      },
      "headHits": 160,
      "local": true
    },
    {
      "name": "B",
      "active": 245,
      "steps": {
        "n": 40,
        "mean": 0.09520315000004302,
        "p50": 0.08857400000124471,
        "p95": 0.12709200000062992
      },
      "refresh": {
        "n": 40,
        "mean": 0.05179390000016611,
        "p50": 0.04821300000003248,
        "p95": 0.06666100000074948
      },
      "queries": {
        "n": 40,
        "mean": 0.05116869999997107,
        "p50": 0.02241399999911664,
        "p95": 0.0903359999992972
      },
      "headHits": 160,
      "local": true
    },
    {
      "name": "B",
      "active": 245,
      "steps": {
        "n": 40,
        "mean": 0.0999163999999837,
        "p50": 0.09198900000046706,
        "p95": 0.15942099999847414
      },
      "refresh": {
        "n": 40,
        "mean": 0.09048130000001038,
        "p50": 0.04836299999988114,
        "p95": 0.053761999999551335
      },
      "queries": {
        "n": 40,
        "mean": 0.03590557499987881,
        "p50": 0.022434000000430387,
        "p95": 0.05576499999915541
      },
      "headHits": 160,
      "local": true
    },
    {
      "name": "A",
      "active": 3324,
      "steps": {
        "n": 40,
        "mean": 2.9702323500000603,
        "p50": 2.7780300000013085,
        "p95": 4.31851000000097
      },
      "refresh": {
        "n": 40,
        "mean": 0.984210099999882,
        "p50": 0.8752340000010008,
        "p95": 1.9273939999984577
      },
      "queries": {
        "n": 40,
        "mean": 0.13210500000004685,
        "p50": 0.06787199999962468,
        "p95": 0.20698300000003655
      },
      "headHits": 160,
      "local": true
    }
  ]
}
*/
