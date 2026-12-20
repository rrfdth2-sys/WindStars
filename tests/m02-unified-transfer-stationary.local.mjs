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
 const rail=stage.line.routes.main,distance=rail.lengthM,counts={profile:0,newCollider:0,oldCollider:0,rail:0,support:0,water:0};
 const faults=[],bad=(kind,m,p,extra=null)=>{if(faults.length<18)faults.push({kind,m,xyz:p.toArray(),extra});};
 const box=new R.Cuboid(1.70,(2.775-.352)/2,1.145);
 const V=T.Vector3,down=new V(0,-1,0);
 let worstOverburden=Infinity;
 const sample=Math.ceil((distance-12)/.09);
 for(let i=0;i<=sample;i++){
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
 const survey={status:faults.length?"HOLD":"PASS_SEALED_PHYSICAL_CO_INSTALLATION",scope:"The existing three-service physical host and sealed ten-region construction in one actual native world. No fourth enabled service, boarding, route transfer or Web admission.",registeredOwners:registry.owners,oldCollidersRetained:retained,newParts:stage.partCount,distance,regions:stage.regions.map(x=>x.id),endBuffers:stage.buffers.length,samples:{from:6,to:distance-6,count:sample+1},counts,faults,worstOverburden,routeGrants:0,android:"NOT RUN"};
 console.log(JSON.stringify(survey,null,2));
 const {mountIsolatedTransfer}=await mod("cartography/m02-transfer-native-fixture");
 phys.stream(new T.Vector3(...dep.deck.center));phys.world.updateSceneQueries();
 const rig=mountIsolatedTransfer(scene,phys.world,dep,recipe,transferWorks,undefined,true);
 assert.equal(rig.soil,null,"cannot duplicate world terrain");
 const parked=[];
 for(const role of ["passenger","mine"]){
   const park=dep.contract.berths[role][0],run=Object.values(dep.lanes).find(q=>q.run.id===park.runId);
   assert(run);
   rig.initial(role,run.lane.at(park.sM),park.facing);
   phys.world.updateSceneQueries();
   parked.push({role,id:dep.contract.vehicles[role],berth:park.id,position:run.lane.at(park.sM).position});
 }
 const footprint=new Set(parked.map(x=>x.id));assert.equal(footprint.size,2);
 const legacyVehicleMarkers=JSON.parse(canvas.dataset.m02Unified).owners;assert.deepEqual(legacyVehicleMarkers,registry.owners);
 const Rm=(await v.ssrLoadModule(es)).default;
 const parkObstructions=[];
 const crossObstructions=[];
 const mineBodies=new Set(rig.travel.mine.c.map(c=>c.handle));
 for(const c of rig.travel.passenger.c){
   const q=phys.world.intersectionWithShape(c.translation(),c.rotation(),c.shape,undefined,undefined,undefined,undefined,k=>mineBodies.has(k.handle)&&k.isEnabled());
   if(q)crossObstructions.push({passengerPart:c.translation(),minePart:q.translation()});
 }
 for(const role of ["passenger","mine"]){
   for(const c of rig.travel[role].c){
    assert(c.isEnabled()&&!c.isSensor());
    const p=c.translation(),q=c.rotation();
    const intersections=[];
    phys.world.intersectionsWithShape(p,q,c.shape,hit=>{intersections.push({pos:hit.translation(),shape:hit.shapeType()});return intersections.length<8;},
      undefined,undefined,undefined,undefined,hit=>hit.handle!==phys.capsule.handle&&!rig.physical.has(hit.handle)&&hit.isEnabled()&&!hit.isSensor());
    if(intersections.length)parkObstructions.push({role,origin:p,intersections});
   }
 }
 const transferMount={status:(parkObstructions.length||crossObstructions.length)?"HOLD_PARKED_ENVELOPE":"PASS_STATIONARY_NATIVE_ONLY",parked,railAndStructureFixtures:rig.physical.size,parkObstructions,crossObstructions,registeredLegacyOwners:legacyVehicleMarkers,routeGrant:false,operatorInput:false,boarding:false};
 console.log(JSON.stringify(transferMount));
 const result={status:transferMount.status,survey,transferGround,transferMount,scope:"Native stationary depot and two distinct parked vehicle bodies; no player attachment, drive, route grant, Web or Android.",lighting:{lensCount,groups:lanterns.length,colliders:lampCounts.baseColliders,pointLightsAdded:0,mounts},webTouch:"NOT RUN",physicalDriving:"NOT RUN",android:"NOT RUN",signed:false,
   inputReceipts:["be1758ab7102304c3a725c6452e71f636909b152","ac4b4bb655cf1cf0220b2ca083ca0ad6f2e52e78","1fec7c7b8c4a4c49906371c5093607dc7727dcfa"],
   substrate:hash(read(disk)),returnSHA,shaftSHA,sharedCutHalves:0,totalCuts:529,closestReliefToReturnM:minGap(cuts,site.ground),
   registry,shaftStart:mine,jadeStart:jade,shared:shared.berths,originalAndCandidateSaveKeysUnchanged:saved.length,
   newSaveNamespace:scope.copyPrefix,baseInputWebBuild:JSON.parse(read(web+".receipt.json")).result};
 write(out,JSON.stringify(result,null,2)+"\n",{flag:"wx"});if(faults.length)process.exitCode=1;
}finally{await v.close();}
