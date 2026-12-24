// One tiny Rapier 0.17.3 negative-control test. Use the original local
// index, real query bounds and the candidate's exact self-exclusion branch.
// No map, camera, driver, interlock or player-state mock is accepted as FPS.
import fs from "node:fs";
import assert from "node:assert/strict";
import {resolve} from "node:path";
import {createServer} from "vite";
const base=resolve("checks/p0/work/30-civil/probe/source"),stage=resolve("checks/p0/work/32-query");
const es=fs.realpathSync("node_modules/@dimforge/rapier3d-compat/rapier.es.js").replaceAll("\\","/");
const code=fs.readFileSync(resolve(stage,"runtime/src/cartography/m02-world-ride.ts"),"utf8");
const helper=code.slice(code.indexOf("  const useStationSelf="),code.indexOf("  function stationFoot("));
assert(helper.includes("const stationSelf="));
const flags={PRIVATE_P0_STATION_SELF:"1",PRIVATE_P0_LOCAL_INDEX:"1",M02_UNIFIED:"1",ANDROID_RAIL_PREVIEW:""};
const server=await createServer({configFile:false,root:base,cacheDir:resolve(stage,"guards-cache"),mode:"production",
 server:{middlewareMode:true,hmr:false,watch:null},logLevel:"error",resolve:{alias:{"@dimforge/rapier3d-compat":es}},
 define:Object.fromEntries(Object.entries(flags).map(([k,v])=>["import.meta.env.VITE_WS_"+k,JSON.stringify(v)])),
 optimizeDeps:{noDiscovery:true,include:[]},plugins:[{name:"test-public-helpers",enforce:"pre",transform(x,id){
  if(id.endsWith("/world/sealed-cells.ts"))return x.slice(x.indexOf("type V="),x.indexOf("export const useSealedCells"))+"\nexport {queryBounds};";
  if(id.endsWith("/world/local-index.ts"))return x+"\nexport function expose(phys:any,shaft:boolean,spec:any){"+helper+"\nreturn stationSelf;}";
 }}]});
try{
 const R=(await server.ssrLoadModule(es)).default;await R.init();assert.equal(R.version(),"0.17.3");
 const {installLocalIndex,expose}=await server.ssrLoadModule("/src/world/local-index.ts");
 const {queryBounds}=await server.ssrLoadModule("/src/world/sealed-cells.ts");
 function check(on){
 const w=new R.World({x:0,y:0,z:0});w.timestep=1/60;
 const body=(x,y)=>w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(x,y,0));
 const actor=body(0,.86),cart=body(5,.86),C=R.ColliderDesc,floor=w.createCollider(C.cuboid(2,.1,2).setTranslation(0,-.1,0));
 const capsule=w.createCollider(C.capsule(.56,.30),actor),block=w.createCollider(C.cuboid(.16,.40,.38),cart);
 const w32={},phys={world:w,capsule,controller:w.createCharacterController(.012)};
 const self=expose(phys,true,{id:"m02.tide-ledge"}),owned=new Set([floor.handle]);
 assert.equal(self(owned),capsule);assert.equal(self(new Set([capsule.handle])),undefined);
 assert.equal(self(undefined),undefined);assert.equal(expose(phys,false,{id:"m02.tide-ledge"})(owned),undefined);
 assert.equal(expose(phys,true,{id:"other"})(owned),undefined);
 w.step();installLocalIndex(phys,w32,[{c:capsule,radius:.86},{c:block,radius:.65}],()=>true,queryBounds);
 const read=()=>w32.__p0LocalRead(),skip=()=>on?self(owned):undefined;
 const free=()=>w.intersectionWithShape({x:0,y:.907,z:0},{x:0,y:0,z:0,w:1},new R.Capsule(.545,.287),undefined,undefined,skip(),undefined,
   c=>c.handle!==capsule.handle&&!c.isSensor()&&c.isEnabled());
 const under=()=>w.castRayAndGetNormal(new R.Ray({x:0,y:.35,z:0},{x:0,y:-1,z:0}),.72,true,undefined,undefined,skip(),undefined,c=>owned.has(c.handle));
 actor.setNextKinematicTranslation({x:.07,y:.86,z:0});w.step();assert.equal(under()?.collider,floor);assert.equal(free(),null);
 const first=read();assert.equal(first.demand,on?0:1);
 cart.setNextKinematicTranslation({x:0,y:.86,z:0});w.step();
 assert.equal(free(),block);const obstacle=read();assert.equal(obstacle.demand,first.demand+1);
 cart.setNextKinematicTranslation({x:5,y:.86,z:0});w.step();assert.equal(free(),null);
 floor.setEnabled(false);assert.equal(under(),null);
 floor.setEnabled(true);assert.equal(under()?.collider,floor);
 const last=read();assert.equal(last.why.mutation,2);
 w.free();return {on,selfMoveRebuild:first.demand,blockerRebuild:obstacle.demand-first.demand,mutation:last.why.mutation,
   changedBlocker:true,clearAfterDeparture:true,reEnabledSupport:true,ownerConflictFallback:true,otherServiceFallback:true};
 }
 const result={status:"PASS",scope:"isolated native guard, no railway service",version:R.version(),base:check(false),candidate:check(true)};
 fs.writeFileSync(resolve(stage,"guards.json"),JSON.stringify(result,null,2)+"\n",{flag:"wx"});console.log(result);
}finally{await server.close()}
