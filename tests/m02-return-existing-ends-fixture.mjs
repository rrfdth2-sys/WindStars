/** Private closed endpoint preflight. Actual game installers and Rapier
 * colliders coexist. No operator, public line, loading, lift trip or lap. */
import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {dirname,join} from "node:path";
import {createRequire} from "node:module";
import {createServer} from "vite";
import * as T from "three";
const es=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const e=Object.fromEntries(Object.entries({
 WS_U01_JADE_BANK_NEXT:"1",WS_U01_JADE_BANK_WITHHOLD:"1",
 WS_U01_G_S43:"1",WS_U01_S43_NEXT:"1",WS_U01_S43_NEXT_WITHHOLD:"1",WS_U01_S43_FRONT:"bridge3",
}).map(([k,v])=>["import.meta.env.VITE_"+k,JSON.stringify(v)]));
e.__WS_PRIVATE_CREEK__="false";e.__WS_PRIVATE_FACADES__="false";
const field=read(process.argv[3]);
assert.equal(createHash("sha256").update(field).digest("hex"),"5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4");
const districts=JSON.parse(field);
globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts,id:"creekwind",start:districts.find(p=>p.id==="creekwind").start})};
const vite=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},resolve:{alias:{"@dimforge/rapier3d-compat":es}},
 optimizeDeps:{noDiscovery:true,include:[]},define:e});
const J=name=>JSON.parse(read(new URL("../studio/examples/m02/"+name+".json",import.meta.url)));
const topology=read(process.argv[2]);
assert.equal(createHash("sha256").update(topology).digest("hex"),"9a028c43ff9e5bbb08255b1dd4fb92ec993ae460af4f61c3a0695b6c4822c550");
const topo=JSON.parse(topology);
assert.equal(topo.schema,"windstars.m02.full-return-topology-audit.v1");
assert.equal(topo.joints.length,29);assert.ok(Math.abs(topo.lengthM-482.17938632932174)<1e-7);
assert.equal(topo.authority.realGlobalClosedLoopCount,0);
assert.equal(topo.endpoints.jade.releases,false);assert.equal(topo.endpoints.eastGrassland.releases,false);
try{
 const R=(await vite.ssrLoadModule(es)).default;await R.init();
 const {compileFixedRailLane}=await vite.ssrLoadModule("/src/cartography/rail-line.ts"),
 {mountRailTrack}=await vite.ssrLoadModule("/src/cartography/rail-fixed-track.ts"),
 {mountJadeBankExtension}=await vite.ssrLoadModule("/src/cartography/m02-jade-bank-native-extension.ts"),
 {mountS43InG}=await vite.ssrLoadModule("/src/cartography/m02-s43-install.ts"),
 {mountM02LoadedLiftDevice}=await vite.ssrLoadModule("/src/cartography/m02-loaded-lift-device.ts"),
 {railFrame}=await vite.ssrLoadModule("/src/cartography/rail-volume.ts");
 const scene=new T.Scene(),world=new R.World({x:0,y:-9.81,z:0}),canvas={dataset:{}};
 const raw=J("jade-west-return.geometry").map.runs[0],meadow=J("creekwind-south.route").map.runs[0];
 const oldJade=compileFixedRailLane("main",raw.edges.slice().reverse().map(e=>({...e,points:e.points.slice().reverse()})),.16,6,0);
 const oldMeadow=compileFixedRailLane("main",meadow.edges,.16,6,0),jadeSteel=[];
 mountRailTrack({id:raw.id,gaugeM:1.06,routes:{main:oldJade,siding:oldJade}},[],()=>false,true,null,p=>jadeSteel.push(p),scene);
 const jade=mountJadeBankExtension(world,scene,oldJade,jadeSteel);
 assert.deepEqual(oldJade.at(0).position,topo.endpoints.jade.expected);
 assert.equal(jade.admitted,false);assert.equal(jade.oldTerminalRetained,true);
 assert(jade.reads.every(q=>q.proved&&q.checks===16));
 assert(jade.stop.isValid()&&jade.stop.isEnabled()&&!jade.stop.isSensor());
 const oldEnd=railFrame(oldJade.at(.9));
 const hitJade=world.castRay(new R.Ray(oldEnd.p.clone().addScaledVector(oldEnd.u,.65),oldEnd.f.clone().negate()),
   1.4,true,undefined,undefined,undefined,undefined,c=>c.handle===jade.stop.handle);
 assert(hitJade?.collider.handle===jade.stop.handle,"actual old Jade buffer is still a solid positive ray");
 const east=mountS43InG({world,scene,stock:oldMeadow,old:oldMeadow,offsetM:0,vehicleId:"m02.commission.cart",canvas});
 assert.equal(east.extended,false);
 const stockStop=world.getCollider(east.endBuffer);
 assert(stockStop.isValid()&&stockStop.isEnabled()&&!stockStop.isSensor());
 assert.equal(east.obstacleName(stockStop),"m02.s43.old-closed-stop");
 const f=railFrame(oldMeadow.at(east.joinM-3.4));
 // This is an inert component witness for the occupied safety envelope, not
 // a driver pose or a simulated route continuation.
 const inert=world.createCollider(R.ColliderDesc.cuboid(.1,.3,.1).setTranslation(f.p.x,f.p.y+.45,f.p.z));
 world.updateSceneQueries();east.update(1/60,{s:east.joinM-3.4,v:0,arm:"brake",body:inert});
 const north=JSON.parse(canvas.dataset.m02S43Next),selector=JSON.parse(canvas.dataset.m02S43);
 assert.equal(north.admitted,false);assert.equal(north.oldStopRetained,true);
 assert(north.proof.every(x=>x.proved&&x.checks===16),"actual dry steel must be seen across original receiver before any issue of authority");
 assert.equal(selector.read.locked,"main");assert.equal(selector.read.railProved,true);
 const expectedS43=J("jade-s43-return-foothill-next.candidate").geometry.sockets[0];
 assert.deepEqual(expectedS43.position,topo.endpoints.eastGrassland.expected);
 const k=J("meadow-jade-lift.geometry").lift,base=new T.Group();scene.add(base);
 const lift=mountM02LoadedLiftDevice(base,world,{id:"m02.lift.meadow-jade.engineering",measuredRiseM:k.verticalTravelM,deckLengthM:k.alternativeMovingDeck.lengthM,
  deckWidthM:k.alternativeMovingDeck.widthM,sweptHeadroomM:2.8,maxSpeedMps:1.2,accelerationMps2:.65,emergencyDecelMps2:1.05},{
  center:[k.axisXZ[0],k.lowerOutsidePort[1],k.axisXZ[1]],forward:[1,0,0],
  low:{position:k.lowerOutsidePort,tangent:[1,0,0],gaugeM:k.gaugeM},high:{position:k.upperOutsidePort,tangent:[1,0,0],gaugeM:k.gaugeM}});
 assert.equal(k.verticalTravelM,19.73);
 assert(lift.fixtures().aligned[0]);
 assert.equal(lift.permitted("high"),null);
 world.updateSceneQueries();
 console.log(JSON.stringify({result:"PASS closed native actual-mouth installers only; no same-car authority/occupied production yet",
  topologySHA256:createHash("sha256").update(topology).digest("hex"),topologyM:topo.lengthM,
  oldJade:{xyz:oldJade.at(0).position,solid:hitJade.timeOfImpact,nativeHeads:jade.reads,admitted:jade.admitted},
  oldS43:{xyz:expectedS43.position,nativeHeads:north.proof,lock:selector.read.locked,originalStop:east.obstacleName(stockStop),admitted:east.extended},
  lift:{travelM:k.verticalTravelM,realLanding:lift.fixtures().aligned,unwitnessedHighRefused:true,owner:"none"},
  publicGrant:false,occupied:false,actualWorldCutApplied:false,laps:0},null,2));
 world.free();
}finally{await vite.close();}
