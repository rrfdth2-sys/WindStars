// Paired native fixture: exact pinned yard survey and common/closed receiver
// geometry. No browser/GPU, player, original shaft body or route grants.
// Run flag OFF and ON in separate processes and compare physical snapshots.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync as read,writeFileSync as write} from "node:fs";
import {dirname,join,resolve} from "node:path";
import {createRequire} from "node:module";
import {createServer} from "vite";
import * as T from "three";
const [disk,web,out]=process.argv.slice(2).map(p=>resolve(p));assert(disk&&web&&out);
const sha=b=>createHash("sha256").update(b).digest("hex"),json=p=>JSON.parse(read(p)),on=process.env.WS_YARD_REGIONS==="1";
const obstacleMode=process.env.WS_YARD_OBSTACLE??"0";assert(["0","1","audit"].includes(obstacleMode));const occupancy=process.env.WS_YARD_OCCUPANCY??"1";assert(["0","1","audit"].includes(occupancy));
const returnSHA="33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868",shaftSHA="4677cfc2ae3910c69fa8c5bbf40c958051edca38982b0aa26a8a67cb614abd40";
assert.equal(sha(read(disk)),"5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4");
assert.equal(sha(read(join(web,"v01f/return-closed.json"))),returnSHA);
assert.equal(sha(read(join(web,"v01f/ridge-tide-site.json"))),shaftSHA);
const cuts=json(join(web,"v01f/return-closed.json")).cuts.flatMap(q=>q.cuts.map(({cell,triangleIndex})=>[...cell,triangleIndex])),site=json(join(web,"v01f/ridge-tide-site.json")).site;
const renderer=createRequire(import.meta.url)("@napi-rs/canvas");
class Node{
 surface=renderer.createCanvas(512,512);dataset={};style={};hidden=false;children=new Map();classList={toggle(){},add(){},remove(){}};
 removeAttribute(){}setAttribute(){}addEventListener(){}append(){}prepend(){}before(){}after(){}replaceChildren(){}
 querySelector(k){if(!this.children.has(k))this.children.set(k,new Node());return this.children.get(k);}
 getContext(){return this.surface.getContext("2d");}
}
globalThis.document=Object.assign(new Node(),{createElement(){return new Node();},getElementById(k){return this.querySelector(k);},body:new Node()});
globalThis.Path2D=renderer.Path2D;
globalThis.fetch=async p=>new Response(read(join(web,String(p))));
globalThis.window=new EventTarget();globalThis.location=new URL("https://appassets.androidplatform.net/index.html");
const es=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
process.env.NODE_ENV="production";
const flags={WS_M02_UNIFIED:"1",WS_M02_WORLD:"1",WS_M02_DUAL:"1",WS_M02_THROUGH:"1",WS_U01_JOINT:"1",WS_U01_G:"1",WS_U01_REGIONAL:"1",
 WS_U01_NORTH:"1",WS_U01_SIGHT:"1",WS_U01_V2_COPY:"1",WS_U01_G_MANUAL_LIFT:"1",WS_U01_G_S43:"1",WS_U01_RETURN_MOUTH_PILOT:"lap",WS_U01_RETURN_COLD:returnSHA,
 WS_M02_SHAFT_PIN:shaftSHA,WS_M02_JADE_RETURN:"1",WS_M02_UPLAND:"1",WS_PRIVATE_YARD_PRESENTATION:"",WS_PRIVATE_YARD_TRACK_REGIONS:"1",WS_PRIVATE_TURNOUT_INSTANCES:on?"1":"",WS_PRIVATE_YARD_OCCUPANCY_BROAD:occupancy,WS_PRIVATE_YARD_OBSTACLE_BROAD:obstacleMode};
const v=await createServer({configFile:false,mode:"production",logLevel:"error",resolve:{alias:{"@dimforge/rapier3d-compat":es}},
 plugins:[{name:"pinned-original-candidate",enforce:"pre",resolveId(id,src){return id==="./districts.json"&&src?.endsWith("/cartography/active.ts")?disk:null;}}],
 server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:"true",__WS_PRIVATE_FACADES__:"true",
 ...Object.fromEntries(Object.entries(flags).map(([k,value])=>["import.meta.env.VITE_"+k,JSON.stringify(value)]))}});
try{
 const mod=n=>v.ssrLoadModule("/src/"+n+".ts"),R=(await v.ssrLoadModule(es)).default;await R.init();
 const {buildTransferSite}=await v.ssrLoadModule("/studio/forge/m02-transfer-site.ts"),{forgeTransferCivils}=await v.ssrLoadModule("/studio/forge/m02-transfer-civils.ts");
 const {privateTransferGround}=await mod("cartography/m02-transfer-ground"),{path,reserved}=await mod("land"),{waters}=await mod("cartography/water/map"),{withinWorld}=await mod("cartography/active");
 const recipe=json("studio/examples/m02/ridge-transfer.candidate.json"),pair=json("studio/examples/m02/ridge-tide-link.candidate.json");
 const donor=pair.map.runs.find(q=>q.id===recipe.source.mineLead),dep=buildTransferSite(recipe,donor,"2b89badf33f4f38dc165e7f09c6733f5a3566af595e674db9384129279876090");
 const protectedVertices=new Set([...cuts,...site.halves].flatMap(([x,z])=>[x+","+z,(x+1)+","+z,x+","+(z+1),(x+1)+","+(z+1)]));
 for(const [x,z] of site.ground)protectedVertices.add(x+","+z);
 const guard=(x,z)=>protectedVertices.has(x+","+z)||!withinWorld(x,z)||reserved(x,z,.15)||path(x,z)<3.2||!!waters.surface(x,z,10.35);
 let works,changed=0;
 const {mountM02Landscape}=await mod("cartography/m02-dual-entry");
 await mountM02Landscape(retained=>{
   works=forgeTransferCivils(dep,recipe,retained,guard);
   const patched=privateTransferGround(works,guard)(retained);
   const {a,b,c,d}=works.bounds;for(let x=a;x<=b;x++)for(let z=c;z<=d;z++)if(Math.abs(retained(x,z)-patched(x,z))>1e-7){assert(!guard(x,z));changed++;}
   assert.equal(changed,165);return patched;
 });
 assert(works);
 const {mountIsolatedTransfer}=await mod("cartography/m02-transfer-native-fixture"),{makeNativeTransferTravel}=await mod("cartography/m02-transfer-travel"),{railFrame,railHeadTopM}=await mod("cartography/rail-volume");
 const scene=new T.Scene(),world=new R.World({x:0,y:-9.81,z:0});
 const rig=mountIsolatedTransfer(scene,world,dep,recipe,works,undefined,true,true,true,false,true);
 assert(!rig.soil&&!rig.points.donor&&rig.receiverBuffer?.isEnabled()&&!rig.receiverBuffer?.isSensor());
 const drives={};for(const role of ["passenger","mine"]){
   const berth=role==="mine"?dep.contract.berths.mine.find(q=>q.zone==="platform"):dep.contract.berths.passenger[0];
   const lane=Object.values(dep.lanes).find(q=>q.run.id===berth.runId).lane;
   rig.initial(role,lane.at(berth.sM),berth.facing);drives[role]=makeNativeTransferTravel(dep,world,rig,role,berth);
 }
 world.updateSceneQueries();
 const visualMatrices=()=>{
   const entries=[],m=new T.Matrix4();
   let drawObjects=0,batchInstances=0;
   for(const x of rig.group.children){
     if(!x.isMesh||x.geometry.type!=="BoxGeometry"||Array.isArray(x.material))continue;
     x.updateMatrix();drawObjects++;
     const put=(matrix)=>entries.push(JSON.stringify([x.material.color.getHex(),x.visible,x.castShadow,x.receiveShadow,...Array.from(new Float32Array(matrix.elements))]));
     if(x.isInstancedMesh){for(let i=0;i<x.count;i++){x.getMatrixAt(i,m);put(m);batchInstances++;}}
     else put(x.matrix);
   }
   return {hash:sha(JSON.stringify(entries.sort())),entries:entries.length,drawObjects,batchInstances,regions:rig.group.userData.fixedTrackRegions??null};
 };
 const fixedDraws=visualMatrices();
 assert(fixedDraws.regions?.batched>1000&&fixedDraws.regions.batches>0&&fixedDraws.batchInstances===fixedDraws.regions.batched);
 const physical=()=>[...rig.physical].map(([handle,tag])=>{
   const c=world.getCollider(handle),s=c.shape;
   return {...tag,id:tag.id,position:{...c.translation()},rotation:{...c.rotation()},kind:c.shapeType(),enabled:c.isEnabled(),sensor:c.isSensor(),body:c.parent()?.bodyType()??null,
    half:s.halfExtents?{...s.halfExtents}:null,vertices:s.vertices?[...s.vertices]:null,indices:s.indices?[...s.indices]:null};
 });
 const count=()=>{let draws=0,tris=0,lights=0;scene.traverseVisible(n=>{if(n.isLight)lights++;if(n.isMesh){draws++;tris+=(n.geometry.index?.count??n.geometry.getAttribute("position").count)/3*(n.isInstancedMesh?n.count:1);}});return {draws,tris,lights,colliders:world.colliders.len(),bodies:world.bodies.len()};};
 const closed=count(),closedHash=sha(JSON.stringify(physical())),body=rig.travel.mine.c[0],bodyId=body.handle,pose={...body.translation()},rot={...body.rotation()};
 const visual=()=>rig.mineVisual?.view()??null;
 const closedView=visual();
 const actor=world.createCollider(R.ColliderDesc.capsule(.56,.30).setTranslation(dep.deck.center[0],dep.deck.center[1]+.86,dep.deck.center[2]));
 world.updateSceneQueries();
 const platform=dep.contract.berths.mine.find(q=>q.zone==="platform"),lane=Object.values(dep.lanes).find(q=>q.run.id===platform.runId).lane;
 const rail=lane.at(platform.sM),plate=rig.openBoarding("mine",rail,platform.facing);
 world.updateSceneQueries();
 assert.equal(body.handle,bodyId);assert.deepEqual({...body.translation()},pose);assert.deepEqual({...body.rotation()},rot);
 const open=count(),openHash=sha(JSON.stringify(physical())),bench=rig.mineBenchReadback(actor);
 assert(bench?.benchSupported&&bench.standSupported&&bench.standingClear&&bench.torsoClear);
 const openView=visual();
 const gap=plate.length;
 assert(rig.closeBoarding(new Set([actor.handle])));world.removeCollider(actor,true);world.updateSceneQueries();
 const restored=count(),restoredHash=sha(JSON.stringify(physical())),restoredView=visual();
 assert.equal(body.handle,bodyId);assert.deepEqual({...body.translation()},pose);assert.deepEqual({...body.rotation()},rot);
 assert.equal(restoredHash,closedHash);assert.equal(closed.colliders,restored.colliders);assert.equal(closed.bodies,restored.bodies);
 
 // Native wheels must be supported by the surveyed physical steel at both
 // platform bogie offsets. Model positions read separately from its scene.
 const heads=[];for(const offset of [-.78,.78])for(const side of [-1,1]){
   const f=lane.at(platform.sM+offset*platform.facing),head=rig.head(f,side);
   assert(head&&head.errorM<=.024&&head.normalY>=.92);heads.push({offset,side,...head});
 }
 // Use an actual, distant collider in this isolated native fixture; no
 // route grant or in-game player teleport. Exercise the live carrier controls.
 const witness=world.createCollider(R.ColliderDesc.cuboid(.3,.3,.3).setTranslation(1000,50,1000));
 world.updateSceneQueries();world.timestep=1/60;
 const proofs=[];
 for(const id of ["west","east"]){
   const point=rig.points[id],root=scene.getObjectByName(recipe.id+".points."+id);assert(root);
   const hashes=[];let countFrames=0,draws=0,instances=0;
   function snapshot(){
     const rows=point.rows;const expected=rows.map(r=>{r.mesh.updateMatrix();return JSON.stringify([r.mesh.material.color.getHex(),...Array.from(Float32Array.from(r.mesh.matrix.elements))]);}).sort();
     const rendered=[],m=new T.Matrix4();draws=0;instances=0;
     for(const x of root.children){if(!x.isMesh||x.geometry.type!=="BoxGeometry")continue;
       if(x.isInstancedMesh){draws++;for(let i=0;i<x.count;i++){x.getMatrixAt(i,m);rendered.push(JSON.stringify([x.material.color.getHex(),...Array.from(Float32Array.from(m.elements))]));instances++;}}
       else if(rows.some(r=>r.mesh===x)){draws++;x.updateMatrix();rendered.push(JSON.stringify([x.material.color.getHex(),...Array.from(Float32Array.from(x.matrix.elements))]));}
     }
     assert.deepEqual(rendered.sort(),expected,"visual part parity "+id);
     if(on)assert(draws<=6&&instances===rows.length);else assert(draws===rows.length&&instances===0);
     hashes.push(sha(JSON.stringify([expected,rows.map(r=>[{...r.c.translation()},{...r.c.rotation()},r.c.isEnabled(),r.c.isSensor()]),point.observe()]))); countFrames++;
   }
   const update=()=>{point.update(1/60,{s:0,v:0,arm:"brake",body:witness});world.step();world.updateSceneQueries();snapshot();};
   update();assert(point.observe().locked==="main"&&point.observe().railProved);
   for(const [target,seat] of [["west","west"],["main","main"]]){
     assert(point.nativeThrow(target));let i=0;while(point.stage!=="dock"&&i++<120)update();
     assert(i<120&&point.observe().locked===seat&&point.observe().railProved&&point.observe().occupied===false);update();
   }
   proofs.push({id,rows:point.rows.length,draws,instances,countFrames,traceHash:sha(JSON.stringify(hashes)),end:point.observe()});
 }
 world.removeCollider(witness,true);
 world.updateSceneQueries();
 // Explicit isolated native fixture: sweep original vehicle body through
 // real yard lane geometry, not an in-game movement or route authorization.
 const moving=rig.travel.mine.group[0],beforeP={...moving.translation()},beforeQ={...moving.rotation()};
 const preSweepHash=sha(JSON.stringify(physical())),sweepTrace=[];
 let positive=0,negative=0;
 const started=performance.now();
 for(const name of ["common","lead","surface","store","mineStore"]){
   const lane=dep.lanes[name].lane,km=new Set();
   for(let s=0;s<=Math.min(6,lane.lengthM);s+=.5){km.add(s);km.add(lane.lengthM-s);}
   for(const s of km){
     const f=railFrame(lane.at(s));
     for(const side of [-3,-1.5,0,1.5,3]){
       const spot=f.p.clone().addScaledVector(f.u,.7).addScaledVector(f.right,side);
       moving.setTranslation(spot,true);moving.setRotation(f.q,true);moving.setNextKinematicTranslation(spot);moving.setNextKinematicRotation(f.q);
       world.propagateModifiedBodyPositionsToColliders();world.updateSceneQueries();
       const row=[name,s,side];
       for(const id of ["west","east"]){const x=rig.feedback(id);row.push(x.occupied);if(x.occupied.length)positive++;else negative++;}
       sweepTrace.push(row);
     }
   }
 }
 moving.setTranslation(beforeP,true);moving.setRotation(beforeQ,true);moving.setNextKinematicTranslation(beforeP);moving.setNextKinematicRotation(beforeQ);
 world.propagateModifiedBodyPositionsToColliders();world.updateSceneQueries();
 assert.equal(sha(JSON.stringify(physical())),preSweepHash,"restore exact physical snapshot after isolated synthetic poses");
 assert(positive>0&&negative>0);
 const stats=rig.occupancyBroadReadOnly?.()??null;
 if(occupancy==="audit")assert(stats.shadowRejects>0&&stats.shadowPositive>0&&stats.shadowRejects===stats.broadRejects);
 if(occupancy==="1")assert(stats.broadRejects>0&&stats.fineTests>0);
 const sweep={scope:"native fixture moved original vehicle body through sampled real lane locations; no gameplay or route grant",cases:sweepTrace.length,positive,negative,traceHash:sha(JSON.stringify(sweepTrace)),preSweepHash,postSweepHash:sha(JSON.stringify(physical())),ms:performance.now()-started,stats};

 const {bindNativeTransferDesk}=await mod("cartography/m02-transfer-desk");
 const desk=bindNativeTransferDesk(dep,rig,world,drives,{observePlayer:()=>({on:null,safePlatform:true}),observeShaft:()=>({valid:false,landedUpper:false,aligned:false,pin:false,deckFree:false,authorisedVehicle:null})});
 const deskBefore=sha(JSON.stringify(physical())),obsTrace=[];let occupiedCases=0,freeCases=0;
 const test=(tag,at)=>{const q=desk.snapshot(0);const row=[tag,at,q.obstacle,q.points,q.vehicles,q.occupied];if(Object.values(q.obstacle).some(Boolean))occupiedCases++;else freeCases++;obsTrace.push(row);return q;};
 const start=performance.now();
 test("baseline",[]);
 const obstacle=world.createCollider(R.ColliderDesc.cuboid(.11,.32,.17).setTranslation(1000,1000,1000));
 world.updateSceneQueries();test("far", [1000,1000,1000]);
 for(const label of ["lead","common","surface","mineStore","store"]){
   const lane=dep.lanes[label].lane;
   for(let i=0;i<=12;i++){
     const s=lane.lengthM*i/12,f=railFrame(lane.at(s));
     for(const side of [-1.8,0,1.8]){
       const p=f.p.clone().addScaledVector(f.u,1.03).addScaledVector(f.right,side);
       obstacle.setTranslation(p);obstacle.setRotation(f.q);world.updateSceneQueries();
       test(label,[s,side]);
     }
   }
 }
 // The same enabled sensor/disabled body must not report unknown intrusion.
 obstacle.setSensor(true);world.updateSceneQueries();test("sensor",[]);
 obstacle.setSensor(false);obstacle.setEnabled(false);world.updateSceneQueries();test("disabled",[]);
 world.removeCollider(obstacle,true);world.updateSceneQueries();test("restored",[]);
 assert.equal(sha(JSON.stringify(physical())),deskBefore);
 assert(occupiedCases>0&&freeCases>0);
 const obstacleStats=desk.obstacleBroadReadOnly?.()??null;
 if(obstacleMode==="audit")assert(obstacleStats.shadowRejects===obstacleStats.broadRejected&&obstacleStats.shadowRejects>0&&obstacleStats.shadowHits>0);
 if(obstacleMode==="1")assert(obstacleStats.broadRejected>0&&obstacleStats.fineTests>0);
 const deskSweep={scope:"fixture synthetic unknown physical collider, five real lanes with center and lateral offsets, sensor, disabled, and far controls; actual desk snapshot, not gameplay",cases:obsTrace.length,occupiedCases,freeCases,traceHash:sha(JSON.stringify(obsTrace)),restoredHash:deskBefore,ms:performance.now()-start,stats:obstacleStats};
 
 write(out,JSON.stringify({status:"PASS_NATIVE_R10_OBSTACLE_SCOPE_ONLY",on,occupancy,obstacleMode,sweep,deskSweep,proofs,scope:"Exact retained field and yard civil recipe, native isolated closed-receiver rig; no browser, full shaft, or public routing",
  fixedDraws,changed,closed,open,restored,closedHash,openHash,restoredHash,bodyPose:pose,bodyRotation:rot,plateLengthM:gap,bench,heads,closedView,openView,restoredView,receiver:{closed:!rig.points.donor,enabled:rig.receiverBuffer.isEnabled(),sensor:rig.receiverBuffer.isSensor()},android:"NOT RUN"},null,2)+"\n",{flag:"wx"});
 console.log("PASS",on,closedHash,openHash,restoredHash,closed,open,restored);
}finally{await v.close();}
