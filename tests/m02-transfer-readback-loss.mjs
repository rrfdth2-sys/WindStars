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
 source:"studio/forge/m02-transfer-site.ts", verifier:"tests/m02-transfer-readback-loss.mjs",desk:"src/cartography/m02-transfer-desk.ts",travel:"src/cartography/m02-transfer-travel.ts",profile:"src/cartography/m02-vehicle-profile.ts",civils:"studio/forge/m02-transfer-civils.ts",mount:"src/cartography/m02-transfer-native-fixture.ts"};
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
 let good=true;
 const desk=bindNativeTransferDesk(plan,site,world,car,{
   observePlayer:()=>{if(!good)throw Error("native reader unavailable");return {on:roster.passenger,safePlatform:false};},
   observeShaft:()=>({valid:false,landedUpper:false,aligned:false,pin:false,deckFree:false,authorisedVehicle:null})
 });
 world.updateSceneQueries();fix();
 assert(desk.start("to-mine"));
 const a=desk.step(site.tick);
 assert.equal(a.kind,"run"); assert.equal(a.vehicle,roster.passenger);
 const pin=site.points.east.pin.handle;
 world.removeCollider(site.points.east.pin,true);world.updateSceneQueries();fix();
 assert.equal(world.getCollider(pin),null);
 assert.equal(desk.snapshot(site.tick).points.east.valid,false);
 const absent=desk.step(site.tick);assert.equal(absent.kind,"brake-both");assert.equal(absent.reason,"moving-or-occupied-unproved-point");
 good=false;fix();
 const missing=desk.step(site.tick);assert.equal(missing.kind,"brake-both");assert.equal(missing.reason,"native-feedback-exception");
 assert.equal(desk.confirm(1),false);assert.equal(desk.reset(site.tick),false);
 assert.equal(car.passenger.cart.view().s,0);assert.equal(car.mine.cart.view().s,0);
 console.log(JSON.stringify({schema:"windstars.m02.transfer-native-readback.v1",result:"PASS",scope:"same C2 native fixtures, two true loss cases, no traction applied",
   checks:{missingNativePin:absent.reason,thrownReadback:missing.reason,noTravel:car.passenger.cart.view().s===0&&car.mine.cart.view().s===0},
   sources:{...Object.fromEntries(Object.entries(files).map(([k,v])=>[k,sha(v)])),topology,field:sha(field)}},null,2));
 }finally{world.free();}
}finally{await vite.close();}
