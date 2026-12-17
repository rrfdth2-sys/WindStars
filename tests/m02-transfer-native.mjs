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
 source:"studio/forge/m02-transfer-site.ts", verifier:"tests/m02-transfer-native.mjs",civils:"studio/forge/m02-transfer-civils.ts",mount:"src/cartography/m02-transfer-native-fixture.ts"};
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
 const positions={};
 for(const [role,tag] of [["passenger","store"],["mine","mineStore"]]){
   const b=plan.contract.berths[role].find(b=>b.zone===role+"-store"),lane=plan.lanes[tag].lane,f=lane.at(b.sM);
   const v=site.initial(role,f,b.facing);positions[role]={id:r.vehicles[role].id,c:v.c.map(c=>[c.handle,N(A(c.translation()))]),mark:q(b.sM),point:N(f.position)};
 }
 const fixed=()=>site.fixed(1/60);
 world.updateSceneQueries();
 fixed();
 const queries={nativeHeads:0,maxRailHeadErrorM:0,minRailHeadNormal:1,treadBridge:0,plantedFootings:0,solidBuffers:0,parkedDistinct:0,throwCycles:0,refusals:0};
 const deck=world.castRayAndGetNormal(new R.Ray(new T.Vector3(...plan.deck.center).add(new T.Vector3(0,.32,0)),new T.Vector3(0,-1,0)),.5,true,undefined,undefined,undefined,undefined,c=>site.physical.get(c.handle)?.group==="deck");
 assert(deck&&Math.abs(deck.timeOfImpact-.32)<.001&&deck.normal.y>.95);
 for(const p of works.pilePlans){
    for(const pt of p.foundation){
      const h=world.castRayAndGetNormal(new R.Ray(new T.Vector3(pt[0],pt[1]+.32,pt[2]),new T.Vector3(0,-1,0)),.8,true,undefined,undefined,undefined,undefined,c=>c.handle===site.soil.handle);
      assert(h&&Math.abs(h.timeOfImpact-.32)<.28&&p.seatY>=pt[1]-.17,"missing measured soil under footing "+p.on);
      queries.plantedFootings++;
    }
 }
 const maxPierM=Math.max(...works.solids.filter(s=>s.kind==="pier").map(p=>p.topY-p.bottomY));
 assert(maxPierM<plan.wallTarget.maxSupportRiseM);
 const tails=["surface","store","mineStore"];
 for(const key of tails){
   const L=plan.lanes[key].lane,p=L.at(L.lengthM-.78);
   const f=V(p.tangent),loc=V(p.position).add(new T.Vector3(0,.5,0));
   const h=world.castRay(new R.Ray(loc,f),.75,true,undefined,undefined,undefined,undefined,c=>site.physical.get(c.handle)?.group==="bumper");
   assert(h&&h.timeOfImpact>.33&&h.timeOfImpact<.52,"physical buffer absent "+key);
   queries.solidBuffers++;
 }
 function inspect(l,a,b,id,klass){
   for(let s=a;s<=b;s+=.145)for(const hand of [-1,1]){
      const p=site.head(l.at(s),hand);
      queries.nativeHeads++;
      assert(p&&p.normalY>.92&&p.errorM<.024,"missing "+klass+" head "+id+" "+q(s)+" "+JSON.stringify(p));
      if(p.bridged)queries.treadBridge++;
      queries.maxRailHeadErrorM=Math.max(queries.maxRailHeadErrorM,p.errorM);
      queries.minRailHeadNormal=Math.min(queries.minRailHeadNormal,p.normalY);
   }
 }
 for(const [key,{lane}] of Object.entries(plan.lanes)){
   inspect(lane,key==="common"?.10:5.09,lane.lengthM-(key==="lead"?5.10:.16),key,"fixed");
 }
 function same(){
    for(const [role,v] of Object.entries(site.travel))for(const [i,c] of v.c.entries()){
      const [handle,pt]=positions[role].c[i];assert.equal(handle,c.handle);
      const lift=V(A(c.translation())).distanceTo(V(pt));assert(lift<.000005,"parked vehicle moved without authority "+role);
      queries.parkedDistinct++;
    }
 }
 const throws=[];
 for(const [key,chosenStock,chosenStore] of [
   ["donor",{p:plan.old,base:r.takeoffM},{p:plan.lanes.lead.lane,base:0}],
   ["west",{p:{at:s=>{const f=plan.lanes.lead.lane.at(plan.lengths.lead-s);return {...f,tangent:f.tangent.map(x=>-x)};}},base:0},{p:plan.lanes.store.lane,base:0}],
   ["east",{p:plan.lanes.surface.lane,base:0},{p:plan.lanes.mineStore.lane,base:0}]]) {
   const o=site.feedback(key);
   assert.equal(o.occupied.length,0);assert.equal(o.pin,"through");assert(o.runningHeadProved,"initial S43 head "+key+" "+JSON.stringify([.2,2.5,4.75].map(s=>[-1,1].map(hand=>site.head(chosenStock.p.at(chosenStock.base+s),hand)))));
   for(const name of ["store","through","store","through"]){
     assert(site.request(key,name),"native rejection "+key);
     assert(site.feedback(key).moving);
     let frames=0;while(site.feedback(key).moving&&frames++<100)fixed();
     const f=site.feedback(key);assert.equal(f.pin,name,JSON.stringify(f));assert.equal(f.blade,name);assert.equal(f.set,name);
     assert(f.runningHeadProved&&frames>20&&frames<100,"independent fixture lock "+key+" "+JSON.stringify(f)+" "+frames);
     const branch=name==="store"?chosenStore:chosenStock;
     inspect(branch.p,branch.base+.13,branch.base+4.87,key,"switch");
     throws.push({key,name,frames,independentPin:f.pin,independentHead:f.runningHeadProved});queries.throwCycles++;
     same();
   }
 }
 const ob=plan.junctions.west.position;
 const witness=world.createCollider(R.ColliderDesc.cuboid(.70,.50,.65).setTranslation(ob[0],ob[1]+.64,ob[2]));
 site.physical.set(witness.handle,{id:"isolation.occupied-proof",group:"vehicle"});world.updateSceneQueries();
 assert(site.feedback("west").occupied.includes("isolation.occupied-proof"));
 assert.equal(site.request("west","store"),false);
 assert.equal(site.feedback("west").pin,"through");
 queries.refusals++;
 world.removeCollider(witness,true);site.physical.delete(witness.handle);world.updateSceneQueries();
 console.log(JSON.stringify({schema:"windstars.m02.transfer-native.v1",result:"PASS",scope:"actual Rapier and Three components, two stationary envelope vehicles and native point switching; not a drive",
  sources:{...Object.fromEntries(Object.entries(files).map(([k,v])=>[k,sha(v)])),field:sha(field),topology},queries,positions,throws,
  civil:{...works.changes,groundVertices:works.nodes.length,groundTriangles:works.faces.length/3,fixtures:works.solids.length,piles:works.pilePlans.length,maxPierM,approach:works.approach},
  world:{colliders:site.physical.size,simulationSteps:site.tick},
  notRun:["actual vehicle routes","R02 train models","interactive boarding","S4 live weather","touch","Android","release"]},null,2));
 }finally{world.free();}
}finally{await vite.close();}
