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
 source:"studio/forge/m02-transfer-site.ts", verifier:"tests/m02-transfer-travel.mjs",travel:"src/cartography/m02-transfer-travel.ts",profile:"src/cartography/m02-vehicle-profile.ts",civils:"studio/forge/m02-transfer-civils.ts",mount:"src/cartography/m02-transfer-native-fixture.ts"};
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
 const {checkpointTransferParking,readTransferParking}=await mod("/src/cartography/m02-transfer-parking.ts");
 const {railFrame,railHeadTopM}=await mod("/src/cartography/rail-volume.ts");
 const berth=(role,zone)=>plan.contract.berths[role].find(k=>k.zone===zone);
 const source=b=>Object.values(plan.lanes).find(o=>o.run.id===b.runId)?.lane??plan.old;
 const loc=b=>source(b).at(b.sM);
 const records={};
 for(const [role,zone] of [["passenger","surface"],["mine","mine-store"]]){
   const b=berth(role,zone);
   site.initial(role,loc(b),b.facing);
   records[role]={hash:r.vehicles[role].id,handles:site.travel[role].c.map(c=>c.handle),
     cart:makeNativeTransferTravel(plan,world,site,role,b)};
 }
 const H=1/60, timeline=[],joins=[],links={};
 let seat="passenger",atPlatform=false,plate=null;
 world.updateSceneQueries();site.fixed(H);
 const lock=([k,f])=>{const o=site.feedback(k);return !o.moving&&o.blade===f&&o.pin===f&&o.set===f&&o.runningHeadProved};
 function align(targets){
  for(const [id,k] of targets){
    if(lock([id,k]))continue;
    assert(site.request(id,k),"occupied before lane departure "+id+" "+JSON.stringify(site.feedback(id)));
    let frames=0;
    while(!lock([id,k])&&frames++<100)site.fixed(H);
    assert(lock([id,k])&&frames<100);joins.push({id,side:k,frames,host:"measured carrier/pin/tread"});
  }
 }
 const nativeDoor=(role,how)=>{
   const before=records[role].cart.current();
   assert.equal(before.zone,"platform");
   if(how==="exit"){assert.equal(seat,role);assert(!atPlatform);}
   else{assert.equal(seat,null);assert(atPlatform);}
   const motion=records[role].cart,f=motion.point(),u=motion.poseOrientation();
   const native=site.openBoarding(role,f,u),{edge,sill,c:collider}=native;
   const side=railFrame(plan.deck.rail).right.clone().multiplyScalar(plan.deck.side);
   plate=collider;
   let walks=0;
   for(let i=1;i<10;i++){
     const w=edge.clone().lerp(sill,i/10), above=w.clone().add(new T.Vector3(0,.142,0));
     const hit=world.castRayAndGetNormal(new R.Ray(above,new T.Vector3(0,-1,0)),.3,true,undefined,undefined,undefined,undefined,c=>c.handle===collider.handle);
     assert(hit&&Math.abs(hit.timeOfImpact-.142)<.015&&hit.normal.y>.88,"unsupported boarding deck "+role+" "+i);
     walks++;
   }
   const entry=world.castRay(new R.Ray(edge.clone().addScaledVector(side,-.15).add(new T.Vector3(0,.16,0)),new T.Vector3(0,-1,0)),
    .45,true,undefined,undefined,undefined,undefined,c=>c.handle===collider.handle);
   assert(entry); seat=how==="exit"?null:role;atPlatform=how==="exit";
   timeline.push({role,how,dock:N(sill.toArray()),deck:N(edge.toArray()),walkSamples:walks,railCartHeld:true,scope:"physical board/exit geometry, test operator hands off seat"});
   const occupiedPose=native.at.clone().add(new T.Vector3(0,.84,0));
   const actor=world.createCollider(R.ColliderDesc.capsule(.55,.30).setTranslation(...occupiedPose.toArray()));
   world.updateSceneQueries();
   assert.equal(site.closeBoarding(new Set([actor.handle])),false,"boarding plate retracted underneath actual capsule");
   assert.equal(site.openBoardingRole,role);
   world.removeCollider(actor,true);world.updateSceneQueries();
   assert(site.closeBoarding(new Set()));plate=null;
 };
 function leg(role,to,targets){
   assert.equal(plate,null);
   align(targets);
   const moving=records[role].cart,other=records[role==="mine"?"passenger":"mine"].cart;
   const untouched=structuredClone(other.point().position),src=moving.current(),dst=berth(role,to);
   assert.equal(moving.cart.view().v,0);
   let ready=targets.every(lock);assert(ready);
   const beginS=moving.cart.view().s;
   moving.begin(dst,()=>ready);
   let frames=0,visible=false;
   while(frames++<4500){
     ready=targets.every(lock);
     const done=moving.step(H);
     site.fixed(H);
     const v=moving.cart.view();
     if(Math.abs(v.v)>.005)visible=true;
     if(v.reason==="OBSTACLE"||v.reason==="QUERY_FAULT")throw Error("native leg stopped "+role+" "+src.zone+" "+to+" "+frames+" "+JSON.stringify({s:v.s,
       err:moving.evidence.lastFault,block:v.blockedBy,point:moving.point().position}));
     if(done)break;
   }
   assert(visible&&frames<4500&&moving.cart.view().v===0);
   assert.equal(moving.current().id,dst.id);
   assert.deepEqual(other.point().position,untouched);
   const actual=moving.point().position,p=loc(dst).position;
   assert(V(actual).distanceTo(V(p))<.00015);
   assert.deepEqual(site.travel[role].c.map(c=>c.handle),records[role].handles);
   timeline.push({role,from:src.zone,to,steps:frames,start:N(loc(src).position),end:N(actual),
     nativePathM:q(moving.cart.view().s-beginS),v:0,vehicle:records[role].hash,conditions:targets});
 }
 function round(){
   leg("passenger","platform",[["east","through"]]);nativeDoor("passenger","exit");
   leg("passenger","passenger-store",[["west","store"]]);
   leg("mine","platform",[["east","store"]]);nativeDoor("mine","board");
   leg("mine","shaft",[["west","through"],["donor","store"]]);
   // This test stops at the protected upper rail holding mark; the actual shaft
   // mechanics, loaded trip and its lease are not replaced with mock success.
   leg("mine","platform",[["west","through"],["donor","store"]]);nativeDoor("mine","exit");
   leg("mine","mine-store",[["east","store"]]);
   leg("passenger","platform",[["west","store"]]);nativeDoor("passenger","board");
   leg("passenger","surface",[["east","through"]]);
 }
 round();
 const readonly=Object.fromEntries(Object.entries(records).map(([role,w])=>{
   const b=w.cart.current();
   return [role,{id:w.hash,runId:b.runId,sM:b.sM,facing:b.facing,berthId:b.id,
     velocityMps:w.cart.cart.view().v,owner:"parked",brakeProved:w.cart.cart.view().arm==="brake",
     wholeBodyInBerth:site.feedback("west").occupied.length===0&&site.feedback("east").occupied.length===0,
     riderPresent:seat===role,mechanismCustody:false}];
 }));
 assert.throws(()=>checkpointTransferParking(plan.contract,readonly),"cannot save passenger with rider");
 // In the lab, simulate the tester's explicit end-of-journey exit action, not vehicle replacement.
 seat=null;readonly.passenger.riderPresent=false;
 const save=checkpointTransferParking(plan.contract,readonly),restored=readTransferParking(plan.contract,JSON.parse(JSON.stringify(save)));
 assert.equal(restored.length,2);assert.deepEqual(restored,save.cars);
 const evidence=Object.fromEntries(Object.entries(records).map(([r,w])=>[r,{...w.cart.evidence,vehicle:w.hash,holders:w.handles}]));
 console.log(JSON.stringify({schema:"windstars.m02.transfer-traverse.v1",result:"PASS",scope:"native down-to-holding point and return, scripted operator; loaded shaft and actual touch not run",
  sources:{...Object.fromEntries(Object.entries(files).map(([k,v])=>[k,sha(v)])),topology,field:sha(field)},
  timeline,joins,save,measurements:evidence,checks:{stableTwoVehicles:true,transferAtSharedStation:true,shaftsOpened:false,worldSteps:site.tick},
  notRun:["player game capsule and actual HUD","actual loaded shaft","full automatic cross-layer route","R02 texture","main map integration","Android","release"]},null,2));
 }finally{world.free();}
}finally{await vite.close();}
