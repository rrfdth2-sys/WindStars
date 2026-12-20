// Physical geometry proof for the exact same supported bridge mesh in L2.
// No character/vehicle simulation here; use the production touch receipts.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync as read,writeFileSync as write} from "node:fs";
import {resolve} from "node:path";
import {createServer} from "vite";
import * as Three from "three";
import {compileFixedRailLane} from "../src/cartography/rail-line.ts";
const [districtPath,out]=process.argv.slice(2);assert(districtPath&&out);
const file="studio/examples/m02/shore-span.ride.json",geoFile="studio/examples/m02/terrain-reuse-results.json";
const sha=b=>createHash("sha256").update(b).digest("hex"),spec=JSON.parse(read(file)),geo=JSON.parse(read(geoFile));
const ds=JSON.parse(read(districtPath));assert.equal(sha(read(districtPath)),spec.authored.terrain);
globalThis.location={search:"?studio=2"};globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:ds,id:"creekwind",start:ds.find(d=>d.id==="creekwind").start})};
const v=await createServer({root:resolve("."),configFile:false,appType:"custom",logLevel:"error",ssr:{noExternal:["@dimforge/rapier3d-compat"]},server:{middlewareMode:true,hmr:false,watch:null},
  optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"}});
try{
 const {Physics,initPhysics}=await v.ssrLoadModule("/src/physics.ts");
 await initPhysics();
 const engine=await v.ssrLoadModule("@dimforge/rapier3d-compat");
 const R=engine.default??engine;
 const {waters}=await v.ssrLoadModule("/src/cartography/water/map.ts");
 const {railFrame}=await v.ssrLoadModule("/src/cartography/rail-volume.ts");
 const {mountEngineeringStructures}=await v.ssrLoadModule("/src/cartography/m02-template-structures.ts");
 const a=spec.map.runs[0],lane=compileFixedRailLane("main",a.edges,a.maxGrade,a.minRadiusM,0);
 const phys=new Physics(),w=phys.world,scene=new Three.Scene();
 const rig=mountEngineeringStructures(scene,phys,{strips:spec.strips,docks:spec.construction.stops.map(s=>({...s.platform,id:s.id,title:s.title,sM:s.sM})),
   stairs:spec.stairways,shore:geo.span,lengthM:lane.lengthM,seamsM:spec.seamsM});
 const owned=new Set([...rig.supports].map(e=>e.handle));
 const up=new Three.Vector3(0,1,0),down=up.clone().negate(),filter=c=>owned.has(c.handle);
 let wet=0,min=Infinity,missing=0,underwaterHits=0;
 for(let s=spec.seamsM[0]+.40;s<=spec.seamsM[1]-.40;s+=.13)for(const side of [-1.26,-.83,-.42,0,.42,.83,1.26]){
  const f=railFrame(lane.at(s)),p=f.p.clone().addScaledVector(f.right,side),b=waters.surface(p.x,p.z,3.14);
  if(!b)continue;
  wet++;
  const r=new Three.Vector3(p.x,b.surfaceY-.004,p.z);
  if(w.castRay(new R.Ray(r,down),Math.max(.02,b.surfaceY-b.bedY+.010),true,undefined,undefined,undefined,undefined,filter))underwaterHits++;
  r.y=b.surfaceY+.004;
  const h=w.castRay(new R.Ray(r,up),4.85,true,undefined,undefined,undefined,undefined,filter);
  if(h)min=Math.min(min,h.timeOfImpact+.004);else missing++;
 }
 assert(wet>300&&missing===0&&underwaterHits===0&&min>2.62);
 const result={schema:"windstars.m02.shore-bridge.actual-collider.v1",result:"PASS Rapier assembled structure; real water corridor open",
  template:sha(read(file)),shapeData:sha(read(geoFile)),wetVerticalRays:wet,missingTop:missing,
  hitsBetweenSurfaceAndBed:underwaterHits,lowestOpeningM:min,
  stoneAbutments:geo.span.abutments.length,  water:"actual existing S4 creekwind-brook",desktop:process.platform,
  Android:"NOT RUN"};
 write(out,JSON.stringify(result,null,2)+"\n");console.log(result);
}finally{delete globalThis.location;delete globalThis.sessionStorage;await v.close();}
