import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync as bytes} from "node:fs";
import {createServer} from "vite";
import {createRequire} from "node:module";
import {dirname,join} from "node:path";
import * as T from "three";
const [field]=process.argv.slice(2);
const files={recipe:"studio/examples/m02/ridge-transfer.candidate.json", donor:"studio/examples/m02/ridge-tide-link.candidate.json",
 stock:"studio/examples/m02/silver-ridge.route.json", proof:"checks/m02/ridge-tide-link.connected.json",
 source:"studio/forge/m02-transfer-site.ts", verifier:"tests/m02-transfer-mine-yard.mjs",desk:"src/cartography/m02-transfer-desk.ts",travel:"src/cartography/m02-transfer-travel.ts",profile:"src/cartography/m02-vehicle-profile.ts",civils:"studio/forge/m02-transfer-civils.ts",mount:"src/cartography/m02-transfer-native-fixture.ts"};
const json=p=>JSON.parse(bytes(p)),sha=p=>createHash("sha256").update(bytes(p)).digest("hex"),h=value=>createHash("sha256").update(JSON.stringify(value)).digest("hex");
const r=json(files.recipe),pair=json(files.donor),stock=json(files.stock),proof=json(files.proof);
assert.equal(sha(field),r.source.terrain,"unrecognised field bytes");
assert.equal(proof.src.terrain,r.source.terrain);
assert.deepEqual(pair.contacts,proof.contacts);
assert.equal(pair.contacts.upperPort.portId,stock.map.ports[0].id);
const topology=h({site:sha(files.recipe),donor:sha(files.donor),field:sha(field)});
const districts=json(field),creek=districts.find(d=>d.id==="creekwind");
globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts,id:creek.id,start:creek.start})};
const es=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const vite=await createServer({configFile:false,mode:"development",logLevel:"error",resolve:{alias:{"@dimforge/rapier3d-compat":es}},
 server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},
 define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"}});
const V=a=>new T.Vector3(...a), A=v=>[v.x,v.y,v.z];
const q=v=>+v.toFixed(6),N=p=>p.map(q);
try{
 const mod=p=>vite.ssrLoadModule(p);
 const {buildTransferSite}=await mod("/studio/forge/m02-transfer-site.ts");
 const {compileFixedRailLane}=await mod("/src/cartography/rail-line.ts");
 const {offset}=await mod("/studio/forge/m02-earthwork.ts");
 const {height,path,reserved}=await mod("/src/land.ts");
 const {cellAt,cablePlaza}=await mod("/src/cartography/cells.ts");
 const {withinWorld}=await mod("/src/cartography/active.ts");
 const {waters}=await mod("/src/cartography/water/map.ts");
 const {forgeTransferCivils}=await mod("/studio/forge/m02-transfer-civils.ts");
 const {mountIsolatedTransfer}=await mod("/src/cartography/m02-transfer-native-fixture.ts");
 const {default:R}=await mod("/node_modules/@dimforge/rapier3d-compat/rapier.es.js");
 await R.init();
 const donor=pair.map.runs.find(d=>d.id===r.source.mineLead),plan=buildTransferSite(r,donor,topology);
 const guarded=(x,z)=>!withinWorld(x,z)||!!waters.surface(x,z,10.35)||reserved(x,z,.15)||cablePlaza(x,z,.25)||path(x,z)<3.2;
 const works=forgeTransferCivils(plan,r,height,guarded);
 const world=new R.World({x:0,y:-9.81,z:0}),scene=new T.Scene();
 const site=mountIsolatedTransfer(scene,world,plan,r,works);
 try{
 const {makeNativeTransferTravel}=await mod("/src/cartography/m02-transfer-travel.ts");
 const {bindNativeTransferDesk}=await mod("/src/cartography/m02-transfer-desk.ts");
 const roster=plan.contract.vehicles,park=role=>plan.contract.berths[role].find(b=>b.zone===(role==="passenger"?"surface":"mine-store"));
 const at=b=>Object.values(plan.lanes).find(a=>a.run.id===b.runId).lane.at(b.sM);
 const car={};
 for(const role of ["passenger","mine"]){
   const berth=park(role);
   site.initial(role,at(berth),berth.facing);car[role]=makeNativeTransferTravel(plan,world,site,role,berth);
 }
 const dt=1/60,fix=()=>site.fixed(dt),result=[],latch=[];
 let player={on:null,safePlatform:true};
 const absent={valid:false,landedUpper:false,aligned:false,pin:false,deckFree:false,authorisedVehicle:null};
 const desk=bindNativeTransferDesk(plan,site,world,car,{observePlayer:()=>({...player}),observeShaft:()=>absent});
 const rig=site.travel.mine.c.map(c=>c.handle),pass=car.passenger.point().position,legs=[],actions=[];
 const step=()=>{fix();return desk.step(site.tick)};
 const berth=zone=>plan.contract.berths.mine.find(x=>x.zone===zone);
 world.updateSceneQueries();fix();
 function human(h,action){
   assert.equal(h.kind,"rider-confirmation");assert.equal(h.action,action);
   assert.equal(desk.confirm(h.token),false);
   site.openBoarding("mine",car.mine.point(),car.mine.poseOrientation());
   const wait=step();assert.equal(wait.kind,"rider-confirmation");assert.equal(wait.token,h.token);
   assert.equal(desk.confirm(h.token+1),false);
   assert(desk.confirm(h.token));
   const ok=step();assert.equal(ok.kind,"rider-action-authorised");
   assert.equal(step().reason,"awaiting-actual-seat-feedback");
   assert(site.closeBoarding(new Set()));
   player=action==="board"?{on:roster.mine,safePlatform:false}:{on:null,safePlatform:true};
   actions.push({action,token:h.token,manualTestInput:true});
 }
 function drive(zone,q){
   let live=true;
   assert.equal(q.kind,"run");assert.equal(q.vehicle,roster.mine);
   const start=car.mine.cart.view().s,to=berth(zone);
   car.mine.begin(to,()=>live);
   for(let n=0;n<1800;n++){
     const done=car.mine.step(dt);q=step();live=q.kind==="run"&&q.expiresAtTick===site.tick;
     if(done){
       assert.equal(car.mine.current().id,to.id);assert.equal(car.mine.cart.view().v,0);
       assert.deepEqual(site.travel.mine.c.map(c=>c.handle),rig);assert.deepEqual(car.passenger.point().position,pass);
       legs.push({zone,m:car.mine.cart.view().s-start,steps:n+1,point:N(car.mine.point().position)});
       return q;
     }
     assert(live,JSON.stringify([q,car.mine.cart.view(),car.mine.evidence.lastFault,desk.snapshot(site.tick).occupied]));
   }
   throw Error("native mine leg timed out");
 }
 for(let cycle=0;cycle<2;cycle++){
   assert(desk.startMineYard("mine-to-platform"));let q=step();
   if(q.kind==="request-point"){
     assert.equal(q.throat,"east");assert(site.request(q.throat,q.side));
     let frames=0;do{q=step();}while(q.kind==="wait"&&frames++<110);
   }
   human(drive("platform",q),"board");
   assert.equal(step().kind,"yard-complete");
   assert(desk.startMineYard("mine-to-store"));
   human(step(),"dismount");
   if(cycle===1){
     const p=locate(berth("mine-store"));
     const b=world.createCollider(R.ColliderDesc.cuboid(.35,.75,.4).setTranslation(p[0],p[1]+.8,p[2]));
     site.physical.set(b.handle,{id:"isolated.blocked.store",group:"intrusion"});world.updateSceneQueries();
     assert.equal(desk.snapshot(site.tick).obstacle["mine-store"],true);
     assert.equal(step().reason,"route-blocked-or-storage-full");
     world.removeCollider(b,true);world.updateSceneQueries();assert.equal(step().kind,"brake-both");
     fix();assert(desk.reset(site.tick));assert(desk.startMineYard("mine-to-store"));
   }
   assert.equal(drive("mine-store",step()).kind,"yard-complete");
 }
 const done=car.mine.point().position;
 assert(desk.startMineYard("mine-to-platform"));desk.cancel(true);
 let q=step();assert.equal(q.kind,"brake-both");assert.equal(q.manualEligible,null);
 fix();assert(desk.reset(site.tick));
 player={on:roster.mine,safePlatform:false};desk.cancel(true);q=step();
 assert.equal(q.manualEligible,roster.mine,"manual handoff requires the actual rider and two stationary vehicles");
 player={on:null,safePlatform:true};fix();assert(desk.reset(site.tick));
 const platform=locate(berth("platform"));
 function locate(b){return Object.values(plan.lanes).find(o=>o.run.id===b.runId).lane.at(b.sM).position;}
 const obstruction=world.createCollider(R.ColliderDesc.cuboid(.35,.75,.4).setTranslation(platform[0],platform[1]+.8,platform[2]));
 site.physical.set(obstruction.handle,{id:"candidate.obstruction",group:"intrusion"});world.updateSceneQueries();
 assert(desk.startMineYard("mine-to-platform"));assert.equal(step().reason,"route-blocked-or-storage-full");
 world.removeCollider(obstruction,true);world.updateSceneQueries();
 assert.equal(step().kind,"brake-both");assert.deepEqual(car.mine.point().position,done);
 console.log(JSON.stringify({schema:"windstars.m02.mine-yard-native.v1",result:"PASS",scope:"isolated native automatic mine cart between storage and platform only; explicit operator seat feedback",
   topology,vehicle:roster.mine,legs,actions,measurement:car.mine.evidence,
   guards:["cancel","manual eligible only if seated and stopped","physical obstruction in platform and mine storage","removal does not restart"],
   notRun:["Web or actual player avatar","mine shaft","Android","release"]},null,2));
 }finally{world.free();}
}finally{await vite.close();}
