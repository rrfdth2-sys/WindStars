// Real S4 read-only survey, not a synthetic hydrodynamic runtime.
import {createServer} from "vite";
import * as T from "three";
import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {resolve,join} from "node:path";
import {createHash} from "node:crypto";
assert.equal(process.argv.length,3,"pass the exact guarded production build receipt directory");
assert.equal(process.env.NODE_ENV,"production");
const based=resolve(process.argv[2]),raw=read(join(based,"districts.json"),"utf8"),
 districtPath=resolve("src/cartography/districts.json"),
 build=JSON.parse(read(join(based,"summary.json"),"utf8"));
const digest=createHash("sha256").update(JSON.stringify(JSON.parse(raw))).digest("hex");
assert.equal(digest,build.embedded);
assert.equal(digest,"8c3a97a351ec219d93c62e3eb485aaba898cdd961a7a9e9edf0a4ec2f1422c06");
assert.equal(build.dev,false);
const server=await createServer({configFile:false,mode:"production",appType:"custom",logLevel:"error",
 define:{__WS_PRIVATE_CREEK__:"true"},server:{middlewareMode:true,hmr:false,watch:null},
 optimizeDeps:{noDiscovery:true,include:[]},plugins:[{name:"exact-production-district-bytes",enforce:"pre",
  load(id){if(id===districtPath)return raw;}}]});
globalThis.location={origin:"https://appassets.androidplatform.net",pathname:"/index.html",search:"",hash:""};
try{
 const {waters}=await server.ssrLoadModule("/src/cartography/water/map.ts"),
  {aquaticLook,ravineStencil,lakeStencil}=await server.ssrLoadModule("/src/water/presentation-look.ts"),
  {diveOptics}=await server.ssrLoadModule("/src/water/optics.ts"),
  {waterReview}=await server.ssrLoadModule("/studio/forge/water-review.ts");
 assert.deepEqual(waters.ports.map(p=>[p.body.id,p.target.id]),[["creekwind-brook","ravine"]]);
 const style=aquaticLook(waters,"ravine"),{stencil}=style,[x,z,dx,dz]=stencil.bounds;
 assert.equal(style.id,"TurbidRiverineChannel");assert.equal(stencil.mask.length,16384);
 const counts={same:0,other:0,dry:0,lit:0};
 for(let j=0;j<stencil.size;j++)for(let i=0;i<stencil.size;i++){
  const c=waters.surface(x+dx*(i+.5)/stencil.size,z+dz*(j+.5)/stencil.size,0);
  const b=stencil.mask[j*stencil.size+i];
  if(c?.body===stencil.lake)counts.same++;
  else {
   counts[c?"other":"dry"]++;
   assert.equal(b,0,"unowned pixels must never receive river pigment");
  }
  if(b){
   counts.lit++;assert(c.body===stencil.lake&&c.surfaceY===stencil.y&&c.depth>.08);
  }
 }
 assert(counts.same>100&&counts.dry>100&&counts.lit===stencil.owned);
 const b=stencil.lake, mid={x:176,z:-7.682}, beyond={x:101.5,z:19.45};
 assert.equal(waters.surface(beyond.x,beyond.z).body,b);
 assert.equal(style.weight(b,mid),1);
 assert.equal(style.weight(b,beyond),0);
 assert(style.weight(b,{x:x+1.65,z:z+dz/2})>.35&&style.weight(b,{x:x+1.65,z:z+dz/2})<.7);
 assert.equal(style.weight({...b},mid),0);
 const graded={...b,points:b.points.map((p,i)=>i===0?[p[0],p[1]+.2,p[2]]:p)};
 assert.equal(ravineStencil({plan:{bodies:[graded]},surface:()=>{throw Error("must reject before sampling")}}),null);
 const review=waterReview(waters.plan).aquaticPresentation;
 assert.deepEqual(review.trialBindings,[{body:"moon-lake",layer:"L0",preset:"ClearAlpineLake"}]);
 assert.deepEqual(review.boundedRiverTrials,[{body:"ravine",layer:"L0",preset:"TurbidRiverineChannel",reachX:[164,188]}]);
 const scene=new T.Scene(),cam=new T.PerspectiveCamera();
 scene.fog=new T.FogExp2(.01,.006);
 const sky={sun:new T.DirectionalLight(),ambient:new T.HemisphereLight()};
 const optics=diveOptics(scene,sky,style);
 const dust=scene.getObjectByName("s4/silt");
 assert.equal(scene.children.length,2);
 const observations=[];
 for(const [water,px,py,pz,points] of [
  ["river",mid.x,-.58,mid.z,36],["same river outside scope",beyond.x,-.58,beyond.z,52],
  ["dry bank",176,1,2.2,0],["lake with the river trial selected",6,-2,43,52]
 ]){
  cam.position.set(px,py,pz);optics.update(cam,0,12,1);
  assert.equal(optics.stats.particles,points,water);
  assert.equal(dust.material.uniforms.riverDust.value,water==="river"?1:0,water);
  observations.push({water,points,body:optics.stats.body,beams:optics.stats.beams});
 }
 assert.ok(lakeStencil(waters),"lake factory remains available");
 console.log(JSON.stringify({state:"PASS L1 existing S4 field and optics",size:stencil.size,bounds:stencil.bounds,
  waterline:stencil.y,ports:waters.ports.length,counts,observations,riverSHA:"No river solver added"}));
}finally{delete globalThis.location;await server.close()}
