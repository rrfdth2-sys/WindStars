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
    PRIVATE_P0_FORGE_CIVIL:1,PRIVATE_P0_DOCK_SWEEP:1,PRIVATE_P0_DOCK_LEAVES:1,PRIVATE_P0_LOCAL_INDEX:1,PRIVATE_P0_STATION_SELF:1,PRIVATE_P0_YARD_SAMPLES:1,PRIVATE_P0_GROUND_PAGES:1,PRIVATE_P0_GROUND_COVER:1,PRIVATE_FORGE_VISUAL_TILES:1,ANDROID_RAIL_PREVIEW:"",RECOVERY_SEALED_FORGE:1};
  const v=await createServer({configFile:false,mode:"production",logLevel:"error",
    cacheDir:resolve("../yard-ssr"),resolve:{alias:{"@dimforge/rapier3d-compat":es}},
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

 const both=['west','east'].flatMap(key=>rig.points[key].rows);
 const pairs=both.map(({body,c})=>[body.handle,c.handle]);assert.equal(pairs.length,852);
 const snap=world.takeSnapshot();const trials=[];
 for(const mode of ['original','velocity','confirm']){
  const W=R.World.restoreSnapshot(snap);
  const rows=pairs.map(([h,k])=>[W.getRigidBody(h),W.getCollider(k)]);
  const pose=(b,c)=>{const p=c.translation(),q=c.rotation();return [p.x,p.y,p.z,q.x,q.y,q.z,q.w]};
  const xyz=rows.map(t=>pose(...t)),zero={x:0,y:0,z:0};
  for(const [b,c] of rows){
    assert(b.bodyType()===R.RigidBodyType.KinematicPositionBased&&b.numColliders()===1&&c.parent()===b);
    if(mode==="velocity"){
     b.setBodyType(R.RigidBodyType.KinematicVelocityBased,false);b.setLinvel(zero,false);b.setAngvel(zero,false);
    }
  }
  const times=[];
  for(let i=-6;i<24;i++){
    const t=performance.now();
    W.physicsPipeline.step(W.gravity,W.integrationParameters,W.islands,W.broadPhase,W.narrowPhase,W.bodies,W.colliders,W.impulseJoints,W.multibodyJoints,W.ccdSolver);
    if(i>=0)times.push(performance.now()-t);
  }
  const norm=v=>Math.hypot(v.x,v.y,v.z);
  const stat={mode,times,p50:[...times].sort((a,b)=>a-b)[11],
   moving:rows.filter(([b])=>b.isMoving()).length,maxV:Math.max(...rows.map(([b])=>norm(b.linvel()))),
   maxW:Math.max(...rows.map(([b])=>norm(b.angvel()))),kinematic:rows.filter(([b])=>b.isKinematic()).length,
   enabled:rows.filter(([b,c])=>b.isEnabled()&&c.isEnabled()).length,
   changed:rows.filter((p,i)=>pose(...p).some((x,j)=>x!==xyz[i][j])).length,
   maxDelta:Math.max(...rows.map((p,i)=>Math.max(...pose(...p).map((x,j)=>Math.abs(x-xyz[i][j])))))};
  trials.push(stat);W.free();
 }
 const result={scope:"P0-35 real Silver Ridge yard geometry, disposable native copies only, no gameplay or frame estimate",
 version:R.version(),pins,stepsPerSecond:1/world.timestep,bodies:world.bodies.len(),colliders:world.colliders.len(),leaves:both.length,trials};
 world.free();return result;
 }finally{await v.close()}
}
try{
 const result=await test(false);writeFileSync("../diagnosis.json",JSON.stringify(result,null,2)+"\n",{flag:"wx"});console.log(result);
}finally{globalThis.fetch=fetch0;for(const k of ["document","Path2D","window","location","__yard"])delete globalThis[k];
 if(old===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=old}
