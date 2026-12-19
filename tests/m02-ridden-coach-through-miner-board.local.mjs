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
const coachTrial=true,seatTrial=true,rollTrial=true;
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
 const rig=mountIsolatedTransfer(scene,phys.world,dep,recipe,transferWorks,undefined,true,true,true,false,true,coachTrial,seatTrial,rollTrial,true);
 assert.equal(rig.soil,null,"cannot duplicate world terrain");

 // Survey the real coach using its named, surveyed platform berth. This is an
 // unoccupied geometry fixture, not an arrived vehicle or a rider transfer.
 const {makeNativeTransferTravel}=await mod("cartography/m02-transfer-travel");
 const {bindNativeTransferDesk}=await mod("cartography/m02-transfer-desk");
 const cars={};
 for(const role of ["passenger","mine"]){
   const berth=dep.contract.berths[role].find(b=>b.zone===(role==="passenger"?"platform":"mine-store"));
   assert(berth);
   const run=Object.values(dep.lanes).find(q=>q.run.id===berth.runId);assert(run);
   rig.initial(role,run.lane.at(berth.sM),berth.facing);
   cars[role]=makeNativeTransferTravel(dep,phys.world,rig,role,berth);
 }
 phys.world.updateSceneQueries();
 const coach=rig.travel.passenger.c[1], model=rig.passengerVisual.root.getObjectByName("coach");
 assert(coach.isEnabled()&&!coach.isSensor()&&model);
 const coachShape=coach.shapeType(),coachId=coach.handle,body=rig.travel.passenger.group[1], originalPos=body.translation();
 const berth=cars.passenger.current(), plate=rig.openBoarding("passenger",cars.passenger.point(),berth.facing);
 const deck=dep.deck, origin=plate.edge.clone().add(new T.Vector3(0,.86,0)), delta=plate.sill.clone().sub(plate.edge);
 const outward=delta.clone().setY(0).normalize();
 const sole=plate.sill.clone().addScaledVector(outward,.38);
 const dest=sole.clone().add(new T.Vector3(0,.86,0));
 const direction=dest.clone().sub(origin), length=direction.length();
 const actorShape=new R.Capsule(.56,.30);
 const obstruction=phys.world.castShape(origin,{x:0,y:0,z:0,w:1},direction.normalize(),actorShape,0,length,true,
   undefined,undefined,undefined,undefined,c=>c.handle===coach.handle&&c.isEnabled()&&!c.isSensor());
 const render=["coach.floor","coach.roof","coach.door-head"].map(name=>{
    const mesh=model.getObjectByName(name);assert(mesh&&mesh.isMesh);
    const b=new T.Box3().setFromObject(mesh);
    return {name,lo:b.min.y,hi:b.max.y};
 });
 const apert=render.find(a=>a.name==="coach.door-head").lo-plate.sill.y;
 const cabin=render.find(a=>a.name==="coach.roof").lo-render.find(a=>a.name==="coach.floor").hi;
 const absence={valid:false,landedUpper:false,aligned:false,pin:false,deckFree:false,authorisedVehicle:null};
 const desk=bindNativeTransferDesk(dep,rig,phys.world,cars,{observeShaft:()=>absence,observePlayer:()=>({on:null,safePlatform:false})});
 assert.equal(desk.snapshot(rig.tick).vehicles.passenger.id,dep.contract.vehicles.passenger);
 assert.notEqual(dep.contract.vehicles.passenger,dep.contract.vehicles.mine);
 let walking=null,seatProof=null,platformTransfer=null;
 if(coachTrial){
   assert.notEqual(coach.shapeType(),coachShape);
   assert.equal(body.bodyType(),R.RigidBodyType.Fixed);
   assert(apert>=1.75&&cabin>=1.75);
   const interior=phys.world.intersectionWithShape(dest.clone().add(new T.Vector3(0,.025,0)),{x:0,y:0,z:0,w:1},actorShape,undefined,undefined,undefined,undefined,c=>c.handle===coach.handle&&c.isEnabled()&&!c.isSensor());
   assert(!interior,"expected real standing room above the new convex floor");
   assert.equal(rig.request("west","store"),false);
   assert.throws(()=>cars.passenger.begin(dep.contract.berths.passenger[0],()=>true),/dispatch tried/);
   const actor=plate.edge.clone().addScaledVector(outward,-.42), velocity=new T.Vector3(),origin=actor.clone();
   assert(phys.canStand(actor));phys.warp(actor); // sole initial test spawn; never warp mid-walk
   const id=phys.capsule.handle,dt=1/60;
   let tick=0; const tape=[];
   const walk=(sign,M)=>{
     const from=actor.clone();
     for(let k=0;k<185;k++){
       velocity.set(outward.x*sign*.75,Math.max(-4,velocity.y-9.81*dt),outward.z*sign*.75);
       const prior=actor.clone();
       const delta=phys.move(actor,velocity,++tick*dt);
       assert(phys.capsule.handle===id&&delta.length()<.085);
       const m=actor.clone().sub(from).dot(outward)*sign;
       if(k%15===0||m>=M)tape.push({sign,m,xyz:actor.toArray(),grounded:phys.grounded,step:actor.distanceTo(prior)});
       if(m>=M)return m;
     }
     throw Error("native walk did not reach target: "+JSON.stringify({tape,axis:outward.toArray(),plate:plate.sill.toArray()}));
   };
   const inbound=walk(1,.42+Math.hypot(delta.x,delta.z)+.40);
   const support=phys.world.castRayAndGetNormal(new R.Ray(actor.clone().add(new T.Vector3(0,.10,0)),{x:0,y:-1,z:0}),.16,true,
         undefined,undefined,undefined,undefined,c=>c.handle===coachId&&c.isEnabled()&&!c.isSensor());
   assert(phys.grounded&&support&&support.normal.y>.97);
   assert.equal(rig.closeBoarding(new Set([id])),false);

   if(seatTrial){
     const {dockedPassenger}=await mod("cartography/m02-docked-passenger.local");
     const read=()=>rig.coachBenchReadback(phys.capsule),wrap=()=>new T.Vector3(...read().stand);
     assert(read()?.benchSupported&&read().standSupported&&read().standingClear&&read().torsoClear,
       JSON.stringify({bench:read(),actor:actor.toArray()}));
     const approach=actor.clone();
     const follow=(target)=>
       {
         let metres=0;
         for(let i=0;i<120;i++){
           const d=target.clone().sub(actor);d.y=0;
           if(d.length()<.022&&phys.grounded&&rig.coachCabinFooting(actor,phys.capsule))return metres;
           const old=actor.clone();
           d.normalize().multiplyScalar(.66);d.y=Math.max(-4,velocity.y-9.81*dt);velocity.copy(d);
           phys.move(actor,velocity,++tick*dt);
           const m=old.distanceTo(actor);assert(m<.085&&phys.capsule.handle===id);metres+=m;
         }
         throw Error("actual coach bench approach/return held: "+JSON.stringify({target:target.toArray(),xyz:actor.toArray(),read:read()}));
       };
     const moved=follow(wrap());
     const game={p:actor,prev:actor.clone(),v:velocity,time:0};
     const occupant=dockedPassenger({phys,game,hero:{},clearFootInput(){},save(){},toast(){},
       seatedPhysics:(p,t)=>phys.tickSeatedRail(p,t),releasePhysics:p=>phys.finishSeatedRail(p)},read,()=>0,
       ()=>rig.coachCabinFooting(actor,phys.capsule));
     const probe=()=>({...occupant.view(),actor:phys.capsule,feet:actor});
     assert.equal(rig.setCoachDockSeal(probe(),true),false,"standing cabin user cannot seal");
     assert(occupant.sit(),JSON.stringify({failure:"actor seat",bench:read(),pos:actor.toArray()}));
     assert.equal(rig.setCoachDockSeal(probe(),true),false,"transition has no seated witness");
     for(let i=0;i<36;i++){game.time+=dt;occupant.tick(dt);}
     assert(occupant.view().phase==="seated"&&phys.capsule.handle===id&&!phys.capsule.isEnabled());
     const seated=actor.clone(),rev=occupant.view().revision;
     const p=plate.at.clone().add(new T.Vector3(0,.65,0));
     const blocked=phys.world.createCollider(R.ColliderDesc.ball(.18).setTranslation(p.x,p.y,p.z));
     phys.world.updateSceneQueries();
     assert.equal(rig.setCoachDockSeal(probe(),true),false,"foreign solid blocks plate sweep");
     phys.world.removeCollider(blocked,true);phys.world.updateSceneQueries();
     assert.equal(rig.setCoachDockSeal({...probe(),feet:actor.clone().add(new T.Vector3(0,.08,0))},true),false);
     assert(rig.setCoachDockSeal(probe(),true),JSON.stringify({failure:"seal clear",bench:read(),pos:actor.toArray()}));
     const doorHandle=[...rig.physical.entries()].find(([_,o])=>o.group==="passenger-cabin-threshold")?.[0];
     assert.notEqual(doorHandle,undefined);
     const door=phys.world.getCollider(doorHandle);
     assert(door?.isEnabled()&&door.parent()?.handle===body.handle&&!door.isSensor()&&!plate.c.isEnabled());
     assert.equal(rig.closeBoarding(new Set([id])),false);
     assert.equal(rig.request("west","store"),false);
     assert.throws(()=>cars.passenger.begin(dep.contract.berths.passenger[0],()=>true),/dispatch tried/);
     assert.equal(rig.setCoachDockSeal({...probe(),revision:rev+1},false),false);
     for(let i=0;i<36;i++){
       game.time+=dt;occupant.tick(dt);rig.fixed(dt);
       assert(actor.distanceTo(seated)<.00002&&!phys.capsule.isEnabled());
       assert(door.isEnabled()&&!plate.c.isEnabled()&&read().torsoClear&&body.bodyType()===R.RigidBodyType.Fixed);
       assert.deepEqual(body.translation(),originalPos);
     }
     let movement=null;

     {
       const minePosition=rig.travel.mine.c[0].translation(), stock=rig.travel.passenger.c.map(c=>c.handle),
           trackZones=new Set(["platform","east","surface"]), pID=dep.contract.vehicles.passenger, mID=dep.contract.vehicles.mine;
       const desk=bindNativeTransferDesk(dep,rig,phys.world,cars,{observeShaft:()=>absence,
         observePlayer:()=>({on:occupant.view().phase==="seated"&&occupant.view().revision===rev&&!phys.capsule.isEnabled()&&
            !!rig.sealedCoachRider(phys.capsule,rev)?pID:null,safePlatform:false})});
       assert.equal(desk.startEmptyPassengerArrival(),false,"seat-bound approach must not be allowed to borrow the empty route");
       const readLocked=(r)=>rig.sealedCoachRider(phys.capsule,r), v=()=>cars.passenger.cart.view();
       let grantTick=-1,heldEvidence=null;
       function refresh(){
         const st=desk.snapshot(rig.tick),p=st.vehicles.passenger,m=st.vehicles.mine,e=st.points.east;
         if(st.topology!==dep.contract.topology||st.player.on!==pID||st.shaft.authorisedVehicle!==null||m.id!==mID||
           m.berth!=="mine-store"||!m.planted||!m.stopped||!m.brake||p.id!==pID||!p.body.length||
           p.body.some(x=>!trackZones.has(x))||[...trackZones].some(x=>st.obstacle[x]||st.occupied[x].some(k=>k!==pID))||
           !e.valid||e.moving||e.pin!=="through"||e.blade!=="through"||e.set!=="through"||!e.runningHeadProved||
           !rig.receiverBuffer?.isEnabled()||!rig.points.east.pin.isEnabled()){
           grantTick=-1;return false;
         }
         grantTick=rig.tick;heldEvidence=st;return true;
       }
       const permission=()=>grantTick===rig.tick&&heldEvidence?.player.on===pID&&heldEvidence?.shaft.authorisedVehicle===null;
       const keep={status:"HOLD",scope:"actual seated coach east route round trip",legs:[],events:[]};
       const save=()=>write(out,JSON.stringify(keep,null,2)+"\n",{mode:0o600});
       const mark=(kind,x)=>{keep.events.push({kind,...x});save();console.log(kind,JSON.stringify(x));};
       save();
       try{
         assert(refresh());
         assert(!cars.passenger.beginSeatedCoachEastTrip(phys.capsule,rev+1,permission));
         assert(!cars.passenger.beginSeatedCoachEastTrip(phys.capsule,rev,()=>false));
         let maxGap=0,dwell=0;
         const oldTravel={...cars.passenger.evidence};
         for(const returning of [false,true]){
           const from=v().s,stamp=cars.passenger.point().position;
           assert(refresh());
           assert(cars.passenger.beginSeatedCoachEastTrip(phys.capsule,rev,permission,returning),JSON.stringify({
             dev:"start occupied east route",returning,seat:readLocked(rev),pose:cars.passenger.point(),v:v(),state:heldEvidence,ev:cars.passenger.evidence}));
           let frames=0;
           while(cars.passenger.target()&&frames++<2300){
             assert(refresh(),JSON.stringify({stage:"lost actual route witness before tick",frame:frames,location:cars.passenger.point(),car:v(),state:heldEvidence}));
             cars.passenger.step(dt);rig.fixed(dt);
             const now=v(),trip=cars.passenger.coachEastState();
             assert(trip&&!trip.tripped&&!now.blockedBy&&now.v<1.32,JSON.stringify({stage:"actual route motion hold",returning,frames,now,trip}));
             assert(occupant.followLockedBench(rev,readLocked), JSON.stringify({stage:"seat follow",frames,seat:readLocked(rev),motion:now}));
             game.time+=dt;occupant.tick(dt);
             const snap=actor.distanceTo(new T.Vector3(...readLocked(rev).surface).add(new T.Vector3(0,-.448,0)));
             maxGap=Math.max(maxGap,snap);
             assert(door.isEnabled()&&door.parent()?.handle===body.handle&&!plate.c.isEnabled()&&!phys.capsule.isEnabled()&&phys.capsule.handle===id);
             assert.deepEqual(rig.travel.passenger.c.map(c=>c.handle),stock);
             assert.deepEqual(rig.travel.mine.c[0].translation(),minePosition);
             if(frames%120===0||!cars.passenger.target())mark("occupied coach actual rail",{returning,frames,s:now.s,v:now.v,foot:actor.toArray(),point:cars.passenger.point().position,
               pin:rig.feedback("east"),gap:snap,currentScope:cars.passenger.coachEastState()});
           }
           const now=v(),endpoint=cars.passenger.current().zone;
           assert(frames<2300&&now.v===0&&now.arm==="brake"&&!now.blockedBy&&endpoint===(returning?"platform":"surface"));
           assert(now.s-from>18&&now.s-from<19.3&&refresh());
           keep.legs.push({returning,from,worldStart:stamp,worldEnd:cars.passenger.point().position,ticks:frames,metres:now.s-from,terminalSpeedMps:now.v,endpoint});
           save();
           if(!returning){
             assert(!cars.passenger.finishSeatedCoachEastTrip(phys.capsule,rev)&&!occupant.stand()&&!rig.closeBoarding(new Set([id])));
             for(let i=0;i<18;i++){
               const p=actor.clone();
               rig.fixed(dt);assert(refresh()&&phys.capsule.handle===id&&!phys.capsule.isEnabled()&&door.isEnabled()&&!plate.c.isEnabled());
               assert(occupant.followLockedBench(rev,readLocked));game.time+=dt;occupant.tick(dt);
               assert(actor.distanceTo(p)<.00002&&v().v===0);dwell++;
             }
           }
         }
         assert(cars.passenger.finishSeatedCoachEastTrip(phys.capsule,rev));
         assert(occupant.releaseBenchFollower(rev,r=>rig.sealedCoachRider(phys.capsule,r,true)));
         assert(maxGap<.00002&&actor.distanceTo(seated)<.00003&&body.bodyType()===R.RigidBodyType.Fixed);
         movement={legs:keep.legs,maxSeatGap:maxGap,surfaceDwellTicks:dwell,sameCoachAndActor:true,emptyRouteRefused:true,
           railChecks:cars.passenger.evidence.headChecks-oldTravel.headChecks,vehicleChecks:cars.passenger.evidence.shapeChecks-oldTravel.shapeChecks};
       } catch(e){keep.error=String(e.stack??e);save();throw e;}
     }
     assert(rig.setCoachDockSeal(probe(),false));
     assert(plate.c.isEnabled()&&!phys.world.getCollider(doorHandle));
     assert(occupant.stand());
     for(let i=0;i<36;i++){game.time+=dt;occupant.tick(dt);}
     assert(occupant.view().phase==="walk"&&phys.capsule.handle===id&&phys.capsule.isEnabled());
     const back=follow(approach);
     seatProof={walkInsideToSeatM:moved,walkBackToDoorLineM:back,holdTicks:36,movement,sameCapsuleAndCar:true,
       physicallyClosedDoor:true,separatePlateRetracted:true,sameRevisionReopen:true,
       deniedStanding:true,deniedTransition:true,deniedBlocker:true,deniedWrongAnchor:true,
       deniedStaleRevision:true,deniedAllRoutingAndRetraction:true,heldActualCarrierFixed:true,movedCoachM:movement?movement.legs.reduce((n,x)=>n+x.metres,0):0};
   }else{
     assert.equal(rig.coachBenchReadback(phys.capsule),null);
     assert.equal(rig.setCoachDockSeal({actor:phys.capsule,phase:"seated",revision:1,feet:actor},true),false);
   }
   const outbound=walk(-1,inbound+.13);
   const deckUnderfoot=phys.world.castRayAndGetNormal(new R.Ray(actor.clone().add(new T.Vector3(0,.12,0)),{x:0,y:-1,z:0}),.19,true,
        undefined,undefined,undefined,undefined,c=>rig.physical.get(c.handle)?.group==="deck"&&c.isEnabled()&&!c.isSensor());
   assert(phys.grounded&&deckUnderfoot&&actor.distanceTo(origin)<.25);
   assert(rig.closeBoarding(new Set([id])));
   assert.equal(coach.handle,coachId);assert.equal(coach.shapeType(),coachShape);
   assert.equal(body.bodyType(),R.RigidBodyType.KinematicPositionBased);
   assert.deepEqual(body.translation(),originalPos);
   assert.equal(cars.passenger.cart.view().v,0);
   assert.equal(cars.mine.cart.view().v,0);
   walking={inbound,outbound,tape,cabinSupported:true,deckSupported:true,closureDeniedInside:true,sameOriginalCoachActorAndHull:true};
   // Continue in precisely the same native world, after actually riding back.
   // No new spawn, no second coach, and no substitute Tide shaft cart.
   const transfer={status:"HOLD_JOINED_TRANSFER",events:[],riderRoundtrip:seatProof.movement.legs};
   const saveTransfer=()=>write(out,JSON.stringify(transfer,null,2)+"\n",{mode:0o600});
   const mark=(name,x)=>{transfer.events.push({name,...x});saveTransfer();console.log(name,JSON.stringify(x));};
   saveTransfer();
   try {
     const floor=()=>phys.capsule.handle===id&&phys.capsule.isEnabled()&&phys.grounded&&
       !!phys.world.castRayAndGetNormal(new R.Ray(actor.clone().add(new T.Vector3(0,.12,0)),{x:0,y:-1,z:0}),.19,true,
        undefined,undefined,undefined,undefined,c=>rig.physical.get(c.handle)?.group==="deck"&&c.isEnabled()&&!c.isSensor());
     const waiting=new T.Vector3(dep.deck.center[0],dep.deck.deckY,dep.deck.center[2]);
     const track=(goal,prove,phase,max=360)=>{
       let sum=0;
       for(let i=0;i<max;i++){
         const d=goal.clone().sub(actor);d.y=0;
         if(d.length()<.022&&phys.grounded&&prove())return sum;
         d.normalize().multiplyScalar(.72);d.y=Math.max(-4,velocity.y-9.81*dt);velocity.copy(d);
         const p=actor.clone();phys.move(actor,velocity,++tick*dt);const moved=p.distanceTo(actor);
         sum+=moved;
         assert(phys.capsule.handle===id&&phys.capsule.isEnabled()&&moved<.085);
         if(i%45===0)mark("joined player actual step",{phase,i,sum,xyz:actor.toArray(),grounded:phys.grounded});
       }
       throw Error("actual actor standing/walk did not converge: "+JSON.stringify({phase,goal:goal.toArray(),xyz:actor.toArray(),metres:sum}));
     };
     const waitWalk=track(waiting,floor,"platform after actual ridden coach exit");
     const still=actor.clone(), mID=dep.contract.vehicles.mine, pID=dep.contract.vehicles.passenger;
     const stock={passenger:rig.travel.passenger.c.map(c=>c.handle),mine:rig.travel.mine.c.map(c=>c.handle)};
     let minerRider=null;
     const realPlayer=()=>({on:minerRider?.view().phase==="seated"&&!phys.capsule.isEnabled()&&phys.capsule.handle===id?mID:null,safePlatform:floor()});
     const transferDesk=bindNativeTransferDesk(dep,rig,phys.world,cars,{observePlayer:realPlayer,observeShaft:()=>absence,emptyPassengerCommissioning:true});
     function emptyRail(role,from,to,point,side,end){
       const v=cars[role],vehicle=role==="mine"?mID:pID,start=v.evidence.totalM;
       let permission=false,started=false;
       for(let i=0;i<2100;i++){
         rig.fixed(dt);const c=transferDesk.step(rig.tick);
         if(i%120===0||c.kind===end||c.kind==="brake-both")
           mark("joined empty original vehicle",{role,from,to,i,action:c.kind,s:v.cart.view().s,v:v.cart.view().v,
             xyz:v.point().position,bolt:rig.feedback(point)});
         assert(floor()&&actor.distanceTo(still)<.00001&&rig.receiverBuffer?.isEnabled()&&!rig.openBoardingRole);
         assert.deepEqual(rig.travel.passenger.c.map(x=>x.handle),stock.passenger);
         assert.deepEqual(rig.travel.mine.c.map(x=>x.handle),stock.mine);
         if(c.kind==="brake-both")throw Error(JSON.stringify({c,read:transferDesk.snapshot(rig.tick)}));
         if(c.kind==="request-point"){
           assert(c.throat===point&&c.side===side&&!v.target()&&rig.request(point,side));
         }
         permission=c.kind==="run"&&c.vehicle===vehicle&&c.expiresAtTick===rig.tick&&c.throat===point&&c.side===side&&
             c.from.zone===from&&c.to.zone===to;
         if(permission&&!v.target()){
           assert(!started);started=true;v.begin(c.to,()=>permission);
         }
         if(v.target())v.step(dt);
         if(v.evidence.lastFault)throw Error("real movement physically held: "+v.evidence.lastFault);
         if(c.kind===end){
           assert(started&&v.cart.view().v===0&&v.current().zone===to&&transferDesk.snapshot(rig.tick).vehicles[role].planted);
           return {command:c,metres:v.evidence.totalM-start};
         }
       }
       throw Error("joined movement exhausted bounded physical ticks");
     }
     assert(transferDesk.startEmptyPassengerArrival(true));
     const coachPark=emptyRail("passenger","platform","passenger-store","west","store","yard-complete");
     assert(coachPark.metres>21&&coachPark.metres<23);
     assert(transferDesk.startMineYard("mine-to-platform"));
     const minerArrival=emptyRail("mine","mine-store","platform","east","store","rider-confirmation");
     assert(minerArrival.metres>16&&minerArrival.metres<17.5);
     const mineBerth=cars.mine.current(), minePlate=rig.openBoarding("mine",cars.mine.point(),mineBerth.facing);
     assert(transferDesk.confirm(minerArrival.command.token));
     rig.fixed(dt);const approval=transferDesk.step(rig.tick);
     assert(approval.kind==="rider-action-authorised"&&approval.action==="board"&&approval.vehicle===mID);
     const axis=minePlate.sill.clone().sub(minePlate.edge).setY(0).normalize();
     const plateWalk=track(minePlate.edge.clone().addScaledVector(axis,-.42),floor,"platform to original minecar plate");
     const mineWalk=track(minePlate.sill.clone().addScaledVector(axis,.40),()=>rig.mineCabinFooting(actor,phys.capsule),"actual minecar floor");
     const {dockedPassenger}=await mod("cartography/m02-docked-passenger.local");
     const avatar={p:actor,prev:actor.clone(),v:new T.Vector3(),time:0};
     const realBench=()=>rig.mineBenchReadback(phys.capsule);
     minerRider=dockedPassenger({phys,game:avatar,hero:{},clearFootInput(){},save(){},toast(){},
       seatedPhysics:(p,t)=>phys.tickSeatedRail(p,t),releasePhysics:p=>phys.finishSeatedRail(p)},realBench,()=>0,
       ()=>rig.mineCabinFooting(actor,phys.capsule));
     const seatWalk=track(new T.Vector3(...realBench().stand),()=>rig.mineCabinFooting(actor,phys.capsule),"original mine seat approach");
     assert(minerRider.sit()); for(let i=0;i<36;i++){avatar.time+=dt;minerRider.tick(dt);}
     assert(realPlayer().on===mID&&phys.capsule.handle===id&&!phys.capsule.isEnabled());
     rig.fixed(dt);const end=transferDesk.step(rig.tick);
     assert(end.kind==="yard-complete"&&end.direction==="mine-to-platform");
     const witness=transferDesk.snapshot(rig.tick);
     assert(witness.player.on===mID&&witness.vehicles.passenger.berth==="passenger-store"&&witness.vehicles.mine.berth==="platform");
     assert(witness.shaft.authorisedVehicle===null&&rig.receiverBuffer?.isEnabled());
     assert.deepEqual(rig.travel.passenger.c.map(x=>x.handle),stock.passenger);
     assert.deepEqual(rig.travel.mine.c.map(x=>x.handle),stock.mine);
     assert.deepEqual([...old.data].slice(0,saved.length),saved);
     assert.equal(canvas.dataset.m02Unified,beforeOwner);
     platformTransfer={sameRealActor:true,actualRiddenCoach:pID,distinctRealMiner:mID,waitWalk,emptyCoachParkM:coachPark.metres,
       emptyMineArrivalM:minerArrival.metres,plateWalk,mineWalk,seatWalk,seatedNativeMiner:true,noNewSpawnAfterStart:true,
       noRailShaftAuthority:true,atEnd:{coach:witness.vehicles.passenger,mine:witness.vehicles.mine},
       observedTrace:transfer.events.filter(e=>e.name==="joined player actual step")};
     mark("joined same actor seated in actual minecar",{coach:pID,miner:mID,waitWalk,emptyCoachParkM:coachPark.metres,
       emptyMineArrivalM:minerArrival.metres,plateWalk,mineWalk,seatWalk});
   }catch(e){transfer.error=String(e.stack??e);saveTransfer();throw e;}

 }else{
   assert(obstruction&&obstruction.collider.handle===coach.handle&&obstruction.time_of_impact<length);
   assert(apert<1.72&&cabin<1.80);
   assert(rig.closeBoarding(new Set([phys.capsule.handle])));
 }
 assert(phys.world.getCollider(rig.receiverBuffer.handle).isEnabled());
 assert.equal(canvas.dataset.m02Unified,beforeOwner);
 assert.deepEqual([...old.data].slice(0,saved.length),saved);
 const result={status:rollTrial?"PASS_NATIVE_RIDDEN_COACH_RETURN_AND_ACTUAL_SAME_PLAYER_MINE_SEAT":seatTrial?"PASS_NATIVE_SEATED_COACH_PHYSICAL_SEAL_AND_REOPEN":"PASS_NATIVE_STATIONARY_COACH_IN_AND_OUT",scope:rollTrial?"One genuine native rider travels seated to the original surface berth and returns to shared platform through locked east point, walks out, then boards and sits in the separate original minecart after each empty dispatch. No movement with rider in miner or actual shaft authority, no operational route opening, Web or Android.":seatTrial?"Physical seat and sealed door on the original stationary coach. No body travel, taken route, train-to-minecart transfer, Web or Android.":"Seat trial default OFF; the previously admitted stationary coach cabin still allows ordinary walking but cannot assign or seal a seat.",
   passenger:dep.contract.vehicles.passenger,mine:dep.contract.vehicles.mine,
   capsuleHeightM:1.72,openingHeightM:apert,renderCabinHeightM:cabin,
   plateLengthM:plate.length,approachLengthM:length,coachSolidHitM:coachTrial?null:obstruction?.time_of_impact??null,walking,seatProof,platformTransfer,
   sameSeparateStock:true,shaftBufferIntact:true,legacyOwnersIntact:true,legacySyntheticKeysIntact:true,
   assetBase:JSON.parse(read(web+".receipt.json")).result};
 write(out,JSON.stringify(result,null,2)+"\n",{mode:0o600});
 console.log(JSON.stringify(result));
} finally {await v.close();}
