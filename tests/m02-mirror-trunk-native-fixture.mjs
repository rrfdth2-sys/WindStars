// Native fit and missing steel negative, no actual rider.
import assert from "node:assert/strict";
import {createServer} from "vite";
import {createRequire} from "node:module";
import {dirname,join} from "node:path";
import {readFileSync} from "node:fs";
const es=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const v=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},resolve:{alias:{"@dimforge/rapier3d-compat":es}},optimizeDeps:{noDiscovery:true,include:[]},define:{'import.meta.env.VITE_WS_U01_JADE_BANK_NEXT':'"1"','import.meta.env.VITE_WS_U01_JADE_BANK_WITHHOLD':JSON.stringify(process.env.WITHHELD??"")}});
try{
 const R=(await v.ssrLoadModule(es)).default;await R.init();
 const T=await import("three");
 const {compileFixedRailLane}=await v.ssrLoadModule("/src/cartography/rail-line.ts");
 const {mountRailTrack}=await v.ssrLoadModule("/src/cartography/rail-fixed-track.ts");
 const {mountMirrorTrunkPocket}=await v.ssrLoadModule("/src/cartography/m02-mirror-trunk-pocket.ts");
 const {railFrame}=await v.ssrLoadModule("/src/cartography/rail-volume.ts");
 const route=JSON.parse(readFileSync(new URL("../studio/examples/m02/mirror-lake.route.json",import.meta.url)));
 const x=route.map.runs[0];
 const rail=compileFixedRailLane("main",x.edges,x.maxGrade,x.minRadiusM,0);
 const world=new R.World({x:0,y:-9.81,z:0}),scene=new T.Scene(),parts=[];
 mountRailTrack({id:x.id,gaugeM:1.06,routes:{main:rail,siding:rail}},[],()=>false,true,null,q=>parts.push(q),scene);
 const r=mountMirrorTrunkPocket(scene,world,rail,parts);
 const pass=r.proof();
 assert(pass.proved&&pass.checks===16);
 assert.equal(r.s,rail.lengthM);
 assert.deepEqual(r.lane.at(r.s).position,rail.at(rail.lengthM).position);
 assert(Math.abs(r.lane.lengthM-r.s-11.2)<1e-9);
 const station=route.map.stops.at(-1).sM;
 const sweep=(a,b,withRealChassis)=>{
   const count=Math.ceil((b-a)/.26);
   const y=withRealChassis?(2.56+.352)/2:1.23;
   const h=withRealChassis?(2.56-.352)/2:1.025;
   const shell=new R.Cuboid(1.70,h,1.145),pos=f=>f.p.clone().addScaledVector(f.u,y);
   for(let j=1;j<=count;j++){
     const u=railFrame(r.lane.at(a+(b-a)*(j-1)/count)),v=railFrame(r.lane.at(a+(b-a)*j/count));
     const hit=world.castShape(pos(u),u.q,pos(v).sub(pos(u)),shell,.022,1,true);
     if(hit)return {toi:hit.time_of_impact,colliderType:hit.collider.shapeType(),pt:hit.collider.translation()};
   }
   return null;
 };
 const legacyWindow=sweep(station,station+1.25,false),physicalWindow=sweep(station,station+1.25,true);
 console.log(JSON.stringify({initialFixtureApproach:{legacyWindow,physicalWindow}}));
 assert(legacyWindow&&legacyWindow.colliderType===R.ShapeType.Cuboid&&!physicalWindow);
 const cross=railFrame(r.lane.at(station+1.30));
 const obstacle=world.createCollider(R.ColliderDesc.cuboid(.18,.32,.80)
   .setTranslation(cross.p.x,cross.p.y+.7,cross.p.z).setRotation(cross.q));
 world.updateSceneQueries();
 assert(sweep(station,station+1.25,true),"real solid still must brake");
 world.removeCollider(obstacle,false);world.updateSceneQueries();
 world.removeCollider(r.after[0],false);world.updateSceneQueries();
 assert.equal(r.proof().proved,false);
 console.log(JSON.stringify({scope:"native old geometry and mounted real new rails; production rider NOT RUN",joint:pass,
   missingRailRejected:true,bufferValid:r.buffer.isValid(),oldArcM:r.s,newArcM:r.lane.lengthM-r.s}));
 world.free();
}finally{await v.close();}
