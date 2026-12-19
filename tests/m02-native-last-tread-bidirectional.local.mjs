// Native Rapier + actual production-source terrain, shell, rail and map mount.
// Canvas stand-in uses @napi-rs/canvas (validation-only dependency).
// No Chrome/WebGL, i/o touch, real user saves, replay or field driving.
// Usage: node tests/m02-unified-registration.mjs DISTRICTS_JSON UNIFIED_WEB OUTPUT_JSON
import {createHash} from "node:crypto";
import {readFileSync as read,writeFileSync as write} from "node:fs";
import {dirname,join,resolve} from "node:path";
import {createRequire} from "node:module";
import assert from "node:assert/strict";
import {createServer} from "vite";
import * as T from "three";
const upperNativeWindow=process.env.WS_M02_YARD_SHAFT_CLOSED_WINDOW_NATIVE_PROBE==="1";
const closedReceiverProbe=upperNativeWindow||process.env.WS_M02_YARD_SHAFT_CLOSED_RECEIVER_PROBE==="1";
const rollingPinLossProbe=process.env.WS_M02_CABIN_RAIL_PIN_LOSS_PROBE==="1";
const railRollProbe=rollingPinLossProbe||process.env.WS_M02_CABIN_RAIL_ROLL_PROBE==="1";
const tetherProbe=process.env.WS_M02_CABIN_TETHER_PROBE==="1";
const dockSealProbe=railRollProbe||tetherProbe||process.env.WS_M02_CABIN_SEAL_PROBE==="1";
const cabinPoseProbe=process.env.WS_M02_CABIN_LOCAL_POSE_PROBE==="1";
const localDiagnostic=true;
const liveStepAudit=process.env.WS_M02_DRY_TREAD_MOUNTED_CLEARANCE_NATIVE==="1";
const returnTread=process.env.WS_M02_DRY_EXIT_LAST_TREAD_NATIVE==="1";
assert(!liveStepAudit||returnTread);
const reportDone=Symbol("native isolated exit geometry checked");
const coachTrial=true,seatTrial=true,rollTrial=true;
const [disk,web,out,joinedProof]=process.argv.slice(2).map(x=>resolve(x));assert(disk&&web&&out&&joinedProof);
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
 ...(upperNativeWindow?{WS_M02_SHAFT_CLOSED_WINDOW_NATIVE:"1"}:{}),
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
 const transferRef="cd1d8167297d3c839923eea059e80a2d50bf326b";
 const {buildTransferSite}=await v.ssrLoadModule("/studio/forge/m02-transfer-site.ts");
 const {forgeTransferCivils}=await v.ssrLoadModule("/studio/forge/m02-transfer-civils.ts");
 const {privateTransferGround}=await mod("cartography/m02-transfer-ground");
 const {path,reserved}=await mod("land"),{waters:realWater}=await mod("cartography/water/map"),{withinWorld:inside}=await mod("cartography/active");
 const recipe=JSON.parse(read("studio/examples/m02/ridge-transfer.candidate.json"));
 const donor=JSON.parse(read("studio/examples/m02/ridge-tide-link.candidate.json")).map.runs.find(q=>q.id===recipe.source.mineLead);
 const dep=buildTransferSite(recipe,donor,"2b89badf33f4f38dc165e7f09c6733f5a3566af595e674db9384129279876090");
 const normalProtect=(x,z)=>!inside(x,z)||reserved(x,z,.15)||path(x,z)<3.2||!!realWater.surface(x,z,10.35);
 const shaftRelief=new Set(site.ground.map(([x,z])=>x+","+z));
 const protectedVertices=new Set([...cuts,...site.halves].flatMap(([x,z])=>[x+","+z,(x+1)+","+z,x+","+(z+1),(x+1)+","+(z+1)]));
 const protection=(x,z)=>normalProtect(x,z)||protectedVertices.has(x+","+z)||shaftRelief.has(x+","+z);
 let transferGround,transferWorks;
 await mountM02Landscape(retained=>{
   const original=privateTransferGround(forgeTransferCivils(dep,recipe,retained,normalProtect),normalProtect)(retained);
   const conflicts=site.ground.flatMap(([x,z])=>Math.abs(original(x,z)-retained(x,z))>1e-7?[{x,z,depthM:retained(x,z)-original(x,z)}]:[]);
   assert(conflicts.length>0,"old proposal must preserve the actual overlap negative example");
   console.log("Original transfer would overwrite exact shaft relief",JSON.stringify(conflicts));
   let work;
   try {work=forgeTransferCivils(dep,recipe,retained,protection);}
   catch(e){write(out,JSON.stringify({status:"HOLD_PROTECTED_TERRAIN",conflicts,error:String(e),transferRef,scope:"No change applied; existing pinned shaft and protected cut corners kept."},null,2)+"\n",{flag:"wx"});throw e;}
   transferWorks=work;
   const baked=privateTransferGround(work,protection)(retained);
   const {a,b,c,d}=work.bounds,changed=[];
   for(let x=a;x<=b;x++)for(let z=c;z<=d;z++){
      const previous=retained(x,z),after=baked(x,z);
      if(Math.abs(previous-after)<1e-7)continue;
      assert(!protectedVertices.has(x+","+z)&&!shaftRelief.has(x+","+z),"depot must not touch existing civil vertices");
      assert(!protection(x,z)&&after<previous&&previous-after<=1.75);
      changed.push({x,z,previous,after});
   }
   assert(changed.length>0&&changed.length<180,"only strictly fewer protected-depot samples may be added");
   transferGround={changed,conflicts,bounds:work.bounds,changes:work.changes,transferRef};
   return baked;
 });
 assert(transferGround);
 assert([...cuts,...site.halves].every(([x,z,k])=>localOpenTriangle(x,z,k)));
 assert(site.ground.every(([x,z,,y],i)=>Math.abs(y-height(x,z))<1e-8&&before[i]-y>0));
 await initPhysics();
 const scene=new T.Scene(),phys=new Physics();
 (await mod("sky")).atmosphere(scene);
 (await mod("nature")).meadow(scene);
 phys.fitNextMineShell(()=>({...patchMineRock(scene.getObjectByName("network/rock")),bound:recordMineRock}));
 excavation(scene,phys);galleries(scene,phys);
 const canvas=new Node(),game={p:new T.Vector3(0,32,0)};
 const stores=await mod("core/save"),scope=await mod("core/u01-v2-copy"),old=new Mem();
 new stores.SaveBook(old);
 for(const key of [stores.OLD,stores.ORIGINAL,stores.RESTORE,"windstars.u01-g-ridge-tide-shaft-copy-v2."+stores.SLOT,
   "windstars.u01-g-jade-mirror-copy-v2."+stores.SLOT])old.setItem(key,"retained/"+key);
 const saved=[...old.data],copy=scope.prepareV2Copy(old,url);
 assert.equal(scope.copyPrefix,"windstars.u01-g-m02-unified-copy-v2.");assert.deepEqual([...old.data],saved);
 const h=await openM02WorldRail({scene,phys,canvas,game,hero:{},save(){},
  uiAvailable:()=>false,dryRail:()=>true,toast(){}});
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
 if(!upperNativeWindow)assert.equal(lampCounts.baseColliders,9758,"presentation must preserve the prior exact world collider count");
 else {
   const check=mine.upperReceiverNative;
   assert(check?.mainOnly&&check?.pinLive&&check?.pinLossDenied&&check?.noBranchGrant&&check.endM-check.startM===5&&check.checks===214&&check.bearers===9);
 }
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
 const rail=stage.line.routes.main,distance=rail.lengthM,counts={profile:0,newCollider:0,oldCollider:0,rail:0,support:0,water:0};
 const faults=[],bad=(kind,m,p,extra=null)=>{if(faults.length<18)faults.push({kind,m,xyz:p.toArray(),extra});};
 const box=new R.Cuboid(1.70,(2.775-.352)/2,1.145);
 const V=T.Vector3,down=new V(0,-1,0);
 let worstOverburden=Infinity;
 const sample=Math.ceil((distance-12)/.09);
 for(let i=0;!localDiagnostic&&i<=sample;i++){
  const m=6+(distance-12)*i/sample,f=railFrame(rail.at(m)),p=f.p.clone().addScaledVector(f.u,(2.775+.352)/2);
  const accept=c=>c.isEnabled()&&!c.isSensor()&&c.handle!==phys.capsule.handle;
  const overlap=phys.world.intersectionWithShape(p,f.q,box,undefined,undefined,undefined,undefined,accept);
  counts.profile++;
  if(overlap){
   const tag=oldScene.has(overlap.handle)?"oldCollider":"newCollider";counts[tag]++;bad(tag,m,p,overlap.translation());
  }
  const hit=(org,orient,limit,bag)=>phys.world.castRayAndGetNormal(new R.Ray(org,orient),limit,true,undefined,undefined,undefined,undefined,c=>bag.has(c.handle)&&c.isEnabled());
  for(const x of [-.53,.53]){
   const base=f.p.clone().addScaledVector(f.right,x),n=f.u.clone().negate(),q=base.clone().addScaledVector(f.u,.38);
   const steel=hit(q,n,.29,stage.steel);counts.rail++;
   if(!steel||f.u.dot(steel.normal)<.89)bad("rail",m,q);
   const bed=hit(base.clone().addScaledVector(f.u,.10),n,1.35,stage.roadbed), rock=hit(base.clone().addScaledVector(f.u,.10),n,2.15,stage.footing);
   counts.support++;
   if(!bed||!rock||rock.timeOfImpact<=bed.timeOfImpact)bad("support",m,base);
  }
  for(const x of [-2.9,0,2.9]){
   const a=f.p.clone().addScaledVector(f.right,x);
   if(!withinWorld(a.x,a.z))bad("off world",m,a);
   worstOverburden=Math.min(worstOverburden,terrainY(a.x,a.z)-a.y-4.05);
   for(const y of [-1.7,0,2,4.05]){
    const b=a.clone().addScaledVector(f.u,y);if(waters.sample(b,0))bad("water",m,b);counts.water++;
   }
  }
 }
 assert(Math.abs(distance-1040.450733282509)<1e-7);
 const survey={status:localDiagnostic?"NOT_RUN_STATIONARY_DIAGNOSTIC":faults.length?"HOLD":"PASS_SEALED_PHYSICAL_CO_INSTALLATION",scope:"The existing three-service physical host and sealed ten-region construction in one actual native world. No fourth enabled service, boarding, route transfer or Web admission.",registeredOwners:registry.owners,oldCollidersRetained:retained,newParts:stage.partCount,distance,regions:stage.regions.map(x=>x.id),endBuffers:stage.buffers.length,samples:{from:6,to:distance-6,count:sample+1},counts,faults,worstOverburden,routeGrants:0,android:"NOT RUN"};
 console.log(JSON.stringify(survey,null,2));
 const {mountIsolatedTransfer}=await mod("cartography/m02-transfer-native-fixture");
 phys.stream(new T.Vector3(...dep.deck.center));phys.world.updateSceneQueries();
 const rig=mountIsolatedTransfer(scene,phys.world,dep,recipe,transferWorks,undefined,true,true,false,false,true);
 assert.equal(rig.soil,null,"cannot duplicate world terrain");


 {
 const priorProofBytes=read(joinedProof);
 assert.equal(hash(priorProofBytes),"d5888ac38e5dacc28af9215f69c249e8731ba8534574cafa374eebf175dacc59");
 const priorProof=JSON.parse(priorProofBytes);
 assert.equal(priorProof.status,"PASS_NATIVE_RIDDEN_COACH_RETURN_AND_ACTUAL_SAME_PLAYER_MINE_SEAT");
 const lastFeet=priorProof.walking.tape.at(-1);
 assert(lastFeet.sign===-1&&lastFeet.grounded&&lastFeet.xyz.length===3&&lastFeet.xyz.every(Number.isFinite));
 const start=new T.Vector3(...lastFeet.xyz);
 const originalDeckExit=start.clone();
 const stop=JSON.parse(read("studio/examples/m02/silver-ridge.route.json")).construction.stops.find(x=>x.id==="m02.silver-ridge.a");
 assert(stop&&stop.platform?.center);
 const goal=new T.Vector3(...stop.platform.center);
 assert(rig.receiverBuffer?.isEnabled()&&!rig.receiverBuffer.isSensor());
 for(const [role,zone] of [["passenger","passenger-store"],["mine","platform"]]){
   const b=dep.contract.berths[role].find(k=>k.zone===zone),lane=Object.values(dep.lanes).find(x=>x.run.id===b.runId).lane;
   rig.initial(role,lane.at(b.sM),b.facing);
 }
 const poses=Object.fromEntries(Object.entries(rig.travel).map(([k,q])=>[k,q.c.map(x=>x.translation())]));
 phys.stream(start.clone().lerp(goal,.5));phys.world.updateSceneQueries();
 const water=(p)=>!!waters.sample(p.clone().add(new T.Vector3(0,.04,0)),10.35);
 const solids=c=>c.isEnabled()&&!c.isSensor()&&c.handle!==phys.capsule.handle;
 const Q=new T.Quaternion(),up=new T.Vector3(0,1,0)
 const caps=new R.Capsule(.56,.30),N=.5, xmin=Math.floor(Math.min(start.x,goal.x)-8), xmax=Math.ceil(Math.max(start.x,goal.x)+8),
       zmin=Math.floor(Math.min(start.z,goal.z)-12), zmax=Math.ceil(Math.max(start.z,goal.z)+12);
 const report={status:"HOLD_NO_ROUTE",scope:"Shortest physically probed graph only in the surveyed native corridor; no rail/terrain edited, no shaft custody or ride. True Tide owner upper station is the pedestrian endpoint.",target:stop.id,start:start.toArray(),goal:goal.toArray(),nodes:0,edges:0,waterRejected:0,floorRejected:0,capsuleRejected:0,stepRejected:0,controllerStepEdges:0};
 const save=()=>write(out,JSON.stringify(report,null,2)+"\n",{mode:0o600});
 function dryFloorSample(x,z){
   const hit=phys.world.castRayAndGetNormal(new R.Ray(new T.Vector3(x,39,z),down),13,true,undefined,undefined,undefined,undefined,solids);
   if(!hit||hit.normal.y<.82){report.floorRejected++;return null;}
   const p=new T.Vector3(x,39-hit.timeOfImpact+.013,z);
   if(water(p)){report.waterRejected++;return null;}
   if(phys.world.intersectionWithShape(p.clone().addScaledVector(up,.89),Q,caps,undefined,undefined,undefined,undefined,solids)){report.capsuleRejected++;return null;}
   return p;
 }
 // Exercise the original seven physical steps with the real controller
 // before asking the survey to connect beyond the deck. No second spawn.
 const actor=originalDeckExit.clone(),v=new T.Vector3(),step=1/60;
 phys.stream(actor);phys.world.updateSceneQueries();assert(phys.canStand(actor));phys.warp(actor);
 const id=phys.capsule.handle;let tick=0,pedestrian=0; const trace=[actor.toArray()];
 const treads=transferWorks.solids.filter(o=>o.kind==="walk"&&o.id.includes(".exit."));
 assert(treads.length===7);
 const risers=treads.map(t=>new T.Vector3(t.center[0],t.center[1]+t.size[1]/2,t.center[2]));
 const outAxis=risers[6].clone().sub(risers[5]).setY(0).normalize();
 const near=risers[0].clone().addScaledVector(outAxis,-.48);near.y=dep.deck.deckY;
 const after=risers[6].clone().addScaledVector(outAxis,.62);
 const groundedAfter=dryFloorSample(after.x,after.z);
 report.exitTreads=treads.map((o,i)=>({id:o.id,top:risers[i].toArray()}));
 report.exitGround=groundedAfter?.toArray()??null;
 if(!returnTread){
   assert(!scene.getObjectByName("m02.ridge-tide.exchange.pedestrian-last-ground-step.trial"));
   assert(risers.length===7&&groundedAfter&&risers[6].y-(groundedAfter.y-.013)>.32);
   report.status="PASS_NATIVE_DEFAULT_SEVEN_EXIT_TREADS_UNCHANGED";
   report.baselineGroundGapM=risers[6].y-(groundedAfter.y-.013);
   report.shaftCapRetained=rig.receiverBuffer.isEnabled();
   assert(!scene.getObjectByName("m02.ridge-tide.exchange.pedestrian-last-ground-step.trial"));
   report.assetBase=JSON.parse(read(web+".receipt.json")).result;
   save();console.log(report.status);throw reportDone;
 }
 // A single ground-backed candidate piece on the already surveyed outside
 // of the deck, never a ground modification or a shaft route. No lift
 // authority or collision settings are changed.
 assert(groundedAfter,"missing actual lower landing baseline");
 const oldTop=risers[6],side=new T.Vector3(-outAxis.z,0,outAxis.x);
 const groundOnly=c=>solids(c)&&!rig.physical.has(c.handle), attempts=[];
 let selected;
 for(const along of [.33,.29,.37])for(const lateral of [0,.12,-.12]){
   if(selected)break;
   const candidate=oldTop.clone().addScaledVector(outAxis,along).addScaledVector(side,lateral),samples=[];
   for(const aa of [-.17,0,.17])for(const bb of [-.46,0,.46]){
     const q=candidate.clone().addScaledVector(outAxis,aa).addScaledVector(side,bb);
     const protectedGround=normalProtect(q.x,q.z)||shaftRelief.has(Math.round(q.x)+","+Math.round(q.z));
     q.y=oldTop.y+.45;
     const h=phys.world.castRayAndGetNormal(new R.Ray(q,down),1.45,true,undefined,undefined,undefined,undefined,groundOnly);
     if(!h){samples.push({protectedGround,solid:false});continue;}
     const gy=q.y-h.timeOfImpact;
     samples.push({protectedGround,solid:true,y:gy,normal:h.normal.y,wet:water(new T.Vector3(q.x,gy+.03,q.z))});
   }
   const ys=samples.flatMap(x=>x.solid?[x.y]:[]);
   const landingY=groundedAfter.y-.013;
   const y=Math.max((oldTop.y+landingY)/2,Math.max(...ys)+.050);
   const ok=ys.length===9&&samples.every(x=>!x.protectedGround&&!x.wet&&x.normal>=.88)&&
     oldTop.y-y>=.045&&oldTop.y-y<=.28&&y-landingY>=.045&&y-landingY<=.28&&y-Math.min(...ys)<.48;
   attempts.push({along,lateral,y,ok,samples});
   if(ok)selected={candidate,y,ys};
 }
 report.lastGapTreadCandidates=attempts;save();
 assert(selected,"no supported dry minimal tread fits sampled terrain and controller height at this exit");
 const {candidate:mid,y,ys:depths}=selected;
 const bottom=Math.min(...depths)-.035,sz=[.40,y-bottom,1.05],center=new T.Vector3(mid.x,(bottom+y)/2,mid.z);
 const rot=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(outAxis,up,side));
 const collide=phys.world.intersectionWithShape(center,rot,new R.Cuboid(...sz.map(z=>z/2)),undefined,undefined,undefined,undefined,c=>{
   const q=rig.physical.get(c.handle);
   return c.isEnabled()&&!c.isSensor()&&!!q&&q.group!=="walk";
 });
 assert(!collide,"new physical tread conflicts with an existing railway or structure");
 let sweptRailSamples=0,minRailSide=Infinity;
 const newlyProvedShape=new R.Cuboid(sz[0]/2,sz[1]/2,sz[2]/2),railEnvelope=new R.Cuboid(4.56,1.26,1.31);
 for(const rail of [...Object.values(dep.lanes).map(q=>q.lane),dep.old]){
   const n=Math.ceil(rail.lengthM/.20);
   for(let i=0;i<=n;i++){
     const f=railFrame(rail.at(i*rail.lengthM/n));sweptRailSamples++;
     minRailSide=Math.min(minRailSide,Math.abs(center.clone().sub(f.p).dot(f.right)));
     assert(!newlyProvedShape.intersectsShape(center,rot,railEnvelope,f.p.clone().addScaledVector(f.u,1.53),f.q),
       "ground-backed tread intersects measured complete train clearance sweep");
   }
 }
 const coll=phys.world.createCollider(R.ColliderDesc.cuboid(sz[0]/2,sz[1]/2,sz[2]/2)
   .setTranslation(center.x,center.y,center.z).setRotation(rot));
 const mesh=new T.Mesh(new T.BoxGeometry(...sz),new T.MeshLambertMaterial({color:0x7b726d}));
 mesh.name="m02.ridge-tide.exchange.pedestrian-last-ground-step.trial";mesh.position.copy(center);mesh.quaternion.copy(rot);scene.add(mesh);
 phys.world.updateSceneQueries();
 const top=new T.Vector3(mid.x,y,mid.z);
 const treadRead=phys.world.castRayAndGetNormal(new R.Ray(top.clone().addScaledVector(up,.10),down),.16,true,
   undefined,undefined,undefined,undefined,c=>c.handle===coll.handle&&c.isEnabled()&&!c.isSensor());
 assert(treadRead&&treadRead.normal.y>.99&&Math.abs(treadRead.timeOfImpact-.10)<.004);
 // Compare the actual mounted collider, not a separately re-created
 // step shape. The yard receiver sweep is the same 581 pose stock model
 // as the earlier static cross-fixture comparator. No vehicle is moved.
 let previousMounted=null;
 function liveClearance(stage){
   const c=phys.world.getCollider(coll.handle),cap=rig.receiverBuffer;
   assert(c?.isValid()&&c.isEnabled()&&!c.isSensor()&&c.parent()===null);
   assert(cap?.isValid()&&cap.isEnabled()&&!cap.isSensor()&&cap.parent()===null);
   assert(mine.externalCap?.id==="m02.ridge-link.saddle.limit"&&mine.noPublicRouting);
   const mapped=rig.physical.get(cap.handle);
   assert(mapped?.group==="receiver-closed"&&mapped.id.endsWith(".receiver-closed-crossbar"));
   const capture=x=>({position:{...x.translation()},rotation:{...x.rotation()},enabled:x.isEnabled(),sensor:x.isSensor()});
   const stable={step:capture(c),yardCap:capture(cap),
      vehicles:Object.fromEntries(Object.entries(rig.travel).map(([role,w])=>[role,{stationary:w.stationary,bodies:w.c.map(capture)}]))};
   if(previousMounted)assert.deepEqual(stable,previousMounted);
   else previousMounted=stable;
   const groundStep=read(process.argv[6]);
   assert.equal(hash(groundStep),"d90e211aabbdbb399c02fff6f7c6e9f0916b00d0bfe4d83cf0697349eac32ac3");
   const known=JSON.parse(groundStep).lastGapTread;
   assert.deepEqual(top.toArray(),known.centre);assert.equal(bottom,known.bottomY);
   const stock=new R.Cuboid(1.70,2.354/2,1.145),lane=dep.lanes.lead.lane,rows=[];
   const from=dep.old.at(dep.donorToeM).position;
   assert(new T.Vector3(...from).distanceTo(railFrame(lane.at(0)).p)<1e-8);
   for(let i=0;i<=580;i++){
     const s=i*.01,f=railFrame(lane.at(s)),center=f.p.clone().addScaledVector(f.u,.206+2.354/2);
     const q=stock.contactShape(center,f.q,c.shape,c.translation(),c.rotation(),100);
     assert(q&&Number.isFinite(q.distance));
     const raw=[];
     phys.world.intersectionsWithShape(center,f.q,stock,w=>{raw.push(w.handle);return true;},undefined,undefined,undefined,undefined,
       w=>w.handle===c.handle&&w.isEnabled()&&!w.isSensor());
     assert(!raw.length&&!stock.intersectsShape(center,f.q,c.shape,c.translation(),c.rotation()));
     rows.push({s,railFrameXYZ:f.p.toArray(),stockBoxXYZ:center.toArray(),distanceM:q.distance});
   }
   const closest=rows.reduce((a,b)=>b.distanceM<a.distanceM?b:a);
   const compare=25.310523986816406,gate=25.310523;
   const parked=Object.entries(rig.travel).flatMap(([role,w])=>w.c.map((b,k)=>{
     const q=b.shape.contactShape(b.translation(),b.rotation(),c.shape,c.translation(),c.rotation(),100);
     assert(w.stationary&&b.isEnabled()&&!b.isSensor()&&q&&Number.isFinite(q.distance)&&q.distance>0);
     return {role,k,distanceM:q.distance,actualXYZ:b.translation()};
   }));
   const capRead=cap.shape.contactShape(cap.translation(),cap.rotation(),c.shape,c.translation(),c.rotation(),100);
   assert(capRead&&Number.isFinite(capRead.distance)&&capRead.distance>0);
   (report.mountedClearance??=[]).push({stage,closest,comparisonM:compare,deltaM:closest.distanceM-compare,gate,
      parkedBodies:parked,activeYardCapGapM:capRead.distance,realTreadHitCollider:true,oldTideExteriorCap:mine.externalCap,stable,rows});
   save();
   // Threshold is scoped solely to the corresponding archived receiver
   // stock-box sweep, never the other already-stationary cars or cap.
   assert(closest.distanceM>=gate,"installed exact step reduced archived receiver stock box clearance");
 }
 if(liveStepAudit)liveClearance("before-pedestrian");
 risers.push(top);
 report.lastGapTread={centre:top.toArray(),bottomY:bottom,supportSamples:depths.length,
    noFloat:true,firstRiseM:oldTop.y-y,secondRiseM:y-(groundedAfter.y-.013),noRailConflict:true,sweptRailSamples};
 save();
 report.status="HOLD_PHYSICAL_EXIT_PENDING";save();
 function realStride(p,k,max=210,shoe=null){
   let reached=false;
   for(let i=0;i<max;i++){
     const d=p.clone().sub(actor);d.y=0;
     if(d.length()<(shoe?.025:.068)&&phys.grounded&&Math.abs(actor.y-p.y)<(shoe?.075:.19)&&(!shoe||shoe())){reached=true;break;}
     if(shoe&&d.length()<.022)d.set(0,0,0);else d.normalize().multiplyScalar(.94);d.y=Math.max(-4,v.y-9.81*step);v.copy(d);
     const prior=actor.clone();phys.move(actor,v,++tick*step);const l=actor.distanceTo(prior);
     const horizontal=Math.hypot(actor.x-prior.x,actor.z-prior.z),dy=actor.y-prior.y;
     if(l>=.10){
       // A real upward autostep can be larger than a normal stride.
       // Require the unchanged 0.32m controller bound and a real known
       // walk/deck/natural support surface right beneath the same capsule.
       const foot=phys.world.castRayAndGetNormal(new R.Ray(actor.clone().addScaledVector(up,.12),down),.19,
           true,undefined,undefined,undefined,undefined,c=>solids(c)&&(c.handle===coll.handle||["walk","deck"].includes(rig.physical.get(c.handle)?.group??"")||groundOnly(c)));
       assert(horizontal<.05&&Math.abs(dy)<=.29&&phys.grounded&&foot&&foot.normal.y>=.82&&Math.abs(foot.timeOfImpact-.12)<.066,
         JSON.stringify({k,tick,step:"unsupported long stride",horizontal,dy,prior:prior.toArray(),next:actor.toArray(),grounded:phys.grounded,hit:foot?.timeOfImpact}));
       (report.supportWitnessedAutosteps??=[]).push({horizontal,dy,hitNormal:foot.normal.y,k});
     }
     assert(phys.capsule.handle===id&&phys.capsule.isEnabled()&&!water(actor),JSON.stringify({k,tick,stride:l,prior:prior.toArray(),next:actor.toArray(),wet:water(actor),grounded:phys.grounded}));
     pedestrian+=l;if(tick%24===0)trace.push(actor.toArray());
     if(tick%180===0){report.live={k,tick,pedestrian,actual:actor.toArray(),goal:p.toArray(),grounded:phys.grounded};save();console.log("actual Tide pedestrian",JSON.stringify(report.live));}
   }
   if(!reached)throw Error("real actor did not reach measured support "+JSON.stringify({k,p:p.toArray(),actor:actor.toArray()}));
 }
 try{
   const center=new T.Vector3(...dep.deck.center);center.y=dep.deck.deckY;
   realStride(center,"deck-centre");realStride(near,"exit threshold");
   for(const [i,p] of risers.entries())realStride(p,"physical exit tread "+i);
   assert(groundedAfter,"no true dry standing landing past last installed tread");
   // Aim beyond the 0.30m physical capsule overhang after the tread edge.
   const ends=[];
   for(const long of [.63,.72,.81,.87,.93,1.0,1.10])for(const lat of [-.92,-.82,-.68,-.45,-.23,0,.23,.45,.68,.82,.92]){
     const p=oldTop.clone().addScaledVector(outAxis,long).addScaledVector(side,lat);
     const d=p.clone().sub(mid);
     const away=Math.hypot(Math.max(0,Math.abs(d.dot(outAxis))-.20),Math.max(0,Math.abs(d.dot(side))-.525));
     if(away<=.41)continue;
     const nat=dryFloorSample(p.x,p.z);
     if(!nat)continue;
     const drop=y-(nat.y-.013),ok=drop>=-.10&&drop<=.31;
     ends.push({point:nat,drop,ok,away,long,lat});
   }
   report.measuredLandings=ends.map(o=>({...o,point:o.point.toArray()}));save();
   const chosen=ends.filter(o=>o.ok).sort((a,b)=>a.point.distanceTo(actor)-b.point.distanceTo(actor))[0];
   assert(chosen,"no preserved natural landing clears capsule overhang and unchanged snap tolerance");
   const groundRay=()=>phys.world.castRayAndGetNormal(new R.Ray(actor.clone().addScaledVector(up,.12),down),.17,
       true,undefined,undefined,undefined,undefined,groundOnly);
   const shoe=()=>{const h=groundRay();return h&&h.normal.y>=.82&&Math.abs(h.timeOfImpact-.12)<.05;};
   report.chosenLanding={position:chosen.point.toArray(),clearDistanceBeyondTread:chosen.away,drop:chosen.drop};save();
   realStride(chosen.point,"actual preserved natural ground past full capsule overhang",220,shoe);
   const h=groundRay();
   assert(h&&h.normal.y>=.82&&Math.abs(h.timeOfImpact-.12)<.065,"actual actor still is not supported by natural ground");
   report.naturalLanding={dry:true,sourceUnmodified:true,normalY:h.normal.y,witnessGapM:Math.abs(h.timeOfImpact-.12)};
   assert(coll.isEnabled()&&!coll.isSensor()&&rig.receiverBuffer.isEnabled()&&canvas.dataset.m02Unified===beforeOwner);
   for(const [role,box] of Object.entries(rig.travel))assert.deepEqual(box.c.map(x=>x.translation()),poses[role]);
   report.realExit={walkM:pedestrian,ticks:tick,actual:actor.toArray()}; start.copy(actor);save();
   console.log("actual exit reached",JSON.stringify(report.realExit));
 }catch(e){report.error=String(e.stack??e);report.actualTrace=trace;save();throw e;}

 try{
   const startReturn=actor.clone(), priorM=pedestrian, beginTick=tick;
   for(let i=risers.length-1;i>=0;i--)realStride(risers[i],"actual return tread "+i);
   realStride(near,"real return deck threshold");
   realStride(originalDeckExit,"original dry deck position");
   const deck=phys.world.castRayAndGetNormal(new R.Ray(actor.clone().addScaledVector(up,.12),down),.19,true,
       undefined,undefined,undefined,undefined,c=>solids(c)&&rig.physical.get(c.handle)?.group==="deck");
   assert(phys.grounded&&deck&&Math.abs(deck.timeOfImpact-.12)<.06&&actor.distanceTo(originalDeckExit)<.16);
   assert(coll.isEnabled()&&!coll.isSensor()&&rig.receiverBuffer.isEnabled()&&!rig.receiverBuffer.isSensor());
   assert.deepEqual([...old.data].slice(0,saved.length),saved);
   assert.equal(canvas.dataset.m02Unified,beforeOwner);
   for(const [role,box] of Object.entries(rig.travel))assert.deepEqual(box.c.map(x=>x.translation()),poses[role]);
   if(liveStepAudit)liveClearance("after-pedestrian-return");
   report.status=liveStepAudit?"PASS_NATIVE_SAME_SCENE_MOUNTED_TREAD_CLEARANCE":"PASS_NATIVE_DRY_BACKED_LAST_TREAD_BIDIRECTIONAL";
   report.scope="One independent dry ground-backed exit tread, not default world. Same native player crosses original deck/treads to unchanged dry terrain and walks back over the same local geometry. No route to another station proved or shaft/yard transfer authority.";
   report.realReturn={walkM:pedestrian-priorM,ticks:tick-beginTick,actual:actor.toArray(),from:startReturn.toArray(),originalDeckSupport:true};
   report.shaftCapRetained=true;report.originalVehiclesAndLegacyKeysUnchanged=true;
   report.assetBase=JSON.parse(read(web+".receipt.json")).result;
   trace.push(actor.toArray());report.actualTrace=trace;delete report.live;save();
   console.log(report.status,JSON.stringify({realExit:report.realExit,realReturn:report.realReturn}));
 }catch(e){report.error=String(e.stack??e);report.actualTrace=trace;save();throw e;}
 }
}catch(e){if(e!==reportDone)throw e;}finally{await v.close();}
