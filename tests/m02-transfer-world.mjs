import assert from "node:assert/strict";
import * as T from "three";
import {createServer} from "vite";
import {createRequire} from "node:module";
import {dirname,join} from "node:path";
const es=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const v=await createServer({configFile:false,define:{"import.meta.env.VITE_WS_M02_PRIVATE_TRANSFER":JSON.stringify("1"),"import.meta.env.VITE_WS_M02_WORLD":JSON.stringify("1"),__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"},server:{middlewareMode:true,watch:null,hmr:false},resolve:{alias:{"@dimforge/rapier3d-compat":es}},optimizeDeps:{noDiscovery:true,include:[]}});
try{await (async()=>{
 const {default:R}=await v.ssrLoadModule("/node_modules/@dimforge/rapier3d-compat/rapier.es.js");await R.init();
 const {createM02PassengerPreview}=await v.ssrLoadModule("/src/cartography/m02-passenger-preview.ts");
 const {mountTransferCoachContact}=await v.ssrLoadModule("/src/cartography/m02-transfer-coach-contact.ts");
 const {readFileSync}=await import("node:fs");
 const {createHash}=await import("node:crypto");
 const fieldBytes=readFileSync(process.argv[2]),fieldSHA256=createHash("sha256").update(fieldBytes).digest("hex");
 const districts=JSON.parse(fieldBytes),creek=districts.find(d=>d.id==="creekwind");
 globalThis.location={search:"?studio=2",hash:"",origin:"https://example.invalid",pathname:"/"};
 globalThis.sessionStorage={getItem:()=>JSON.stringify({districts,id:creek.id,start:creek.start})};
 const json=p=>JSON.parse(readFileSync(p,"utf8")),recipe=json("studio/examples/m02/ridge-transfer.candidate.json"),
   pair=json("studio/examples/m02/ridge-tide-link.candidate.json");
 assert.equal(fieldSHA256,recipe.source.terrain);
 const {buildTransferSite}=await v.ssrLoadModule("/studio/forge/m02-transfer-site.ts");
 const {forgeTransferCivils}=await v.ssrLoadModule("/studio/forge/m02-transfer-civils.ts");
 const {privateTransferGround}=await v.ssrLoadModule("/src/cartography/m02-transfer-ground.ts");
 const land=await v.ssrLoadModule("/src/land.ts");
 const {withinWorld}=await v.ssrLoadModule("/src/cartography/active.ts");
 const {waters}=await v.ssrLoadModule("/src/cartography/water/map.ts");
 const site=buildTransferSite(recipe,pair.map.runs.find(x=>x.id===recipe.source.mineLead),"0".repeat(64)),
   protectedPoint=(x,z)=>!withinWorld(x,z)||land.reserved(x,z,.15)||land.path(x,z)<3.2||!!waters.surface(x,z,10.35);
 const {preparePrivateWorldTransfer}=await v.ssrLoadModule("/src/cartography/m02-transfer-world.ts");
 const {Physics}=await v.ssrLoadModule("/src/physics.ts");
 const {checkpointTransferParking}=await v.ssrLoadModule("/src/cartography/m02-transfer-parking.ts");
 const stale=new Physics(),scene=new T.Scene(),phys=new Physics(),point=new T.Vector3(...site.deck.center),prev=point.clone();
 stale.warp(point);
 const staleKeys=[...stale.chunks.keys()];
 const meadow=new T.Vector3(0,land.height(0,115),115);
 phys.warp(meadow);
 const oldChunks=[...phys.chunks].map(([k,v])=>[k,v.map(c=>c.handle)]);
 const setup=preparePrivateWorldTransfer(site,recipe,protectedPoint);
 const parking=checkpointTransferParking(site.contract,Object.fromEntries(["passenger","mine"].map(role=>{
   const b=site.contract.berths[role][0];
   return [role,{id:site.contract.vehicles[role],runId:b.runId,sM:b.sM,facing:b.facing,berthId:b.id,velocityMps:0,owner:"parked",
     brakeProved:true,wholeBodyInBerth:true,riderPresent:false,mechanismCustody:false}];})));
 const params={scene,phys,point,previous:prev,parking:JSON.parse(JSON.stringify(parking)),clock:()=>0,time:()=>0,clearFootInput:()=>{},
   berth:()=>null,floorProved:()=>false,capsuleClear:()=>false,seat:()=>null};
 assert.throws(()=>setup({...params,phys:stale}),/overlaps an already streamed terrain chunk/);
 assert.deepEqual([...stale.chunks.keys()],staleKeys);stale.world.free();
 const joint=setup(params);
 assert.deepEqual([...phys.chunks].map(([k,v])=>[k,v.map(c=>c.handle)]),oldChunks);
 assert(oldChunks.length>0&&staleKeys.length>0);
 try{
   assert.throws(()=>setup(params),/already owns/);
   land.terrain(scene);
   phys.stream(point);
   phys.world.updateSceneQueries();
   const h=joint.desk.snapshot(0);
   assert.equal(h.occupied.surface.length,1);assert.equal(h.occupied.surface[0],joint.ids[0]);
   assert.equal(h.occupied["mine-store"].length,1);assert.equal(h.occupied["mine-store"][0],joint.ids[1]);
   assert(!h.occupied.west.length&&!h.occupied.east.length);
   assert.equal(joint.activeDriver(),null);assert.equal(joint.rig.soil,null);
   const bodies=Object.entries(joint.rig.travel).map(([role,q])=>({role,parts:q.c.map(c=>c.handle),position:q.position,
      parkedId:joint.drives[role].current().id,velocity:joint.drives[role].cart.view().v}));
   assert.equal(new Set(bodies.flatMap(x=>x.parts)).size,3);assert.equal(phys.capsule.isEnabled(),true);
   assert(joint.door.contact.size>=12);
   assert.equal(joint.player.slot.request("board",joint.ids[0]),null,"unverified platform cannot seat player");
   console.log(JSON.stringify({result:"PASS",scope:"private original World/Three/Physics registration, zero-motion, not a complete transfer",
      fieldSHA256,ids:joint.ids,bodies,occupancy:h.occupied,activeDriver:joint.activeDriver(),avatarCount:1,
      coachContactCount:joint.door.contact.size,originalMeadowChunksPreserved:oldChunks.map(([k])=>k),staleOverlapRefused:true,staleKeys,chunks:phys.chunks.size,duplicateGround:false,notRun:["application boot/touch","actual transfer and drive","shaft","Android"]},null,2));
 }finally{phys.world.free();}
})();}finally{await v.close();}
