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
 const {makeTransferRider}=await mod("/src/cartography/m02-transfer-rider.ts");
 const {railFrame}=await mod("/src/cartography/rail-volume.ts");
 const H=1/60,dt=.032,f=railFrame(plan.deck.rail),p=V(plan.deck.center),F=f.f.clone(),down=new T.Vector3(0,-1,0);
 const pick=z=>p.clone().addScaledVector(F,z).toArray();
 const roster=[r.vehicles.passenger.id,r.vehicles.mine.id];
 site.initial("passenger",plan.lanes.surface.lane.at(plan.contract.berths.passenger[0].sM),-1);
 site.initial("mine",plan.lanes.mineStore.lane.at(plan.contract.berths.mine[0].sM),1);
 const height=.836;
 let current=pick(-1.98),mode="walk",seat=null,at=roster[0],stopped=true,locked=true,receiver=null,life=[];
 const cap=new R.Capsule(.545,.287),upright=new T.Quaternion();
 const center=x=>V(x).add(new T.Vector3(0,height,0));
 const actor=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...center(current).toArray()));
 const shell=world.createCollider(R.ColliderDesc.capsule(.545,.287),actor);
 const deck=c=>site.physical.get(c.handle)?.group==="deck";
 const safe=c=>c.handle!==shell.handle;
 const floor=x=>{
   const a=V(x).add(new T.Vector3(0,.23,0)),b=world.castRayAndGetNormal(new R.Ray(a,down),.3,true,undefined,undefined,undefined,undefined,deck);
   return !!b&&b.normal.y>.95&&Math.abs(b.timeOfImpact-.23)<.002;
 };
 const clear=(x,y)=>{
   const a=center(x),b=center(y).sub(a);if(b.length()<1e-6)return !world.intersectionWithShape(a,upright,cap,undefined,undefined,undefined,undefined,safe);
   return !world.castShape(a,upright,b,cap,0,1,true,undefined,undefined,undefined,undefined,safe);
 };
 world.updateSceneQueries();site.fixed(H);
 const read=()=>{const a=actor.translation();return [a.x,a.y-height,a.z];};
 const berth=id=>id===at?{vehicle:id,tick:site.tick,v:stopped?0:1,brake:stopped,locked,plate:true,occupiedBy:receiver,
   door:pick(id===roster[0]?-1.98:0),exit:pick(id===roster[0]?-1.98:0)}:null;
 const host={actor:()=>({position:read(),grounded:mode==="walk"&&floor(read()),mode,seat}),tick:()=>site.tick,berth,
   capsuleClear:clear,floorProved:floor,attach:id=>{life.push(["attach",id]);mode="ride";seat=id;},
   release:(id,b)=>{assert(V(read()).distanceTo(V(b))<.03,"test cannot reposition avatar on release");life.push(["release",id]);mode="walk";seat=null;}};
 const slot=makeTransferRider(host,roster),walk=[];
 function transfer(action,id){
   const a=slot.request(action,id);assert(a,action);assert.equal(slot.confirm(a.token+100),false);assert(slot.confirm(a.token));
   assert.equal(slot.confirm(a.token),false);
 }
 transfer("board",roster[0]);assert(slot.canDrive(roster[0]));assert(!slot.canDrive(roster[1]));assert(!slot.mayCheckpoint());
 assert.equal(slot.request("board",roster[1]),null);
 transfer("dismount",roster[0]);assert(slot.mayCheckpoint());
 function walkTo(y){
   const end=pick(y);let max=0,n=0;
   while(V(read()).distanceTo(V(end))>.002){
     const before=read(),delta=V(end).sub(V(before)),p=V(before).add(delta.setLength(Math.min(dt,delta.length()))).toArray();
     assert(floor(p)&&clear(before,p));actor.setNextKinematicTranslation(center(p));site.fixed(H);
     max=Math.max(max,V(before).distanceTo(V(read())));assert(max<.034&&n++<100);
   }
   walk.push({target:end,steps:n,maxStepM:max});
 }
 at=roster[1];assert.equal(slot.request("board","foreign.id"),null);
 walkTo(0);
 stopped=false;assert.equal(slot.request("board",at),null);stopped=true;
 locked=false;assert.equal(slot.request("board",at),null);locked=true;
 receiver="foreign.id";assert.equal(slot.request("board",at),null);receiver=null;
 transfer("board",at);assert(!slot.canDrive(roster[0]));assert(slot.canDrive(roster[1]));
 transfer("dismount",at);at=roster[0];walkTo(-1.98);
 transfer("board",at);transfer("dismount",at);
 const cold=makeTransferRider(host,roster);assert(cold.mayCheckpoint()&&!cold.canDrive(at));
 const {checkpointTransferParking,readTransferParking}=await mod("/src/cartography/m02-transfer-parking.ts");
 const states=Object.fromEntries(["passenger","mine"].map((role,i)=>{
   const b=plan.contract.berths[role][0],v=site.travel[role],lane=Object.values(plan.lanes).find(x=>x.run.id===b.runId).lane;
   assert(V(v.position).distanceTo(V(lane.at(b.sM).position))<.00001);
   return [role,{id:roster[i],runId:b.runId,sM:b.sM,facing:b.facing,berthId:b.id,velocityMps:0,owner:"parked",brakeProved:true,wholeBodyInBerth:true,riderPresent:false,mechanismCustody:false}];
 }));
 const parked=readTransferParking(plan.contract,JSON.parse(JSON.stringify(checkpointTransferParking(plan.contract,states))));
 const restartWorld=new R.World({x:0,y:-9.81,z:0});
 try{
   const rebuilt=mountIsolatedTransfer(new T.Scene(),restartWorld,plan,r,works);
   for(const row of parked){
     const lane=Object.values(plan.lanes).find(x=>x.run.id===row.runId).lane,body=rebuilt.initial(row.role,lane.at(row.sM),row.facing);
     assert.deepEqual(body.position,site.travel[row.role].position);
     assert.deepEqual(body.c.map(c=>Array.from(Object.values(c.translation()))),site.travel[row.role].c.map(c=>Array.from(Object.values(c.translation()))));
   }
 }finally{restartWorld.free();}
 console.log(JSON.stringify({result:"PASS",scope:"native game-size capsule steps on measured deck; test seat callbacks, not Web avatar",walk,life,vehicleIds:roster,parked,notRun:["live host callbacks","actual coach-to-mine route and app cold reload","Web","Android"]},null,2));
 }finally{world.free();}
}finally{await vite.close();}
