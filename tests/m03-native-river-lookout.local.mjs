// Native Rapier + actual production-source terrain, shell, rail and map mount.
// Canvas stand-in uses @napi-rs/canvas (validation-only dependency).
// No Chrome/WebGL, i/o touch, real user saves, replay or field driving.
// Usage: node tests/m03-native-river-lookout.local.mjs DISTRICTS_JSON UNIFIED_WEB OUTPUT_JSON PRIOR_SURVEY_JSON
import {createHash} from "node:crypto";
import {readFileSync as read,writeFileSync as write} from "node:fs";
import {dirname,join,resolve} from "node:path";
import {createRequire} from "node:module";
import assert from "node:assert/strict";
import {createServer} from "vite";
import * as T from "three";
const continuousLookout=process.env.WS_M03_RIVER_LOOKOUT_CONTINUOUS==="1";
const [disk,web,out,surveyPath]=process.argv.slice(2).map(x=>resolve(x));assert(disk&&web&&out&&surveyPath);
const hash=b=>createHash("sha256").update(b).digest("hex"),docs=JSON.parse(read(disk));
assert.equal(hash(read(disk)),"5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4");
const cold=read(join(web,"v01f/return-closed.json")),civil=read(join(web,"v01f/ridge-tide-site.json"));
const returnSHA="33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868";
const shaftSHA="4677cfc2ae3910c69fa8c5bbf40c958051edca38982b0aa26a8a67cb614abd40";
assert.equal(hash(cold),returnSHA);assert.equal(hash(civil),shaftSHA);
const cuts=JSON.parse(cold).cuts.flatMap(q=>q.cuts.map(({cell,triangleIndex})=>[...cell,triangleIndex]));
const site=JSON.parse(civil).site,minGap=(a,b)=>Math.min(...a.flatMap(([x,z])=>b.map(([u,v])=>Math.hypot(x-u,z-v))));
assert.equal(new Set([...cuts,...site.halves].map(row=>row.join(","))).size,529);
assert(minGap(cuts,site.ground)>390);
const renderer=createRequire(import.meta.url)("@napi-rs/canvas");
class Node{
 surface=renderer.createCanvas(512,512);
 dataset={};style={};hidden=false;classList={toggle(){},add(){},remove(){}};
 children=new Map();
 removeAttribute(){} setAttribute(){} addEventListener(){} append(){} prepend(){} before(){} after(){} replaceChildren(){}
 click(){if(!this.disabled)this.onclick?.({target:this});}
 querySelector(k){if(!this.children.has(k))this.children.set(k,new Node());return this.children.get(k);}
 getContext(){return this.surface.getContext("2d");}
}
class Mem {
 data=new Map();get length(){return this.data.size;}
 key(n){return Array.from(this.data.keys())[n]??null;}
 getItem(k){return this.data.get(k)??null;}
 setItem(k,v){this.data.set(k,String(v));}
 removeItem(k){this.data.delete(k);}
 clear(){this.data.clear();}
}
const url="https://appassets.androidplatform.net/index.html";
globalThis.location=new URL(url);
globalThis.document=Object.assign(new Node(),{createElement(){return new Node();},getElementById(k){return this.querySelector(k);},body:new Node()});
globalThis.Path2D=renderer.Path2D;
globalThis.sessionStorage=new Mem();
globalThis.localStorage=new Mem();
globalThis.window=new EventTarget();
globalThis.fetch=async u=>{
 const n=String(u);
 assert(["./v01f/return-closed.json","./v01f/ridge-tide-site.json"].includes(n),n);
 return new Response(read(join(web,n)));
};
process.env.NODE_ENV="production";
const flags={
 WS_M02_UNIFIED:"1",WS_M02_WORLD:"1",WS_M02_DUAL:"1",WS_M02_THROUGH:"1",WS_U01_JOINT:"1",
 WS_U01_G:"1",WS_U01_REGIONAL:"1",WS_U01_NORTH:"1",WS_U01_SIGHT:"1",WS_U01_V2_COPY:"1",
 WS_U01_G_MANUAL_LIFT:"1",WS_U01_G_S43:"1",WS_U01_RETURN_MOUTH_PILOT:"lap",WS_U01_RETURN_COLD:returnSHA,WS_M02_SHAFT_PIN:shaftSHA,
 WS_M02_JADE_RETURN:"1",WS_M02_UPLAND:"1"
};
const es=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const v=await createServer({configFile:false,mode:"production",logLevel:"error",resolve:{alias:{"@dimforge/rapier3d-compat":es}},
 plugins:[{name:"pinned-original-candidate",enforce:"pre",resolveId(id,src){
   return id==="./districts.json"&&src?.endsWith("/cartography/active.ts")?disk:null;
 }}],
 server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},
 define:{__WS_PRIVATE_CREEK__:"true",__WS_PRIVATE_FACADES__:"true",
 ...Object.fromEntries(Object.entries(flags).map(([k,value])=>["import.meta.env.VITE_"+k,JSON.stringify(value)]))}
});
try{
 const mod=n=>v.ssrLoadModule("/src/"+n+".ts");
 const {Physics,initPhysics}=await mod("physics"),{excavation}=await mod("cartography/excavation"),
 {galleries}=await mod("cartography/galleries"),{patchMineRock,recordMineRock}=await mod("cartography/m02-shaft-landscape"),
 {mountM02Landscape,openM02WorldRail}=await mod("cartography/m02-dual-entry");
 const {height,localOpenTriangle}=await mod("land");
 const before=site.ground.map(([x,z])=>height(x,z));
 await mountM02Landscape();
 assert([...cuts,...site.halves].every(([x,z,k])=>localOpenTriangle(x,z,k)));
 assert(site.ground.every(([x,z,,y],i)=>Math.abs(y-height(x,z))<1e-8&&before[i]-y>0));
 await initPhysics();
 const scene=new T.Scene(),phys=new Physics();
 (await mod("sky")).atmosphere(scene);
 (await mod("nature")).meadow(scene);
 phys.fitNextMineShell(()=>({...patchMineRock(scene.getObjectByName("network/rock")),bound:recordMineRock}));
 excavation(scene,phys);galleries(scene,phys);
 const canvas=new Node(),game={p:new T.Vector3(0,32,0),prev:new T.Vector3(),v:new T.Vector3(),queue:[],time:0};
 const hero={root:new T.Group(),bone:(()=>{const b=new Map();return n=>{if(!b.has(n))b.set(n,new T.Object3D());return b.get(n);};})()};
 const stores=await mod("core/save"),scope=await mod("core/u01-v2-copy"),old=new Mem();
 new stores.SaveBook(old);
 for(const key of [stores.OLD,stores.ORIGINAL,stores.RESTORE,"windstars.u01-g-ridge-tide-shaft-copy-v2."+stores.SLOT,
   "windstars.u01-g-jade-mirror-copy-v2."+stores.SLOT])old.setItem(key,"retained/"+key);
 const saved=[...old.data],copy=scope.prepareV2Copy(old,url);
 assert.equal(scope.copyPrefix,"windstars.u01-g-m02-unified-copy-v2.");assert.deepEqual([...old.data],saved);
 const h=await openM02WorldRail({scene,phys,canvas,game,hero,save(){},clearFootInput(){},seatedPhysics:(p,t)=>phys.tickSeatedRail(p,t),
  releasePhysics:p=>phys.finishSeatedRail(p),uiAvailable:()=>continuousLookout,dryRail:()=>true,toast(){}});
 assert(!h.busy()&&!h.mounted()&&!h.board()&&h.liveLayer()===null);
 const registry=JSON.parse(canvas.dataset.m02Unified),mine=JSON.parse(canvas.dataset.m02TideShaft),
    jade=JSON.parse(canvas.dataset.m02JadeMirror),shared=JSON.parse(canvas.dataset.m02SharedBerths);
 assert.equal(registry.owners.length,3);
 assert.equal(Number(canvas.dataset.u01RailVehicleOwners),3);
 assert.equal(jade.ready,false);assert.equal(jade.authorized,false);assert.equal(jade.handed,false);
 assert(jade.held&&jade.device.phase==="closed"&&jade.device.readings.length===2&&jade.device.readings.every(s=>s.seated&&s.locked&&!s.steel));
 assert.equal(mine.stroke,52);assert(mine.noPublicRouting&&mine.closedPort==="m02.ridge-link.run.end"&&mine.seams.length===3);
 assert.equal(registry.markersByLayer.L0.length,9);assert.equal(registry.markersByLayer["L-2"].length,2);
 assert(shared.berths.length===2&&shared.berths.every(b=>!b.transferGranted));
 copy.confirm(true,[],null);
 assert.deepEqual([...old.data].slice(0,saved.length),saved);
 assert.equal([...old.data].at(-1)[0],scope.copyPrefix+stores.SLOT);
 assert.throws(()=>scope.prepareV2Copy(old,url+"?arbitrary=1"),/存档保护/);
 const {installUndergroundChain}=await v.ssrLoadModule("/studio/forge/m02-underground-batch.ts");
 const {railFrame}=await mod("cartography/rail-volume"),{height:terrainY}=await mod("land"),
    {waters}=await mod("cartography/water/map"),{withinWorld}=await mod("cartography/active");
 const R=(await v.ssrLoadModule(es)).default;
 const ow=JSON.parse(read("studio/examples/m02/bluedepth-west-trunk.candidate.json")),
    nw=JSON.parse(read("studio/examples/m02/bluedepth-northwest-arc.candidate.json"));
 const lanterns=[],lampCounts={baseColliders:0};
 phys.world.forEachCollider(()=>lampCounts.baseColliders++);
 assert.equal(lampCounts.baseColliders,9758,"presentation must preserve the prior exact world collider count");
 scene.traverse(n=>{if(n.name.startsWith("mine-lanterns/"))lanterns.push(n);});
 assert(lanterns.length>0&&lanterns.every(g=>g.children.length===4&&g.children.every(m=>m.isInstancedMesh&&!m.isLight)));
 const lensCount=lanterns.flatMap(x=>x.children).filter(x=>x.name==="glass-lens").reduce((n,x)=>n+x.count,0);
 const mounts=scene.userData.m02LanternMounts;
 assert(mounts.length===2&&mounts.every(a=>a.total===a.wall+a.floor&&a.maxStemM<=2.65&&a.maxWallGapM<=.93));
 assert.equal(mounts.reduce((n,x)=>n+x.total,0),lensCount);
 assert(lensCount>60&&mounts.some(x=>x.floor>0)&&mounts.some(x=>x.wall>0));
 const oldScene=new Map();
 phys.world.forEachCollider(c=>oldScene.set(c.handle,{pos:{...c.translation()},rot:{...c.rotation()},enabled:c.isEnabled(),sensor:c.isSensor()}));
 assert(oldScene.size>100);
 const beforeOwner=canvas.dataset.m02Unified,stage=installUndergroundChain("m02.forge.recovered.closed-survey",[ow,nw],phys,scene);
 let retained=0;phys.world.forEachCollider(c=>{const base=oldScene.get(c.handle);if(base){assert.deepEqual({...c.translation()},base.pos);assert.deepEqual({...c.rotation()},base.rot);assert.equal(c.isEnabled(),base.enabled);assert.equal(c.isSensor(),base.sensor);retained++;}});
 assert.equal(retained,oldScene.size);assert.equal(canvas.dataset.m02Unified,beforeOwner);
 assert(stage.buffers.every(n=>{const c=phys.world.getCollider(n);return c.isValid()&&c.isEnabled()&&!c.isSensor();}));
 const rail=stage.line.routes.main,Rap=R;
 const V=T.Vector3,down=new V(0,-1,0),up=new V(0,1,0);
 const sealedHandles=new Set();phys.world.forEachCollider(c=>{if(!oldScene.has(c.handle))sealedHandles.add(c.handle);});
 const eligible=c=>!sealedHandles.has(c.handle)&&c.isEnabled()&&!c.isSensor()&&c.handle!==phys.capsule.handle;
 const shape=phys.capsule.shape, rot=new T.Quaternion();
 const controls=JSON.parse(read("studio/examples/m02/tide-ledge.route.json")).construction.stops.at(-1).platform.center;
 function foot(p,upM=.62,downM=1.05){
   const r=p.clone().addScaledVector(up,upM);
   return phys.world.castRayAndGetNormal(new Rap.Ray(r,down),upM+downM,true,undefined,undefined,undefined,undefined,eligible);
 }
 phys.stream(new V(...controls));phys.world.updateSceneQueries();
 const pos=foot(new V(...controls));assert(pos&&Math.abs(.62-pos.timeOfImpact)<.10,"real old berth must have floor");
 const {planGroundLookout}=await v.ssrLoadModule("/studio/forge/m03-ground-lookout.ts");
 const prior=JSON.parse(read(surveyPath)),source=JSON.parse(read(web+".receipt.json")).result;
 assert.deepEqual(prior.source,source);
 const unitY=new V(0,1,0),solid=c=>c.isEnabled()&&!c.isSensor()&&c.handle!==phys.capsule.handle;
 if(process.env.WS_M03_RIVER_DRY_GRID_LOOKOUT_RECEIPT){
   const priorWalk=read(process.env.WS_M03_RIVER_DRY_GRID_LOOKOUT_RECEIPT);
   assert.equal(hash(priorWalk),"e5b269882411adf863b5e5dbb9bc2b52a56b7f78ba3d3c98eb7133443a5e5934");
   const accepted=JSON.parse(priorWalk);
   assert.equal(accepted.status,"PASS_NATIVE_RIVER_LOOKOUT_WALK_AND_GUARD");
   assert.deepEqual(accepted.source,source);
   const from=new V(...accepted.walking.tape.at(-1).xyz),to=new V(...controls);
   const midY=(from.y+to.y)/2,step=.6,side=10;
   const xMin=Math.min(from.x,to.x)-side,zMin=Math.min(from.z,to.z)-side;
   const nx=Math.ceil((Math.abs(from.x-to.x)+2*side)/step),nz=Math.ceil((Math.abs(from.z-to.z)+2*side)/step);
   const probeBody=new Rap.Capsule(.545,.30),stats={missingFloor:0,steepFloor:0,lateralEdge:0,wet:0,blocked:0,clear:0};
   let chunk="";
   function inspect(x,z){
     const at=new V(x,midY,z);
     const key=Math.floor(x/32)+","+Math.floor(z/32);
     if(key!==chunk){phys.stream(at);phys.world.updateSceneQueries();chunk=key;}
     const h=foot(at,1.40,1.40);
     if(!h)return {why:"missingFloor"};
     if(h.normal.y<.85)return {why:"steepFloor"};
     at.y+=1.40-h.timeOfImpact;
     const edges=[[.22,0],[-.22,0],[0,.22],[0,-.22]];
     for(const [dx,dz] of edges){
       const rim=at.clone().add(new V(dx,0,dz)),hit=foot(rim,.24,.24);
       if(!hit||hit.normal.y<.85||Math.abs(hit.timeOfImpact-.24)>.12)return {why:"lateralEdge"};
     }
     if([.035,.16,.50].some(y=>!!waters.sample(at.clone().addScaledVector(up,y),10.35,.04)))return {why:"wet"};
     if(phys.world.intersectionWithShape(at.clone().addScaledVector(up,.92),rot,probeBody,
         undefined,undefined,undefined,undefined,solid))return {why:"blocked"};
     return {why:"clear",at};
   }
   const grid=new Map(),key=(i,j)=>i+","+j;
   for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
     const n=inspect(xMin+i*step,zMin+j*step);
     stats[n.why]++;
     if(n.at)grid.set(key(i,j),{i,j,at:n.at});
   }
   const endA=inspect(from.x,from.z),endB=inspect(to.x,to.z);
   assert(endA.at&&endB.at&&Math.abs(endA.at.y-from.y)<.10&&Math.abs(endB.at.y-to.y)<.10,
     JSON.stringify({failedKnownFooting:[endA,endB],from,to,stats}));
   let edgeChecks=0;
   const link=(a,b)=>{
     const dist=Math.hypot(b.x-a.x,b.z-a.z);
     if(Math.abs(a.y-b.y)>Math.min(.20,dist*.47+.02))return false;
     for(let k=1,n=Math.ceil(dist/.15);k<n;k++){
       const p=a.clone().lerp(b,k/n);
       const obs=inspect(p.x,p.z);edgeChecks++;
       if(!obs.at||Math.abs(obs.at.y-p.y)>.10)return false;
     }
     return true;
   };
   function grow(anchor){
     const pool=[...grid.values()].filter(n=>n.at.distanceTo(anchor)<.91&&link(anchor,n.at));
     const seen=new Map(pool.map(n=>[key(n.i,n.j),null]));
     for(let ii=0;ii<pool.length;ii++){
       const n=pool[ii];
       for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
         const k=key(n.i+dx,n.j+dz),adj=grid.get(k);
         if(!seen.has(k)&&adj&&link(n.at,adj.at)){seen.set(k,key(n.i,n.j));pool.push(adj);}
       }
     }
     return seen;
   }
   const A=grow(endA.at),B=grow(endB.at);
   assert(A.size>0&&B.size>0,"no grid controls reconnected to both actual known footings");
   let nearest=null,joined=null;
   for(const ka of A.keys()){
     if(B.has(ka)){joined=ka;break;}
     for(const kb of B.keys()){
       const a=grid.get(ka).at,b=grid.get(kb).at,gap=a.distanceTo(b);
       if(!nearest||gap<nearest.gap)nearest={a:a.toArray(),b:b.toArray(),gap};
     }
   }
   const pathSide=(tree,k)=>{const rows=[];for(;k!==null;k=tree.get(k))rows.push(grid.get(k).at.toArray());return rows;};
   const path=joined===null?[]:[endA.at.toArray(),...pathSide(A,joined).reverse(),...pathSide(B,B.get(joined)),endB.at.toArray()];
   const walkMode=process.env.WS_M03_RIVER_DRY_GRID_WALK==="1";
   let walk=null;
   if(walkMode){
     assert(path.length>=2,"cannot walk an unconnected survey");
     const points=path.map(x=>new V(...x)),begin=points.at(-1);
     let continuous=null,deckGoal=null,deckHandle=null;
     if(continuousLookout){
       // Regenerate the exact accepted lookout recipe against the currently
       // mounted originals. Then do the entire foot journey without a warp.
       const p=new V(...accepted.xyz),q=new T.Quaternion().setFromAxisAngle(up,accepted.angle);
       const point=(x,z,y=0)=>new V(x,y,z).applyQuaternion(q).add(p);
       phys.stream(p);phys.world.updateSceneQueries();
       const verifiedSpot=foot(p,.45,.50);
       assert(verifiedSpot&&Math.abs(verifiedSpot.timeOfImpact-.45)<.01);
       const parts=planGroundLookout([0,p.y,0],(x,z)=>{
         const pt=point(x,z),support=foot(pt,.36,.38);
         if(!support||support.normal.y<.96)return null;
         const y=pt.y+.36-support.timeOfImpact;
         const wet=[.035,.16,.50].some(dy=>!!waters.sample(new V(pt.x,y+dy,pt.z),10.35,.04));
         const block=phys.world.intersectionWithShape(new V(pt.x,y+1.11,pt.z),rot,new Rap.Capsule(.72,.30),undefined,undefined,undefined,undefined,solid);
         return {y,wet,clearM:block?0:2.05};
       });
       assert.equal(parts.length,7);
       const mount=new T.Group();mount.name="m03.river-lookout.native-continuous";scene.add(mount);
       const tint={stone:0x655e55,deck:0x9d7952,post:0x68472f,rail:0x754c30};
       for(const [i,part] of parts.entries()){
         const pt=point(part.center[0],part.center[2],part.center[1]-p.y),shape=new R.Cuboid(...part.size.map(x=>x/2));
         const logged=accepted.parts[i];
         assert.deepEqual(part.size,logged.size);
         assert(pt.distanceTo(new V(...logged.realWorldCenter))<.00001);
         if(part.kind==="post"||part.kind==="rail")
           assert(!phys.world.intersectionWithShape(pt,q,shape,undefined,undefined,undefined,undefined,solid));
         const mesh=new T.Mesh(new T.BoxGeometry(...part.size),new T.MeshLambertMaterial({color:tint[part.kind]}));
         mesh.position.copy(pt);mesh.quaternion.copy(q);mount.add(mesh);
         const fresh=phys.world.createCollider(R.ColliderDesc.cuboid(...part.size.map(x=>x/2)).setTranslation(...pt.toArray()).setRotation(q));
         if(part.kind==="deck"){
           deckGoal=pt.clone().addScaledVector(up,part.size[1]*.5+.012);deckHandle=fresh.handle;
         }
       }
       phys.world.updateSceneQueries();
       assert(deckGoal&&deckHandle!==null&&phys.canStand(deckGoal));
       points.unshift(deckGoal);
       // Seed once at the sampled original public platform for the ordinary
       // boarding input. No movement authority is requested or granted.
       game.p.copy(begin).addScaledVector(up,.058);game.prev.copy(game.p);phys.warp(game.p);
       h.updateUI();
       assert.equal(canvas.dataset.m02DualActive,"m02.ridge-tide");assert(h.board());
       const seatedFrame=()=>{assert(h.tick(1/60));h.draw(1);h.restoreHero();h.updateUI();};
       for(let i=0;i<100&&!h.mounted();i++)seatedFrame();
       assert(h.mounted()&&!phys.capsule.isEnabled());
       const parkedStock=JSON.parse(canvas.dataset.m02DualTrains),activeRow=parkedStock.find(row=>row[0]==="m02.ridge-tide");
       assert(activeRow&&activeRow[2]===0);
       assert(h.keyEvent({code:"KeyF",repeat:false},true));
       for(let i=0;i<110&&h.busy();i++)seatedFrame();
       const dismount=JSON.parse(canvas.dataset.m02ShaftDismount??"null");
       const realLanding=inspect(game.p.x,game.p.z).at;
       assert(!h.busy()&&!h.mounted()&&dismount?.capsuleEnabled===true&&phys.capsule.isEnabled()&&
         dismount.id==="m02.tide-ledge.b"&&game.p.distanceTo(begin)<1.3&&realLanding&&
         Math.abs(game.p.y-realLanding.y-dismount.stanceM)<.02&&link(realLanding,begin),
         JSON.stringify({dismount,game:game.p.toArray(),begin:begin.toArray()}));
       continuous={deckTarget:deckGoal.toArray(),parts:7,dismount,parkedStock,deckSupported:false,reboarded:false};
     }
     assert(phys.canStand(begin));
     const actor=continuousLookout?game.p:begin.clone(),vel=new V(),handle=phys.capsule.handle;
     const traces=[];
     let ticks=0;
     const walkStartedAt=game.time;
     if(!continuousLookout)phys.warp(actor);
     function leg(goals,label){
       let metres=0,loss=0,worstLoss=0,maxFrameM=0;
       const first=actor.toArray();
       for(const [index,goal] of goals.entries()){
         let n=0;
         for(;n<160;n++){
           const d=goal.clone().sub(actor);d.y=0;
           if(d.length()<.05&&Math.abs(goal.y-actor.y)<.14&&phys.grounded)break;
           d.multiplyScalar(Math.min(1.18/Math.max(d.length(),1e-9),31));
           vel.x=d.x;vel.z=d.z;vel.y=Math.max(-4,vel.y-9.81/60);
           const prior=actor.clone(),delta=phys.move(actor,vel,walkStartedAt+(++ticks)/60),frame=actor.distanceTo(prior);
           metres+=frame;maxFrameM=Math.max(maxFrameM,frame);
           loss=phys.grounded?0:loss+1;worstLoss=Math.max(worstLoss,loss);
           assert(delta.length()<.10&&frame<.10&&phys.capsule.handle===handle&&phys.capsule.isEnabled());
           assert(worstLoss<=8,"unreliable support "+JSON.stringify({label,index,n,actor:actor.toArray(),goal:goal.toArray(),worstLoss}));
           assert(![.035,.16,.50].some(y=>!!waters.sample(actor.clone().addScaledVector(up,y),10.35,.04)),"wet footprint");
         }
         assert(n<160,"native capsule refused a screened waypoint "+JSON.stringify({label,index,actor:actor.toArray(),goal:goal.toArray()}));
         traces.push({label,index,ticks,position:actor.toArray(),grounded:phys.grounded});
         if(index%15===0) console.log(JSON.stringify({label,index,ticks,metres}));
       }
       return {first,last:actor.toArray(),metres,maxFrameM,worstLoss,grounded:phys.grounded};
     }
     try{
       const outbound=leg([...points].reverse().slice(continuousLookout?0:1),"platform-to-lookout-approach");
       if(continuousLookout){
         const hit=phys.world.castRayAndGetNormal(new R.Ray(actor.clone().addScaledVector(up,.35),down),.48,true,
           undefined,undefined,undefined,undefined,c=>c.handle===deckHandle&&c.isEnabled()&&!c.isSensor());
         assert(hit&&hit.normal.y>.98&&Math.abs(.35-hit.timeOfImpact)<.045&&phys.grounded);
         continuous.deckSupported=true;
       }
       const inbound=leg(points.slice(1),"lookout-approach-to-platform");
       if(continuousLookout){
         game.time=walkStartedAt+ticks/60;
         h.updateUI();
         assert(h.board()&&h.busy()&&!phys.capsule.isEnabled());
         for(let i=0;i<110&&!h.mounted();i++){assert(h.tick(1/60));h.draw(1);h.restoreHero();h.updateUI();}
         assert(h.mounted()&&!phys.capsule.isEnabled()&&phys.capsule.handle===handle);
         assert.deepEqual(JSON.parse(canvas.dataset.m02DualTrains),continuous.parkedStock);
         continuous.reboarded=true;
       }
       assert(outbound.grounded&&inbound.grounded&&new V(...inbound.last).distanceTo(begin)<.15);
       walk={outbound,inbound,ticks,traces,...(continuous?{continuous}: {})};
     }catch(e){
       write(out,JSON.stringify({status:"HOLD_SCREENED_CANDIDATE_WALK_FAILED",source,error:String(e),ticks,traces,path},null,2)+"\n",{flag:"wx"});
       throw e;
     }
   }
   const boundary=tree=>[...tree.keys()].some(k=>{const {i,j}=grid.get(k);return i===0||i===nx||j===0||j===nz;});
   assert.equal(canvas.dataset.m02Unified,beforeOwner);
   assert(stage.buffers.every(n=>phys.world.getCollider(n)?.isEnabled()));
   assert.deepEqual([...old.data].slice(0,saved.length),saved);
   write(out,JSON.stringify({status:walk?(continuousLookout?"PASS_NATIVE_TIDE_ALIGHT_WALK_ONTO_LOOKOUT_AND_REBOARD":"PASS_NATIVE_OLD_PATH_LOOKOUT_APPROACH_ROUND_TRIP"):joined===null?"SURVEY_COMPLETE_NO_SCREENED_CONNECTION":"SCREENED_CANDIDATE_NOT_WALKED",
     scope:continuousLookout?"Same original stationary Tide minecart and same physical player: alight, walk on existing land, enter the physically mounted lookout, return and reboard. No train motion or new operating access.":"Read-only, bounded native survey of existing ground between the accepted river lookout landward approach and the old Tide Ledge platform. Not a path proof or a conclusion for the wider map.",
     source,lookoutReceiptSHA:hash(priorWalk),stepM:step,sideMarginM:side,shape:[nx+1,nz+1],stats,edgeChecks,
     seedRegion:[A.size,B.size],outerEdgeReached:[boundary(A),boundary(B)],nearest,path,walk,
     endpoints:[endA.at.toArray(),endB.at.toArray()],routeGrant:false,newTrackM:0,newPathM:0,playerTraversal:walk?"same native player capsule; old platform to landward approach and return":"NOT RUN",android:"NOT RUN",webTouch:"NOT RUN"
   },null,2)+"\n",{flag:"wx"});
 }else{
 const seed=prior.shortlist.filter(x=>x.id==="river-balcony"&&x.layer==="L-2");
 assert(seed.length);
 const candidates=[],attempts=[];
 // Use real prior survey cells, remeasure them in the actual scene, and
 // keep the landward opening oriented toward existing nearby footing.
 for(const s of seed){
   for(const [u,w] of [[0,0],[-.5,0],[.5,0],[0,-.5],[0,.5],[-1,0],[1,0],[0,-1],[0,1]]){
     const p=new V(...s.xyz).add(new V(u,0,w));
     phys.stream(p);phys.world.updateSceneQueries();
     const base=foot(p,.45,.50);
     if(!base||base.normal.y<.97)continue;
     p.y+=.45-base.timeOfImpact;
     for(const angle of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
       const q=new T.Quaternion().setFromAxisAngle(unitY,angle);
       const at=(x,z,y=0)=>new V(x,y,z).applyQuaternion(q).add(p);
       let samples=0;
       function probe(x,z){
         samples++;
         const pos=at(x,z),support=foot(pos,.36,.38);
         if(!support||support.normal.y<.96)return null;
         const y=pos.y+.36-support.timeOfImpact;
         const wet=[.035,.16,.50].some(dY=>!!waters.sample(new V(pos.x,y+dY,pos.z),10.35,.04));
         const bodyPos=new V(pos.x,y+1.11,pos.z);
         const probeBody=new R.Capsule(.72,.30);
         const block=phys.world.intersectionWithShape(bodyPos,rot,probeBody,undefined,undefined,undefined,undefined,solid);
         return {y,wet,clearM:block?0:2.05};
       }
       try{
         const parts=planGroundLookout([0,p.y,0],probe);
         assert.equal(samples,81);
         const railPoint=new V(...s.p);
         const gap=p.distanceTo(railPoint);
         candidates.push({s,p,q,at,parts,samples,angle,gap});
       }catch(e){assert.match(String(e),/bearing floor/);}
       attempts.push({xyz:p.toArray(),angle,samples});
     }
   }
   if(candidates.length>=4)break;
 }
 if(!candidates.length){
   write(out,JSON.stringify({status:"HOLD_NO_FLOOR_FOOTPRINT",source,attempts,notRun:["mount","walk","Android"]},null,2)+"\n",{flag:"wx"});
   throw Error("No trustworthy full-footprint river-bank location");
 }
 candidates.sort((a,b)=>a.gap-b.gap||a.angle-b.angle);
 const {s,p,q,at,parts,samples,angle,gap}=candidates[0];
 const floorSolids=new Set(),barriers=new Set();
 const group=new T.Group();group.name="m03.river-lookout.native-pilot";scene.add(group);
 const tint={stone:0x655e55,deck:0x825839,post:0x68472f,rail:0x754c30};
 for(const [i,part] of parts.entries()){
   const xyz=at(part.center[0],part.center[2],part.center[1]-p.y);
   const mesh=new T.Mesh(new T.BoxGeometry(...part.size),new T.MeshLambertMaterial({color:tint[part.kind]}));
   mesh.name=group.name+"."+part.kind+"."+i;mesh.position.copy(xyz);mesh.quaternion.copy(q);group.add(mesh);
   const collision=new R.Cuboid(...part.size.map(x=>x*.5));
   if(part.kind==="post"||part.kind==="rail"){
     assert(!phys.world.intersectionWithShape(xyz,q,collision,undefined,undefined,undefined,undefined,solid),
       "lookout guard collides with previously installed old world");
   }
   const c=phys.world.createCollider(R.ColliderDesc.cuboid(...part.size.map(x=>x*.5))
     .setTranslation(xyz.x,xyz.y,xyz.z).setRotation(q));
   assert(c.isValid()&&c.isEnabled()&&!c.isSensor());
   (part.kind==="stone"||part.kind==="deck"?floorSolids:barriers).add(c.handle);
 }
 phys.world.updateSceneQueries();
 const deck=parts.find(q=>q.kind==="deck"),areaM2=deck.size[0]*deck.size[2];
 const back=at(0,1.14,.023),actor=back.clone(),velocity=new V(),forward=at(0,-1).sub(p),actorHandle=phys.capsule.handle;
 assert(phys.canStand(actor));
 phys.warp(actor);
 const tape=[];let tick=0;
 function walk(sign,m,maxTicks){
   const start=actor.clone();
   for(let i=0;i<maxTicks;i++){
     velocity.x=forward.x*sign*.8;velocity.z=forward.z*sign*.8;velocity.y=Math.max(-4,velocity.y-9.81/60);
     const step=phys.move(actor,velocity,++tick/60);
     assert(step.length()<.082&&phys.capsule.handle===actorHandle);
     const advance=actor.clone().sub(start).dot(forward)*sign;
     if(i%10===0||advance>=m)tape.push({sign,xyz:actor.toArray(),grounded:phys.grounded,advance});
     if(advance>=m)return advance;
   }
   return actor.clone().sub(start).dot(forward)*sign;
 }
 const inbound=walk(1,1.14,160),atLookout=actor.clone();
 assert(inbound>=1.14&&phys.grounded);
 const held=phys.world.castRayAndGetNormal(new R.Ray(actor.clone().addScaledVector(up,.35),down),
   .52,true,undefined,undefined,undefined,undefined,c=>floorSolids.has(c.handle));
 assert(held&&held.normal.y>.98&&Math.abs(actor.y-.083-p.y)<.05,"actual capsule must be supported by the new deck");
 const ahead=walk(1,1.1,180),stop=actor.clone();
 assert(ahead<.57&&phys.grounded,"protective guard must physically stop the capsule");
 const outbound=walk(-1,inbound+ahead-.04,220);
 assert(outbound>1.03&&phys.grounded&&actor.distanceTo(back)<.14);
 assert.equal(canvas.dataset.m02Unified,beforeOwner);
 assert(stage.buffers.every(n=>phys.world.getCollider(n)?.isEnabled()));
 assert.deepEqual([...old.data].slice(0,saved.length),saved);
 const result={status:"PASS_NATIVE_RIVER_LOOKOUT_WALK_AND_GUARD",source,surveySHA:hash(read(surveyPath)),
   scope:"Actual co-installed map geometry and one native Rapier foot capsule; local river-bank attraction, no rail access grant or public placement.",
   region:s.id,layer:s.layer,xyz:p.toArray(),angle,shortlistReferenceRailM:s.m,straightDistanceToReferenceRailM:gap,
   attempts,samples,parts:parts.map(k=>({...k,realWorldCenter:at(k.center[0],k.center[2],k.center[1]-p.y).toArray()})),
   areaM2,walking:{inbound,atLookout:atLookout.toArray(),guardStop:stop.toArray(),attemptedBeyondGuardM:1.1,actualGuardApproachM:ahead,outbound,tape},
   android:"NOT RUN",webTouch:"NOT RUN",routeGrant:false,addedRailM:0};
 write(out,JSON.stringify(result,null,2)+"\n",{flag:"wx"});
 }
}finally{await v.close();}
