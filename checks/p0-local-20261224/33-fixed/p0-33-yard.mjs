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
    PRIVATE_P0_FORGE_CIVIL:1,PRIVATE_P0_DOCK_SWEEP:1,PRIVATE_P0_DOCK_LEAVES:1,PRIVATE_P0_LOCAL_INDEX:1,PRIVATE_P0_STATION_SELF:1,PRIVATE_P0_FIXED33:1,PRIVATE_P0_YARD_SAMPLES:1,PRIVATE_P0_GROUND_PAGES:1,PRIVATE_P0_GROUND_COVER:1,PRIVATE_FORGE_VISUAL_TILES:1,ANDROID_RAIL_PREVIEW:"",RECOVERY_SEALED_FORGE:1};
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
 const scene=new T.Scene(),phys=new Physics(),world=phys.world;
 const rig=mountIsolatedTransfer(scene,world,dep,recipe,works,undefined,true,true,true,false,true);
 assert(!rig.soil&&!rig.points.donor&&rig.receiverBuffer?.isEnabled()&&!rig.receiverBuffer?.isSensor());
 for(const role of ["passenger","mine"]){
   const berth=role==="mine"?dep.contract.berths.mine.find(q=>q.zone==="platform"):dep.contract.berths.passenger[0];
   const lane=Object.values(dep.lanes).find(q=>q.run.id===berth.runId).lane;
   rig.initial(role,lane.at(berth.sM),berth.facing);makeNativeTransferTravel(dep,world,rig,role,berth);
 }
 world.updateSceneQueries();
 const {dockSweep}=await v.ssrLoadModule("/src/world/dock-sweep.ts");
 const {installLocalIndex,dockPoseStamp}=await v.ssrLoadModule("/src/world/local-index.ts");
 const {createSolverRegions}=await v.ssrLoadModule("/src/world/solver-regions.ts");
 const {t32}=await v.ssrLoadModule("/src/world/p0-clock.ts");
 const moving=[],radii=new Map(),canvas={};
 world.forEachRigidBody(b=>{
  if(b.isFixed())return;
  const r={count:b.numColliders(),radius:0};
  for(let i=0;i<r.count;i++){
    const c=b.collider(i),h=c.shape.halfExtents;
    const radius=h?Math.hypot(h.x,h.y,h.z):.86;
    r.radius=Math.max(r.radius,radius);moving.push({c,radius});
  }
  radii.set(b.handle,r);
 });
 const regions=createSolverRegions(world,canvas,new Map()),dock=dockSweep(world,canvas,radii);
 installLocalIndex(phys,canvas,moving,()=>true,()=>null,regions,dock.still);
 const protection=()=>assert(!rig.points.donor&&rig.receiverBuffer.isEnabled()&&!rig.receiverBuffer.isSensor());
 assert(!rig.request("west","store"));rig.fixed(1/60);protection();
 const roster=dock.still.size;const stamp=dockPoseStamp(world);assert(stamp);
 const probe=rig.points.west,arm=probe.rows[17].c;
 const count=()=>t32.poseAvoided??0;
 const first=rig.feedback("west");assert(first.runningHeadProved&&first.pin==="through");
 const prev=count(),duplicate=rig.feedback("west");assert.deepEqual(duplicate,first);
 const hits=count()-prev;assert.equal(hits,1);
 const rev=stamp.revision;rig.fixed(1/60);assert(stamp.revision>rev);
 const seen=count();rig.feedback("west");assert.equal(count(),seen);
 // Point pins and every supporting ray must still be live on a repeat.
 const pin=probe.pin,p0=pin.translation();
 pin.setTranslation({...p0,y:p0.y+.08});
 assert.equal(rig.feedback("west").pin,null);pin.setTranslation(p0);
 assert.equal(rig.feedback("west").pin,"through");
 const p=arm.translation();rig.feedback("west");
 arm.setTranslation({...p,y:p.y+.08});
 const stale=rig.feedback("west");assert(!stale.set&&!stale.pin&&!stale.runningHeadProved);
 arm.setTranslation(p);world.updateSceneQueries();
 assert.equal(rig.feedback("west").set,"through");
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

 const evidence={status:"PASS",scope:"Original isolated silver-ridge yard; no public route. Solver region masking not armed in fixture.",
  version:R.version(),pins,hits,stepInvalidation:true,pinLoss:true,bladeDisplacement:true,initialLeafCount:roster,
  bladesRevoked:canvas.__p0DockSweepRead().revoked,points,receiver:true};
 world.free();return evidence;
 }finally{await v.close()}
}
try{
 const result=await test(true);writeFileSync("checks/p0/33-yard.json",JSON.stringify(result,null,2)+"\n",{flag:"wx"});console.log(result);
}finally{globalThis.fetch=fetch0;for(const k of ["document","Path2D","window","location","__yard"])delete globalThis[k];
 if(old===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=old}
