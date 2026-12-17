/** Show the difference between the ordinary early-brake band and an exact
 * closed-candidate berth. Both retain the same real track and controls. */
import assert from "node:assert/strict";
import {createServer} from "vite";
import {createRequire} from "node:module";
import {readFileSync as read} from "node:fs";
import {dirname,join} from "node:path";
import * as T from "three";
const found=JSON.parse(read("studio/examples/m02/ridge-link.candidate.json"));
const entry=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const v=await createServer({configFile:false,logLevel:"error",appType:"custom",resolve:{alias:{"@dimforge/rapier3d-compat":entry}},
 server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const m=n=>v.ssrLoadModule("/src/cartography/"+n+".ts");
 const [{compileFixedRailLane},{mountRailTrack},{createRailCart},{mountMeasuredRunningHeads},{railFrame},{guardReturnProbe}] =
   await Promise.all(["rail-line","rail-fixed-track","rail-cart","m02-measured-heads","rail-volume","m02-return-seam"].map(m));
 const R=(await v.ssrLoadModule(entry)).default;await R.init();
 const lane=compileFixedRailLane("main",found.map.runs[0].edges.slice(-2),.16,6,0),home=lane.lengthM-3.6;
 assert(Math.abs(home-13.035892775125747)<1e-8);
 const scene=new T.Scene(),world=new R.World({x:0,y:-9.81,z:0}),actual=[];
 const line={schema:"windstars.rail.gameplay.v1",id:"m02.ridge-link.native-berth-comparison",gaugeM:1.06,maxGrade:.16,
  homeM:home,switchM:lane.lengthM,routes:{main:lane,siding:lane}};
 mountRailTrack(line,[],()=>false,true,null,p=>{if(p.kind!=="support")actual.push(p)},scene);
 const heads=mountMeasuredRunningHeads(world,line,actual),stock=new R.Cuboid(1.70,1.104,1.145);
 const frame=s=>{const x=railFrame(lane.at(s));return {p:x.p.clone().addScaledVector(x.u,1.456),q:x.q};};
 const move=(a,b)=>{const p=frame(a),q=frame(b);
   return world.castShape(p.p,p.q,q.p.clone().sub(p.p),stock,.022,1,true)||world.intersectionWithShape(q.p,q.q,stock);};
 const install=(s,name)=>{
   const x=railFrame(lane.at(s)),p=x.p.clone().addScaledVector(x.u,.84);
   const shape=new T.Mesh(new T.BoxGeometry(.28,1.24,1.71),new T.MeshLambertMaterial({color:0xb05b36}));
   shape.name=name;shape.position.copy(p);shape.quaternion.copy(x.q);scene.add(shape);
   const body=world.createCollider(R.ColliderDesc.cuboid(.14,.62,.855).setTranslation(p.x,p.y,p.z).setRotation(x.q));
   world.updateSceneQueries();return body;
 };
 const cap=install(.32,"m02.original-saddle-local-protected-cap"),verifyCap=move(3,.91);
 assert.equal(verifyCap?.collider?.handle,cap.handle);
 const out=[];
 for(const reverseContinuous of [false,true]){
  let probes=0;
  const runner=createRailCart(line,(a,b)=>{
   probes++;
   if(move(a,b))return {freeM:0,blockerId:"exact-physical-envelope"};
   return heads.supports(b)?{freeM:Math.abs(a-b),blockerId:null}:{freeM:0,blockerId:"actual-head-missing"};
  },{startM:home+2.6,fixedLane:"main",reverseContinuous,endContinuous:true,localReverse:{minimum:()=>home,maxMps:1.25}});
  assert(runner.input("reverse")&&runner.input("power"));let k=0;
  for(k=0;k<6000;k++){
   runner.step(1/60);const q=runner.view();if(q.v===0&&q.s<home+.03)break;
  }
  const stop=runner.view(),offset=Math.abs(stop.s-home);
  assert.equal(stop.v,0);assert.equal(stop.blockedBy,null);
  if(reverseContinuous)assert(offset<.0000001);else assert(offset>=.020&&offset<=.024);
  out.push({reverseContinuous,probes,steps:k+1,offsetM:offset,stoppedAt:stop.s});
 }
 const block=install(home-.03,"m02.intertie.no-admission-at-assigned-berth");
 const test=move(home+2.1,home+1.2);assert.equal(test?.collider?.handle,block.handle);
 const occupied=guardReturnProbe({boundaryM:home,vehicleId:"m02.intertie.station-cart",tick:()=>1,
  read:()=>({tick:1,vehicleId:"m02.intertie.station-cart",receiverInstalled:true,headsProved:true,clearanceProved:true,
     lockProved:true,direction:-1,occupiedBy:"m02.intertie.foreign-cart"}),forward:()=>({freeM:4,blockerId:null})});
 const denied=occupied(home+2.2,home-.1,"main");
 assert.equal(denied.blockerId,"m02.return.uncommissioned-or-unlocked-seam");
 assert(denied.freeM<=.5+1e-6);
 world.removeCollider(block,false);world.updateSceneQueries();assert(!move(home+2.1,home+1.2));
 world.free();console.log(JSON.stringify({originalSouthSaddleBerthM:home,comparison:out,
    negatives:{physicalCapContact:verifyCap.time_of_impact,poisonedBerthContact:test.time_of_impact,foreignOccupancyDenied:denied},
    realCarHullHalfMetres:[1.70,1.104,1.145],onlyNativeLocalBerth:true,android:"NOT RUN"}));
}finally{await v.close();}
