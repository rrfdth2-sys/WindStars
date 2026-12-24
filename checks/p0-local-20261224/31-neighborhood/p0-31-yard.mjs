// Isolated native replay of the real combined terrain mount. Only the two
// already pinned JSON inputs may be read by the game's loader.
import * as T from "three";
import assert from "node:assert/strict";
import {createServer} from "vite";
import {writeFileSync,readFileSync,realpathSync} from "node:fs";
import {resolve} from "node:path";
import {createHash} from "node:crypto";
import {shaftCivilSHA} from "../tools/m02-shaft-pin.mjs";
const sha=b=>createHash("sha256").update(b).digest("hex");
const district=resolve("../../../../../../../inputs/field-habitat-v1/districts.json").replaceAll("\\","/");
const old=process.env.NODE_ENV,fetch0=globalThis.fetch;
const sources=new Map([["./v01f/return-closed.json","return.json"],["./v01f/ridge-tide-site.json","shaft.json"]]);
const read=name=>readFileSync(resolve("../../../../../../../inputs",name));
const pins={field:sha(readFileSync(district)),shaft:sha(read("shaft.json")),closed:sha(read("return.json"))};
assert.equal(pins.field,"5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4");
assert.equal(pins.shaft,shaftCivilSHA);
assert.equal(pins.closed,"33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868");
process.env.NODE_ENV="production";
globalThis.location=new URL("https://appassets.androidplatform.net/index.html");
// art.ts creates a decorative texture on import. This native run does
// not render the gradient or atlas symbols. The Web entry tests both
// with the actual browser. No test shim is used for terrain or physics.
globalThis.Path2D=class {moveTo(){} lineTo(){} closePath(){}};
class Ui extends EventTarget {
  dataset={};style={};classList={add(){},remove(){},toggle(){}};
  getContext(type){
    assert.equal(type,"2d");
    return {createRadialGradient:()=>({addColorStop(){}}),fillRect(){}};
  }
}
const nodes=new Map();
globalThis.document=Object.assign(new Ui(),{
  createElement(){return new Ui();},body:new Ui(),getElementById(k){
    if(!nodes.has(k))nodes.set(k,new Ui());
    return nodes.get(k);
  }
});
globalThis.window=new EventTarget();
globalThis.fetch=async (name,options)=>{
  assert(sources.has(name)&&options.redirect==="error"&&options.mode==="same-origin");
  return new Response(read(sources.get(name)),{status:200});
};
async function test(on) {
  const es=realpathSync("../../../../../node_modules/@dimforge/rapier3d-compat/rapier.es.js").replaceAll("\\","/");
  const flags={M02_UNIFIED:1,M02_UNIFIED_YARD:1,M02_WORLD:1,M02_DUAL:1,M02_THROUGH:1,U01_JOINT:1,
    U01_G:1,U01_REGIONAL:1,U01_NORTH:1,U01_SIGHT:1,U01_V2_COPY:1,U01_G_MANUAL_LIFT:1,U01_G_S43:1,
    U01_RETURN_MOUTH_PILOT:"lap",U01_RETURN_COLD:pins.closed,M02_SHAFT_PIN:pins.shaft,
    PRIVATE_P0_FORGE_CIVIL:1,PRIVATE_P0_NEAR:on?"1":"",PRIVATE_P0_YARD_SAMPLES:1,PRIVATE_P0_GROUND_PAGES:1,PRIVATE_P0_GROUND_COVER:1,PRIVATE_FORGE_VISUAL_TILES:1,ANDROID_RAIL_PREVIEW:"",RECOVERY_SEALED_FORGE:1};
  const v=await createServer({configFile:false,mode:"production",logLevel:"error",
    cacheDir:resolve("checks/p0/work/line-ssr"),resolve:{alias:{"@dimforge/rapier3d-compat":es}},
    optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,hmr:false,watch:null},
    define:{__WS_PRIVATE_CREEK__:"true",__WS_PRIVATE_FACADES__:"true",
      ...Object.fromEntries(Object.entries(flags).map(([k,f])=>["import.meta.env.VITE_WS_"+k,JSON.stringify(String(f))]))},
    plugins:[{name:"inspect-original-build",enforce:"pre",transform(code,id){
      if(!id.replaceAll("\\","/").endsWith("/src/cartography/m02-unified-yard.local.ts"))return;
      const needle="works=result;return patched;";
      assert.equal(code.split(needle).length,2);return code.replace(needle,"globalThis.__yard={site,recipe,works:result};"+needle);
    }},{name:"pinned-district",enforce:"pre",resolveId(id,src){
      return id==="./districts.json"&&src?.endsWith("/cartography/active.ts")?district:null;
    }}]});
  try{
    const R=(await v.ssrLoadModule(es)).default;
    await R.init();assert.equal(R.version(),"0.17.3");
    const {Physics}=await v.ssrLoadModule("/src/physics.ts");
    const land=await v.ssrLoadModule("/src/land.ts");
    const mount=await v.ssrLoadModule("/src/cartography/m02-dual-entry.ts");
    await mount.mountM02Landscape();
    land.beginGroundPages();
    const {site:dep,works,recipe}=globalThis.__yard;
 const {mountIsolatedTransfer}=await (async s=>v.ssrLoadModule("/src/"+s+".ts"))("cartography/m02-transfer-native-fixture"),{makeNativeTransferTravel}=await (async s=>v.ssrLoadModule("/src/"+s+".ts"))("cartography/m02-transfer-travel"),{railFrame,railHeadTopM}=await (async s=>v.ssrLoadModule("/src/"+s+".ts"))("cartography/rail-volume");
 const scene=new T.Scene(),world=new R.World({x:0,y:-9.81,z:0});
 const rig=mountIsolatedTransfer(scene,world,dep,recipe,works,undefined,true,true,true,false,true);
 assert(!rig.soil&&!rig.points.donor&&rig.receiverBuffer?.isEnabled()&&!rig.receiverBuffer?.isSensor());
 for(const role of ["passenger","mine"]){
   const berth=role==="mine"?dep.contract.berths.mine.find(q=>q.zone==="platform"):dep.contract.berths.passenger[0];
   const lane=Object.values(dep.lanes).find(q=>q.run.id===berth.runId).lane;
   rig.initial(role,lane.at(berth.sM),berth.facing);makeNativeTransferTravel(dep,world,rig,role,berth);
 }
 world.updateSceneQueries();
 const track={};for(const tag of rig.physical.values())track[tag.group]=(track[tag.group]??0)+1;
 const visualIds=[];rig.group.traverse(n=>{if(n.isMesh)visualIds.push([n.name,n.position.toArray(),n.quaternion.toArray(),n.scale.toArray(),n.material.color?.getHex()])});
 const visualHash=sha(JSON.stringify(visualIds));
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

 const protection=()=>{assert(!rig.points.donor && rig.receiverBuffer.isEnabled()&&!rig.receiverBuffer.isSensor());};
 const steel=[];
 for(const row of rig.outer){
   const n=Math.ceil(row.lengthM/.21);
   for(let i=0;i<n;i++)for(const side of [-1,1]){
    const x=rig.head(row.at(row.lengthM*(i+.5)/n),side);
    steel.push(!!x&&x.errorM<=.024&&x.normalY>=.92);
   }
 }
 // Before the first fixed tick the driver has no witness. The original
 // carrier must refuse a throw. Establish it through normal travel update.
 assert.equal(rig.request("west","store"),false);
 rig.fixed(1/60);protection();
 const points=[];
 for(const name of ["west","east"]){
  const a=rig.feedback(name);protection();
  assert(a.valid&&a.set==="through"&&a.pin===a.set&&a.runningHeadProved);
  const changed=rig.request(name,"store");assert.equal(changed,!a.occupied.length);
  if(changed){
   for(let i=0;i<58;i++){rig.fixed(1/60);protection()}
   const b=rig.feedback(name);
   assert(b.set==="store"&&b.pin===b.set&&b.runningHeadProved&&!b.moving);
   assert(rig.request(name,"through"));
   for(let i=0;i<58;i++){rig.fixed(1/60);protection()}
  }
  const last=rig.feedback(name);assert(last.set==="through"&&last.pin===last.set&&last.runningHeadProved);
  points.push({name,changed,locked:last.pin,occupied:a.occupied.length,rail:last.runningHeadProved});
 }
 world.free();
 return {on,track,visualHash,closed,open,restored,closedHash,restoredHash,plateLengthM:gap,heads,
   steel:{tests:steel.length,misses:steel.flatMap((ok,i)=>ok?[]:[i])},
   points,receiverGuard:true,mineBench:true};
 }finally{await v.close()}
}
try{
 const a=await test(false),b=await test(true);
 assert.equal(a.visualHash,b.visualHash);assert.deepEqual(a.steel,b.steel);assert.deepEqual(a.points,b.points);
 assert.equal(a.closed.bodies,b.closed.bodies);assert(b.closed.colliders<a.closed.colliders);
 for(const key in a.track)if(!["bed","steel","tie"].includes(key))assert.equal(a.track[key],b.track[key]);
 const report={status:"PASS",scope:"Rapier 0.17.3 isolated real surveyed yard and two parked cars only. Receiver shut. No route, no device FPS.",pins,a,b};
 writeFileSync("checks/p0/31-yard.json",JSON.stringify(report,null,2)+"\n",{flag:"wx"});
 console.log(report.status,a.track,b.track,b.steel,b.points);
}finally{globalThis.fetch=fetch0;for(const k of ["document","Path2D","window","location","__yard"])delete globalThis[k];
 if(old===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=old}
