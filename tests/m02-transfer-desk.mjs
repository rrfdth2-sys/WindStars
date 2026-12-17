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
 source:"studio/forge/m02-transfer-site.ts", verifier:"tests/m02-transfer-desk.mjs",desk:"src/cartography/m02-transfer-desk.ts",travel:"src/cartography/m02-transfer-travel.ts",profile:"src/cartography/m02-vehicle-profile.ts",civils:"studio/forge/m02-transfer-civils.ts",mount:"src/cartography/m02-transfer-native-fixture.ts"};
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
 let player={on:roster.passenger,safePlatform:false};
 const desk=bindNativeTransferDesk(plan,site,world,car,{observePlayer:()=>({...player}),observeShaft:()=>({valid:false,landedUpper:false,aligned:false,pin:false,deckFree:false,authorisedVehicle:null})});
 const tick=()=>desk.step(site.tick),reset=()=>{fix();assert(desk.reset(site.tick),JSON.stringify(desk.state()));fix();};
 const obstacle=(p,id)=>{
   const b=world.createCollider(R.ColliderDesc.cuboid(.34,.59,.32).setTranslation(p[0],p[1]+.63,p[2]));
   site.physical.set(b.handle,{id,group:"intrusion"});world.updateSceneQueries();return b;
 };
 const remove=b=>{world.removeCollider(b,true);site.physical.delete(b.handle);world.updateSceneQueries();};
 world.updateSceneQueries();fix();
 assert.deepEqual(desk.snapshot(site.tick).occupied,{surface:[roster.passenger],west:[],platform:[],east:[],shaft:[],"passenger-store":[],"mine-store":[roster.mine]});
 const box0=obstacle(at(park("passenger")).position,"blocking-start");
 assert(desk.start("to-mine"));assert.equal(tick().reason,"route-blocked-or-storage-full");result.push("native start envelope obstructed → no traction");
 remove(box0);reset();

 const pin=site.points.east.pin;
 pin.setEnabled(false);world.updateSceneQueries();
 assert(desk.start("to-mine"));const noPin=tick();assert.equal(noPin.kind,"brake-both");
 assert.equal(desk.snapshot(site.tick).points.east.pin,null);result.push("translated but physically disabled pin → no traction");
 pin.setEnabled(true);world.updateSceneQueries();reset();

 assert(desk.start("to-mine"));assert.equal(desk.step(site.tick-1).reason,"missing-or-stale-witness");
 result.push("stale native clock → latched brake");reset();

 const guest=plan.contract.berths.passenger.find(x=>x.zone==="platform");
 let commanded=tick();
 // No active itinerary after the discard-and-reset gates.
 assert.equal(commanded.kind,"wait");assert(desk.start("to-mine"));
 assert(site.request("west","store"));let temp=0;
 while(site.feedback("west").pin!=="store"&&temp++<110)fix();
 assert.equal(site.feedback("west").pin,"store");fix();
 commanded=tick();
 assert.equal(commanded.kind,"run",JSON.stringify(commanded));
 assert.equal(commanded.vehicle,roster.passenger);assert.equal(commanded.to.id,guest.id);assert.equal(commanded.expiresAtTick,site.tick);
 let authorised=true;
 car.passenger.begin(guest,()=>authorised);
 let n=0,ask=null;
 for(;n<1800;n++){
    const arrived=car.passenger.step(dt);fix();
    const q=tick();authorised=q.kind==="run"&&q.expiresAtTick===site.tick;
    if(arrived){ask=q;break;}
    assert(authorised,"physical signal aborted before berth: "+JSON.stringify([q,car.passenger.evidence.lastFault,desk.snapshot(site.tick).occupied,car.passenger.point().position]));
 }
 assert(n<1800&&ask?.kind==="rider-confirmation",JSON.stringify(ask));
 assert.equal(ask.action,"dismount");
 const caller=ask.token;
 const landed=car.passenger.point();
 assert.equal(desk.confirm(caller+1),false);
 assert.equal(desk.confirm(caller),false,"no physical plate, no authorisation");
 const plate=site.openBoarding("passenger",landed,car.passenger.poseOrientation());
 fix();assert.equal(tick().kind,"rider-confirmation");assert.equal(player.on,roster.passenger);
 assert(desk.confirm(caller));fix();
 const acknowledged=tick();assert.equal(acknowledged.kind,"rider-action-authorised");assert.equal(acknowledged.token,caller);
 assert.equal(player.on,roster.passenger,"dispatcher changed seat without player");
 fix();assert.equal(tick().reason,"awaiting-actual-seat-feedback");
 assert.equal(desk.confirm(caller),false);
 result.push("physical automatic honour to platform → no dismount without fresh explicit player confirm");
 player={on:null,safePlatform:true};
 assert(site.closeBoarding(new Set()));assert(plate.length>.4);
 fix();assert.equal(tick().reason,"handover-check-next-tick");

 // Same scene, real park-envelope intrusion after the player handed control back.
 const bad=plan.contract.berths.passenger.find(x=>x.zone==="passenger-store");
 const blocked=obstacle(at(bad).position,"occupied-passenger-yard");
 fix();assert.equal(tick().reason,"route-blocked-or-storage-full");
 const still=car.passenger.point().position;remove(blocked);fix();
 assert.equal(tick().kind,"brake-both");assert.deepEqual(car.passenger.point().position,still);
 result.push("new obstruction in physical storage → abort/retain real berth after removal pending human recovery");

 console.log(JSON.stringify({schema:"windstars.m02.transfer-native-desk.v1",result:"PASS",
   scope:"same isolated candidate, native automatic passenger approach and explicit rider gate; not full automatic exchange or shaft",
   sources:{...Object.fromEntries(Object.entries(files).map(([k,v])=>[k,sha(v)])),topology,field:sha(field)},
   guards:result,arrival:{state:guest.id,steps:n,position:N(still),cart:roster.passenger,measurements:car.passenger.evidence},
   notRun:["automatic mine arrival/departure","real touchscreen","lift receiver","Android","whole map or release"]},null,2));
 }finally{world.free();}
}finally{await vite.close();}
