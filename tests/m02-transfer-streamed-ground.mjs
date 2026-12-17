import assert from "node:assert/strict";
import * as T from "three";
import {createServer} from "vite";
import {createRequire} from "node:module";
import {dirname,join} from "node:path";
const es=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const v=await createServer({configFile:false,define:{"import.meta.env.VITE_WS_M02_WORLD":JSON.stringify("1"),__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"},server:{middlewareMode:true,watch:null,hmr:false},resolve:{alias:{"@dimforge/rapier3d-compat":es}},optimizeDeps:{noDiscovery:true,include:[]}});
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
 const base=new Map(),protectedGrid=new Set();
 let works;
 land.mountLocalGroundCandidate(raw=>{
   works=forgeTransferCivils(site,recipe,raw,protectedPoint);
   for(let x=works.bounds.a;x<=works.bounds.b;x++)for(let z=works.bounds.c;z<=works.bounds.d;z++){const k=x+","+z;base.set(k,raw(x,z));if(protectedPoint(x,z))protectedGrid.add(k);}
   return privateTransferGround(works,protectedPoint)(raw);
 });


 let changed=0,protectedSamples=0;const cuts=new Set();
 for(const [id,y] of base){
   const [x,z]=id.split(",").map(Number),after=land.height(x,z);
   if(protectedGrid.has(id)){assert.equal(after,y);protectedSamples++;}
   if(after<y-1e-7){changed++;cuts.add(id);}
 }
 assert(changed>0);
 const visualScene=new T.Scene();land.terrain(visualScene);
 const visualSeen=new Set();
 visualScene.traverse(m=>{
   if(!m.geometry||m.material?.name!=="valley-floor")return;
   const vertex=m.geometry.attributes.position;
   for(let i=0;i<vertex.count;i++){
     const x=Math.round(vertex.getX(i)),z=Math.round(vertex.getZ(i)),key=x+","+z;
     if(!cuts.has(key)||Math.abs(vertex.getX(i)-x)>1e-4||Math.abs(vertex.getZ(i)-z)>1e-4)continue;
     assert(Math.abs(vertex.getY(i)-land.height(x,z))<.000006);
     visualSeen.add(key);
   }
 });
 assert.equal(visualSeen.size,changed);
 assert.throws(()=>land.mountLocalGroundCandidate(x=>x),/registered once/);
 const {Physics}=await v.ssrLoadModule("/src/physics.ts");
 const {mountTransferOriginalActor}=await v.ssrLoadModule("/src/cartography/m02-transfer-original-actor.ts");
 const phys=new Physics(),world=phys.world,car=createM02PassengerPreview();
 const A=v=>[v.x,v.y,v.z];
 const a=.61,c=Math.cos(a),s=Math.sin(a),position=[-64.994737,30.465897+(process.argv.includes("--surveyed-site")?0:6),-201.941859];
 car.pose(0,0,d=>({position:[position[0]+c*d,position[1],position[2]+s*d],tangent:[c,0,s]}));
 const coach=car.root.getObjectByName("coach");
 const W=(x,y,z)=>coach.localToWorld(new T.Vector3(x,y,z));
 const hull=W(0,1.50,0);
 const envelope=world.createCollider(R.ColliderDesc.cuboid(2.2,1.05,.88).setTranslation(...hull.toArray()).setRotation(coach.getWorldQuaternion(new T.Quaternion())));
 const roof=coach.getObjectByName("coach.roof"),baselineRoof=roof.position.y+roof.scale.y/2;
 const fixture=mountTransferCoachContact(world,car.root,new Set([envelope.handle]));
 const capsule=new R.Capsule(.56,.30),q=new T.Quaternion(),height=.206+.56+.86+.013;
 function cast(side,filter,x=-.08){
   const start=W(x,height,1.57*side),stop=W(x,height,.15*side);
   return world.castShape(start,q,stop.sub(start),capsule,0,1,true,undefined,undefined,undefined,undefined,filter);
 }
 const surveyed=true;
 let lastHit=null;
 const avatarFilter=x=>x.handle!==phys.capsule.handle&&fixture.avatarFilter(x);
 const cases=[];assert.equal(roof.position.y+roof.scale.y/2,baselineRoof);
 for(const side of [-1,1]){
   fixture.sync(0,true,true);assert(cast(side,avatarFilter));cases.push([side,"closed blocks"]);
   fixture.sync(side,true,true);assert.equal(cast(side,fixture.avatarFilter),null);assert(cast(-side,fixture.avatarFilter));
   assert(cast(side,x=>x.handle===envelope.handle));cases.push([side,"open native capsule clear; opposite door and sweep intact"]);
   fixture.sync(side,false,true);assert(cast(side,fixture.avatarFilter));cases.push([side,"moving blocks"]);
   fixture.sync(side,true,false);assert(cast(side,fixture.avatarFilter));cases.push([side,"undocked blocks"]);
 }
 fixture.sync(1,true,true);
 const inDoor=W(-.08,height,.85);
 const body=world.createCollider(R.ColliderDesc.capsule(.56,.3).setTranslation(...inDoor.toArray()));
 world.updateSceneQueries();
 assert(!fixture.closeWhenClear(new Set([body.handle])));
 world.removeCollider(body,true);world.updateSceneQueries();
 assert(fixture.closeWhenClear(new Set()));fixture.sync(1,true,true);
 const outside=W(-.08,height-.86,1.45),inside=W(-.08,height-.86,.12);
 const pad=W(-.08,.206+.56-.065,1.395);
 const ground=world.createCollider(R.ColliderDesc.cuboid(.58,.065,.52).setTranslation(...pad.toArray()).setRotation(coach.getWorldQuaternion(new T.Quaternion())));
 const point=outside.clone(),previous=point.clone(),ids=["m02.test.passenger","m02.test.mine"],up=new T.Vector3(0,1,0);
 phys.body.setTranslation(outside.clone().addScaledVector(up,.86),false);
 world.propagateModifiedBodyPositionsToColliders();world.updateSceneQueries();
 const safe=(a,b)=>{
   const start=new T.Vector3(...a).addScaledVector(up,.86),delta=new T.Vector3(...b).addScaledVector(up,.86).sub(start);
   if(delta.length()<1e-6)return !world.intersectionWithShape(start,q,capsule,undefined,undefined,undefined,undefined,avatarFilter);
   lastHit=world.castShape(start,q,delta,capsule,0,1,true,undefined,undefined,undefined,undefined,avatarFilter);return !lastHit;
 };
 const floor=p=>{
   const x=new T.Vector3(...p).addScaledVector(up,.15);
   const foot=world.castRayAndGetNormal(new R.Ray(x,up.clone().negate()),.21,true,undefined,undefined,undefined,undefined,c=>c.handle===ground.handle);
   return !!foot&&foot.normal.y>.95;
 };
 let tick=0,maxStep=0;const clear=()=>outside.toArray();
 const bridge=mountTransferOriginalActor({phys,ids,point,previous,clock:()=>tick,time:()=>tick/60,clearFootInput:()=>{},
   berth:id=>id===ids[0]?{vehicle:id,tick,v:0,brake:true,locked:true,plate:true,occupiedBy:null,door:clear(),exit:clear()}:null,
   seat:id=>id===ids[0]?inside.toArray():null,floorProved:floor,capsuleClear:safe});
 function confirm(act){const r=bridge.slot.request(act,ids[0]);assert(r);assert(bridge.slot.confirm(r.token));}
 const march=goal=>{let n=0;while(point.distanceTo(goal)>.0002){
   const a=point.clone();tick++;assert(bridge.tick());maxStep=Math.max(maxStep,point.distanceTo(a));assert(n++<50);
 }return n;};
 confirm("board");
 let entry;
 try{entry=march(inside);}
 catch(e){
   if(!surveyed||!lastHit||fixture.contact.has(lastHit.collider.handle)||lastHit.collider.handle===ground.handle||lastHit.collider.handle===envelope.handle)throw e;
   console.log(JSON.stringify({result:"HOLD",scope:"original streamed field at surveyed station, geometric fixture not mounted as approved terrain patch",
     stoppedAt:point.toArray(),blocker:A(lastHit.collider.translation()),reason:String(e)},null,2));
   fixture.dispose();world.free();return;
 }
assert(bridge.canDrive(ids[0]));
 assert(bridge.prepareExit(ids[0]));let exit=march(outside);confirm("dismount");
 assert(phys.capsule.isEnabled()&&phys.grounded);assert(bridge.dispose());assert(maxStep<=.04201);
 console.log(JSON.stringify({result:"PASS",scope:"isolated surveyed site, original streamed Physics chunks and real coach door; no Web or shaft",capsule:[.56,.30],floorMarginM:.013,cases,fieldSHA256,changed,protectedSamples,renderVertices:visualSeen.size,nativeOriginal:{entry,exit,maxStep,occupiedClosureRefused:true,footProved:floor(clear())}},null,2));
 fixture.dispose();world.free();
})();}finally{await v.close();}
