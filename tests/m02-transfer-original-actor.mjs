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
 const {Physics}=await mod("/src/physics.ts");
 const {mountTransferOriginalActor}=await mod("/src/cartography/m02-transfer-original-actor.ts");
 const phys=new Physics();
 try{
 const ids=[r.vehicles.passenger.id,r.vehicles.mine.id],p=V(plan.deck.center),before=p.clone(),eye=p.toArray();
 let ticks=0,which=ids[0],motion=false,locked=true,steps=0;
 const at=p.clone().add(new T.Vector3(.13,0,0)).toArray();
 phys.body.setTranslation(new T.Vector3(p.x,p.y+.86,p.z),false);
 phys.world.propagateModifiedBodyPositionsToColliders();phys.world.updateSceneQueries();
 const port={phys,ids,point:p,previous:before,clock:()=>ticks,time:()=>ticks/60,clearFootInput:()=>{},
   berth:id=>id===which?{vehicle:id,tick:ticks,v:motion?1:0,brake:!motion,locked,plate:true,occupiedBy:null,door:eye,exit:eye}:null,
   floorProved:()=>true,capsuleClear:(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))<.35,seat:id=>id===which?at:null};
 const adapter=mountTransferOriginalActor(port);
 assert.throws(()=>mountTransferOriginalActor(port),/slot unavailable/);
 function confirm(type,id){const q=adapter.slot.request(type,id);assert(q);assert(adapter.slot.confirm(q.token));}
 function iterate(){
   for(let i=0;i<4;i++){ticks++;const b=phys.body.translation();assert(adapter.tick());const a=phys.body.translation();
     assert(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<=.043);steps++;}
 }
 for(const id of ids){
    which=id;
    motion=true;assert(!adapter.slot.request("board",id));motion=false;
    locked=false;assert(!adapter.slot.request("board",id));locked=true;
    confirm("board",id);assert(!phys.capsule.isEnabled());assert(!adapter.canDrive(id));
    iterate();assert(adapter.canDrive(id));assert(!adapter.canDrive(ids.find(x=>x!==id)));
    assert.throws(()=>adapter.tick(),/duplicate original world step/);
    assert(adapter.prepareExit(id));assert(!adapter.canDrive(id));
    iterate();confirm("dismount",id);assert(phys.capsule.isEnabled());assert(phys.grounded);assert(!adapter.canDrive(id));
 }
 assert(adapter.dispose());const restored=mountTransferOriginalActor(port);assert(!restored.canDrive(ids[0]));assert(restored.dispose());
 console.log(JSON.stringify({result:"PASS",scope:"real original Physics.tickSeatedRail and finishSeatedRail in isolated runtime; seat route and footing witnesses controlled fixture",steps,ids,
    notRun:["full physical door-to-berth in original player host","Web","Android"]},null,2));
 }finally{phys.world.free();}
 }finally{world.free();}
}finally{await vite.close();}
