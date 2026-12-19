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

const [disk,web,out]=process.argv.slice(2).map(x=>resolve(x));assert(disk&&web&&out);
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
 const rig=mountIsolatedTransfer(scene,phys.world,dep,recipe,transferWorks,undefined,true,true,true,false,true,true);
 assert.equal(rig.soil,null,"cannot duplicate world terrain");


 const {makeNativeTransferTravel}=await mod("cartography/m02-transfer-travel");
 const {bindNativeTransferDesk}=await mod("cartography/m02-transfer-desk");
 const cars={};
 for(const role of ["passenger","mine"]){
   const berth=dep.contract.berths[role].find(b=>b.zone===(role==="passenger"?"surface":"mine-store"));
   assert(berth);
   const run=Object.values(dep.lanes).find(q=>q.run.id===berth.runId);assert(run);
   rig.initial(role,run.lane.at(berth.sM),berth.facing);
   cars[role]=makeNativeTransferTravel(dep,phys.world,rig,role,berth);
 }
 const actor=new T.Vector3(dep.deck.center[0],dep.deck.deckY+.006,dep.deck.center[2]);
 const dt=1/60,zero=new T.Vector3();
 phys.world.updateSceneQueries();assert(phys.canStand(actor));phys.warp(actor);
 for(let j=0;j<20;j++){zero.y=Math.max(-4,zero.y-9.81*dt);phys.move(actor,zero,j*dt);}
 const anchor=actor.clone(),actorId=phys.capsule.handle;
 const physicalFloor=()=>phys.capsule.isEnabled()&&phys.grounded&&phys.capsule.handle===actorId&&
  !!phys.world.castRayAndGetNormal(new R.Ray(actor.clone().add(new T.Vector3(0,.12,0)),{x:0,y:-1,z:0}),.18,true,
    undefined,undefined,undefined,undefined,c=>rig.physical.get(c.handle)?.group==="deck"&&c.isEnabled()&&!c.isSensor());
 assert(physicalFloor());
 // These are actual host facts: this enabled capsule on the deck cannot own
 // either closed seat, and the physical shaft receiver stays capped.
 let mineSeat=null;
 const witness=()=>({on:mineSeat?.view().phase==="seated"&&!phys.capsule.isEnabled()?dep.contract.vehicles.mine:null,safePlatform:physicalFloor()});
 const shaft=()=>({valid:false,landedUpper:false,aligned:false,pin:false,deckFree:false,authorisedVehicle:null});
 const black=bindNativeTransferDesk(dep,rig,phys.world,cars,{observePlayer:witness,observeShaft:shaft});
 assert.equal(black.startEmptyPassengerArrival(),false);
 const createDesk=()=>bindNativeTransferDesk(dep,rig,phys.world,cars,{observePlayer:witness,observeShaft:shaft,emptyPassengerCommissioning:true});
 const verifyNoMotion=(name,why,change,restore)=>{
   const pilot=createDesk();
   change();phys.world.updateSceneQueries();
   try{
     assert(pilot.startEmptyPassengerArrival());rig.fixed(dt);
     const c=pilot.step(rig.tick);
     assert.equal(c.kind,"brake-both",name+JSON.stringify(c));assert.equal(c.reason,why);
     assert.equal(cars.passenger.cart.view().v,0);assert.equal(cars.passenger.evidence.totalM,0);
     return {name,reason:c.reason,noAuthority:true};
   }finally{restore();phys.world.updateSceneQueries();}
 };
 const negatives=[
   verifyNoMotion("actual player capsule unavailable","empty-coach-commissioning-witness-lost",
     ()=>phys.capsule.setEnabled(false),()=>phys.capsule.setEnabled(true)),
   verifyNoMotion("east collider pin unavailable","moving-or-occupied-unproved-point",
     ()=>rig.points.east.pin.setEnabled(false),()=>rig.points.east.pin.setEnabled(true)),
 ];
 const f=railFrame(dep.lanes.surface.lane.at(2.0)),b=f.p.clone().addScaledVector(f.u,1.03);
 let intruder;
 negatives.push(verifyNoMotion("unregistered physical corridor obstruction","route-blocked-or-storage-full",
   ()=>{intruder=phys.world.createCollider(R.ColliderDesc.cuboid(.23,.40,.44).setTranslation(b.x,b.y,b.z).setRotation(f.q));},
   ()=>phys.world.removeCollider(intruder,true)));
 assert(physicalFloor());
 const desk=createDesk();
 const stock=Object.fromEntries(Object.keys(cars).map(role=>[role,rig.travel[role].c.map(c=>c.handle)]));
 const other=rig.travel.mine.c.map(c=>c.translation());
 const start=desk.snapshot(rig.tick);
 const report={status:"HOLD",scope:"Native-only empty coach arrival guarded by live rail and an actual person safely on its platform. No rider, inter-vehicle transfer, Web or Android.",
  original:start.vehicles,negatives,defaultOffRefused:true,events:[],assetBase:JSON.parse(read(web+".receipt.json")).result};
 const save=()=>write(out,JSON.stringify(report,null,2)+"\n",{mode:0o600});
 const log=(name,x)=>{report.events.push({name,...x});save();console.log(name,JSON.stringify(x));};
 save();
 try{
   assert(start.vehicles.passenger.planted&&start.vehicles.passenger.berth==="surface");
   assert(start.vehicles.mine.planted&&start.vehicles.mine.berth==="mine-store");
   assert(desk.startEmptyPassengerArrival());
   let permit=false,didStart=false;
   for(let i=0;i<=2000;i++){
     rig.fixed(dt);
     const c=desk.step(rig.tick);
     if(i%120===0||c.kind==="brake-both"||c.kind==="yard-complete")
        log("rail tick",{i,kind:c.kind,car:cars.passenger.cart.view(),motion:cars.passenger.evidence,point:rig.feedback("east")});
     assert(actor.distanceTo(anchor)<.00001&&physicalFloor());
     assert(rig.receiverBuffer?.isEnabled()&&rig.openBoardingRole===null);
     assert.deepEqual(rig.travel.mine.c.map(k=>k.translation()),other);
     assert.deepEqual(rig.travel.passenger.c.map(k=>k.handle),stock.passenger);
     assert.deepEqual(rig.travel.mine.c.map(k=>k.handle),stock.mine);
     permit=c.kind==="run"&&c.vehicle===dep.contract.vehicles.passenger&&c.expiresAtTick===rig.tick&&
       c.throat==="east"&&c.side==="through"&&c.from.zone==="surface"&&c.to.zone==="platform";
     if(c.kind==="request-point"){
       assert(c.throat==="east"&&c.side==="through"&&!cars.passenger.target());
       assert(rig.request(c.throat,c.side));
     }
     if(c.kind==="brake-both")throw Error(JSON.stringify({c,p:desk.snapshot(rig.tick)}));
     if(permit&&!cars.passenger.target()){
       assert(!didStart);didStart=true;cars.passenger.begin(c.to,()=>permit);
     }
     if(cars.passenger.target())cars.passenger.step(dt);
     if(c.kind==="yard-complete"){
       assert(c.direction==="empty-passenger-arrive"&&didStart);
       const q=cars.passenger.cart.view(), st=desk.snapshot(rig.tick);
       assert(q.v===0&&q.arm==="brake"&&!q.blockedBy&&st.vehicles.passenger.planted&&st.vehicles.passenger.berth==="platform");
       assert(rig.feedback("east").pin==="through"&&rig.feedback("east").runningHeadProved);
       assert(cars.passenger.evidence.totalM>5&&cars.passenger.evidence.continuousSteps>60);
       assert(!cars.passenger.evidence.lastFault);
       assert.equal(canvas.dataset.m02Unified,beforeOwner);
       assert.deepEqual([...old.data].slice(0,saved.length),saved);
       assert.equal(st.shaft.authorisedVehicle,null);

       report.arrival={terminal:st.vehicles,motion:{...cars.passenger.evidence},heldMine:true};save();break;
     }
     if(cars.passenger.evidence.lastFault)throw Error("actual coach motion held: "+cars.passenger.evidence.lastFault);
     if(i===2000)throw Error("actual movement budget exhausted");
   }
   assert(report.arrival);
   assert(rig.closeBoarding(new Set([actorId]))===false);
   let walkerTick=20;
   const walkTo=(goal,expected,max=350)=>{
     const from=actor.clone();
     let sum=0;
     for(let i=0;i<max;i++){
       const d=goal.clone().sub(actor);d.y=0;
       if(d.length()<.022&&phys.grounded&&expected())return sum;
       const old=actor.clone(),v=d.normalize().multiplyScalar(.72);
       v.y=Math.max(-4,zero.y-9.81*dt);
       phys.move(actor,v,++walkerTick*dt);zero.y=v.y;
       const n=actor.distanceTo(old);sum+=n;
       assert(n<.085&&phys.capsule.handle===actorId&&phys.capsule.isEnabled());
       if(i%35===0)log("actor step",{i,sum,world:actor.toArray(),grounded:phys.grounded,goal:goal.toArray()});
     }
     throw Error("actual same capsule did not reach "+JSON.stringify({from:from.toArray(),goal:goal.toArray(),at:actor.toArray(),s:sum,grounded:phys.grounded}));
   };
   const support=(id)=>()=>{
     const hit=phys.world.castRayAndGetNormal(new R.Ray(actor.clone().add(new T.Vector3(0,.12,0)),{x:0,y:-1,z:0}),.18,true,
       undefined,undefined,undefined,undefined,c=>c.handle===id&&c.isEnabled()&&!c.isSensor());
     return !!hit&&hit.normal.y>.96;
   };
   const passengerBerth=cars.passenger.current(), coach=rig.travel.passenger.c[1];
   const viewBefore=rig.passengerVisual.root.getObjectByName("coach").getWorldPosition(new T.Vector3());
   const plate=rig.openBoarding("passenger",cars.passenger.point(),passengerBerth.facing);
   const viewAfter=rig.passengerVisual.root.getObjectByName("coach").getWorldPosition(new T.Vector3());
   assert(viewAfter.distanceTo(viewBefore)<.00005,"docking moved the displayed coach");
   const alignment=new T.Vector3(plate.sill.x,0,plate.sill.z).sub(new T.Vector3(coach.translation().x,0,coach.translation().z));
   const trainAxis=new T.Vector3(...cars.passenger.point().tangent).setY(0).normalize();
   assert(Math.abs(alignment.dot(trainAxis))<.018);
   log("plate follows actual arrived coach doorway",{doorLongitudinalErrorM:Math.abs(alignment.dot(trainAxis)),visualShiftM:viewAfter.distanceTo(viewBefore)});
   const dirs=(p)=>p.sill.clone().sub(p.edge).setY(0).normalize(),axis=dirs(plate);
   const approach=plate.edge.clone().addScaledVector(axis,-.45);
   const inner=plate.sill.clone().addScaledVector(axis,.37);
   const stats={walkPlatformBefore:walkTo(approach,physicalFloor),walkIntoArrivedCoach:walkTo(inner,support(coach.handle))};
   assert(!rig.closeBoarding(new Set([actorId])));
   stats.walkOutFromArrivedCoach=walkTo(approach,physicalFloor);
   stats.walkToSafeWaiting=walkTo(anchor,physicalFloor);
   assert(rig.closeBoarding(new Set([actorId])));
   log("actual entry and exit of arrived original coach",stats);
   const dispatch=(role,from,to,throat,side,terminal)=>{
     const v=cars[role],id=dep.contract.vehicles[role],stone=actor.clone(),began=v.evidence.totalM;
     let grant=false,did=false;
     for(let i=0;i<2200;i++){
       rig.fixed(dt);
       const c=desk.step(rig.tick);
       assert(physicalFloor()&&actor.distanceTo(stone)<.00001&&rig.receiverBuffer?.isEnabled());
       if(i%120===0||c.kind===terminal)log("local dispatch",{role,from,to,i,kind:c.kind,s:v.cart.view().s,v:v.cart.view().v,proof:rig.feedback(throat)});
       if(c.kind==="brake-both")throw Error(JSON.stringify({c,p:desk.snapshot(rig.tick)}));
       if(c.kind==="request-point"){
         assert(c.throat===throat&&c.side===side&&!v.target());
         assert(rig.request(throat,side));
       }
       grant=c.kind==="run"&&c.vehicle===id&&c.expiresAtTick===rig.tick&&c.throat===throat&&c.side===side&&
           c.from.zone===from&&c.to.zone===to;
       if(grant&&!v.target()){
         assert(!did);did=true;v.begin(c.to,()=>grant);
       }
       if(v.target())v.step(dt);
       if(v.evidence.lastFault)throw Error("actual "+role+" motion held: "+v.evidence.lastFault);
       if(c.kind===terminal){
         assert(did&&v.cart.view().v===0&&v.current().zone===to&&desk.snapshot(rig.tick).vehicles[role].planted);
         assert(v.evidence.totalM-began>5);
         return {c,m:v.evidence.totalM-began};
       }
     }
     throw Error("native dispatch budget exhausted");
   };
   assert(desk.startEmptyPassengerArrival(true));
   stats.emptyCoachPark=dispatch("passenger","platform","passenger-store","west","store","yard-complete").m;
   assert(desk.startMineYard("mine-to-platform"));
   const mineArrived=dispatch("mine","mine-store","platform","east","store","rider-confirmation");
   stats.emptyMinerArrive=mineArrived.m;
   const theMine=cars.mine.current(),minePlate=rig.openBoarding("mine",cars.mine.point(),theMine.facing);
   assert(desk.confirm(mineArrived.c.token));
   rig.fixed(dt);
   const authorised=desk.step(rig.tick);
   assert(authorised.kind==="rider-action-authorised"&&authorised.action==="board"&&authorised.vehicle===dep.contract.vehicles.mine);
   const mineAxis=dirs(minePlate);
   stats.walkToMinePlate=walkTo(minePlate.edge.clone().addScaledVector(mineAxis,-.42),physicalFloor);
   stats.walkIntoMine=walkTo(minePlate.sill.clone().addScaledVector(mineAxis,.40),()=>rig.mineCabinFooting(actor,phys.capsule));
   const {dockedPassenger}=await mod("cartography/m02-docked-passenger.local");
   const game={p:actor,prev:actor.clone(),v:new T.Vector3(),time:0};
   const readBench=()=>rig.mineBenchReadback(phys.capsule);
   mineSeat=dockedPassenger({phys,game,hero:{},clearFootInput(){},save(){},toast(){},
     seatedPhysics:(p,t)=>phys.tickSeatedRail(p,t),releasePhysics:p=>phys.finishSeatedRail(p)},readBench,()=>0,
     ()=>rig.mineCabinFooting(actor,phys.capsule));
   stats.walkToMineSeat=walkTo(new T.Vector3(...readBench().stand),()=>rig.mineCabinFooting(actor,phys.capsule));
   assert(mineSeat.sit());
   for(let j=0;j<36;j++){game.time+=dt;mineSeat.tick(dt);}
   assert(witness().on===dep.contract.vehicles.mine&&phys.capsule.handle===actorId);
   rig.fixed(dt);const fin=desk.step(rig.tick);
   assert(fin.kind==="yard-complete"&&fin.direction==="mine-to-platform");
   assert(cars.passenger.current().zone==="passenger-store"&&cars.passenger.cart.view().v===0);
   assert(cars.mine.current().zone==="platform"&&cars.mine.cart.view().v===0&&rig.receiverBuffer?.isEnabled());
   assert.deepEqual(rig.travel.passenger.c.map(k=>k.handle),stock.passenger);
   assert.deepEqual(rig.travel.mine.c.map(k=>k.handle),stock.mine);
   assert.equal(canvas.dataset.m02Unified,beforeOwner);
   assert.deepEqual([...old.data].slice(0,saved.length),saved);
   assert.equal(desk.snapshot(rig.tick).shaft.authorisedVehicle,null);
   report.status="PASS_NATIVE_SAME_PLAYER_STATIONARY_COACH_EXIT_AND_MINE_SEAT";
   report.scope="One real native player entered and exited the same original coach once it parked, waited on the shared physical platform during empty return and miner arrival, boarded and sat in the original different minecart. No riding the coach or outbound mine service, Web or Android.";
   report.stats=stats;save();console.log(report.status,JSON.stringify(stats));
 }catch(e){report.error=String(e.stack??e);save();throw e;}
} finally {await v.close();}
