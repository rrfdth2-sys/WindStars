// Usage: node tools/m02-ridge-tide.mjs /path/to/exact/districts.json [--sections] [--native] [--loaded] [--connected] [--handover]
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {dirname,join} from "node:path";
import {createRequire} from "node:module";
import {readFileSync as read} from "node:fs";
import {createServer} from "vite";
import * as T from "three";
const [field,...opts]=process.argv.slice(2),webSite=opts.includes("--web-site");
if(webSite)process.env.NODE_ENV="production";
const sha=p=>createHash("sha256").update(read(p)).digest("hex"),json=p=>JSON.parse(read(p));
const base="studio/examples/m02/",m=base+"ridge-tide.manifest.json",manifest=json(m),[ridge,tide]=manifest.regions;
const recipePath=base+"ridge-tide-link.recipe.json",recipe=json(recipePath);
const files={
 "src/cartography/world.json":"1d1a555e5e3470e30f849f63c75c312d689146e6111be237b9433456cb768eb7",
 "src/cartography/water/network.json":"dca81a69fa45d53a88fb84bbce6f513057aa1eafb0f8aecf7403854f577c8811",
 "src/cartography/galleries.ts":"5e9ce2f970904f24a67cbcea3e37b1ef155ed2dd584d9b0f8fd4eefc6210a194",
 "src/cartography/excavation.ts":"bbe42de580e5439d94b1df09acb8e09f16a20c1f2d82d4e0dcaeba47b14aa332",
 "src/cartography/cells.ts":"401e381d4c1a17d06c548694bc7516969f3c8b818b4e494b4f52207811238877",
 "src/world/plots.json":"668bf91d20cbac07bb8be8f83ac0a1e66d007adf24ed2c02a142b152d8b793fe",
 [m]:"988af1aa2ce1371c53cd8e2d1c43309293799d549943df059a4e401b6c16af18",
 [base+"tide-ledge.route.json"]:tide.routeSha256,[base+"tide-ledge.earthwork.json"]:tide.worksSha256,
 [base+"silver-ridge.route.json"]:ridge.routeSha256,[base+"silver-ridge.earthwork.json"]:ridge.worksSha256
};
assert.equal(sha(field),manifest.terrain);
for(const [p,d] of Object.entries(files))assert.equal(sha(p),d,"stale substrate: "+p);
const districts=json(field),src={...files,terrain:manifest.terrain,recipe:sha(recipePath),generator:sha("studio/forge/m02-shaft-leads.ts"),
 longShaftSource:"004ee78d3b440c59f3dbebbaff0051c792e960c6",
 civil:sha("studio/forge/m02-shaft-civil.mjs"),nativeTest:sha("tests/m02-ridge-tide-native.mjs"),
 base:"ce987757d1614483f9ab5bfb3b2e1a58fb045b00",priorHolds:["027e1fa90ffdd611676efbd29694e35ef2d5fb27","15c6145758835549677285d3da7588979ed08ba6"]};
globalThis.location=webSite?{search:"",hash:"",origin:"https://appassets.androidplatform.net",pathname:"/index.html"}:{search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts,id:"creekwind",start:districts.find(p=>p.id==="creekwind").start})};
// Only the same canvas stub used by ridge-link-canopy-hold for one sprite
// texture; original chamber meshes and colliders are not replaced by mocks.
globalThis.document={createElement(tag){assert.equal(tag,"canvas");return {getContext(type){
 assert.equal(type,"2d");return {createRadialGradient(){return {addColorStop(){}}},fillRect(){}};
}}}};
const es=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const tool=await createServer({configFile:false,mode:webSite?"production":"development",logLevel:"error",
 resolve:{alias:{"@dimforge/rapier3d-compat":es}},
 plugins:webSite?[{name:"pinned-original-g-cave",enforce:"pre",resolveId(id,from){
   return id==="./districts.json"&&from?.endsWith("/cartography/active.ts")?field:null;
 }}]:[],
 server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},
 define:{__WS_PRIVATE_CREEK__:String(webSite),__WS_PRIVATE_FACADES__:String(webSite)}});
try {
 const mod=name=>tool.ssrLoadModule("/src/cartography/"+name+".ts");
 const {buildShaftLeads}=await tool.ssrLoadModule("/studio/forge/m02-shaft-leads.ts");
 const {height,path,reserved}=await tool.ssrLoadModule("/src/land.ts");
 const {cellAt,cablePlaza}=await mod("cells"),{waters}=await mod("water/map");
 const {withinWorld}=await mod("active"),{wayNodes}=await mod("wayfinding");
 const {surveyRailRegion,railPortPin}=await mod("rail-region");
 const {createLoadedRailLift,checkLoadedLiftPortPair}=await mod("rail-lift");
 const {excavation}=await mod("excavation"),{galleries}=await mod("galleries");
 const scene=new T.Scene(),pillars=[],boxes=[],shells=[];
 const capture={disc:(...a)=>pillars.push(a),box:(...a)=>boxes.push(a),shell:(v,i)=>shells.push([v,i])};
 const physics=webSite?await (async()=>{
   const {initPhysics,Physics}=await tool.ssrLoadModule("/src/physics.ts");
   await initPhysics();
   const p=new Physics();
   for(const op of Object.keys(capture)){
     const old=p[op].bind(p);
     p[op]=(...args)=>{capture[op](...args);return old(...args);};
   }
   (await tool.ssrLoadModule("/src/sky.ts")).atmosphere(scene);
   return p;
 })():capture;
 excavation(scene,physics);galleries(scene,physics);
 const old={tide:json(base+"tide-ledge.route.json"),ridge:json(base+"silver-ridge.route.json")};
 const pair=buildShaftLeads(tide.runs[0],ridge.runs[0],recipe);
 const {map,plan,g,lowerSource,surface,bottom,c}=pair;
 if(webSite){
   assert.deepEqual(opts,["--web-site"]);
   const {shaftCivil}=await import("../studio/forge/m02-shaft-civil.mjs");
   const {prepareReturnTerrainParts}=await mod("m02-return-cut-contract");
   assert(shells.length>=1);
   const site=shaftCivil(pair,{height,shells:shells.slice(0,1),wallZ:-191,rockFloor:-26,closedToeM:5,prepareReturnTerrainParts});
   const prior=json("checks/m02/ridge-tide-link.handover.json");
   const {sourceFacesCut,wallRemainderFaces,...actualFormation}=site.counts;
   const {sourceFacesCut:editorFaces,wallRemainderFaces:editorRemainder,...provedFormation}=prior.native.civil;
   assert.deepEqual(actualFormation,provedFormation,"shaft geometry, grade or ground aperture moved");
   // Exact observed production layout; the sunken tideline has a different
   // tessellation, not a different hole, rail, ground, or bed. Fail closed.
   assert.deepEqual([sourceFacesCut,wallRemainderFaces],[10,6],"production cave patch mismatch");
   const {studies}=await mod("active");
   assert.equal(studies.length,1);assert.equal(studies[0].id,"windstars-underground-review");
   const previous=scene.getObjectByName("network/rock").geometry;
   const native=loadLegacyPatchGeometry();
   function loadLegacyPatchGeometry(){
     const points=site.galleryPatch.map(p=>p.source);
     assert(points.every(f=>f.every(p=>Math.abs(p[2]+191)<.00005)));
     return {id:studies[0].id,originalTriangles:previous.index.count/3,originalVertices:previous.attributes.position.count,
       sourceKey:createHash("sha256").update(JSON.stringify(shells[0])).digest("hex"),
       portalTriangles:points.length};
   }
   assert.equal(prior.src.recipe,src.recipe);
   const {strips,footing,galleryPatch,gradedNodes,counts}=site;
   const levels=new Map(gradedNodes);
   const terrain=(x,z)=>levels.get(x+","+z)??height(x,z);
   const rim={id:"m02.ridge-tide.surface-rim",color:0x708253,positions:[],indices:[]};
   for(const q of site.cuts)for(const face of q.replaceWith){
     const [a,z]=q.cell;
     const next=face.map(([x,,b])=>{
       const u=x-a,v=b-z;
       const y=q.triangleIndex===0?(1-u-v)*terrain(a,z)+u*terrain(a+1,z)+v*terrain(a,z+1):
           (u+v-1)*terrain(a+1,z+1)+(1-u)*terrain(a,z+1)+(1-v)*terrain(a+1,z);
       return [x,y,b];
     });
     const k=rim.positions.length/3;rim.indices.push(k,k+1,k+2);rim.positions.push(...next.flat());
   }
   prepareReturnTerrainParts([{owner:"m02.ridge-tide.civil",cuts:site.cuts}],height);
   console.log(JSON.stringify({
     schema:"windstars.forge.m02-shaft-web/1",terrain:manifest.terrain,recipe:src.recipe,
     inherited:sha("checks/m02/ridge-tide-link.handover.json"),native,site:{strips,footing,galleryPatch,counts,
     meshes:site.mounted.filter(x=>x.id.endsWith(".bored-adit")||x.id.endsWith(".shaft-liner")).concat(rim),
     ground:gradedNodes.map(([key,y])=>{const [x,z]=key.split(",").map(Number);return [x,z,height(x,z),y]}),
     halves:site.cuts.map(q=>[...q.cell,q.triangleIndex])}
   }));
   physics.world.free();
   process.exitCode=0;
 }else{

 const index=await surveyRailRegion(map,"world");
 const west=(await surveyRailRegion(old.ridge.map,"world")).ports.find(p=>p.end==="start");
 const newEnd=index.ports.find(p=>p.runId===surface.run.id&&p.end==="end");
 const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
 const dot=(a,b)=>a.reduce((w,v,i)=>w+v*b[i],0);
 assert.equal(west.fingerprint,ridge.ports[0].fingerprint);
 assert(dist(west.position,newEnd.position)<.001&&dot(west.forward,newEnd.forward)>.99985);
 assert(map.stops.length===0&&map.links.length===0&&!ridge.ports[0].authorized);
 assert.throws(()=>createLoadedRailLift(c),/outside test envelope/);
 assert.throws(()=>createLoadedRailLift(c,"low",structuredClone(plan)),/UNVERIFIED_LAB_PLAN/);
 assert.throws(()=>checkLoadedLiftPortPair(c,g.center,g.forward,g.low,{...g.high,gaugeM:1.435}));
 assert.throws(()=>buildShaftLeads({...tide.runs[0],gaugeM:1.435},ridge.runs[0],recipe));
 assert.throws(()=>buildShaftLeads(tide.runs[0],ridge.runs[0],{...recipe,takeoffM:1.8}));
 assert.throws(()=>buildShaftLeads(tide.runs[0],ridge.runs[0],{...recipe,lowerRadiusM:5.99}));
 assert.deepEqual(buildShaftLeads(tide.runs[0],ridge.runs[0],recipe).map,map);
 const dry=[wayNodes["dry-bend"],wayNodes["tide-in"],wayNodes.tide];
 const offset=(x,z,A,B)=>{
  const u=B.x-A.x,v=B.z-A.z,t=Math.min(1,Math.max(0,((x-A.x)*u+(z-A.z)*v)/(u*u+v*v)));
  return Math.hypot(x-A.x-u*t,z-A.z-v*t);
 };
 const stats={lower:0,shaft:0,upper:0,lowerPierGapM:Infinity,minOldWalkM:Infinity,minPlantProxyM:Infinity,
  minSurfaceCoverAboveOldCaveM:Infinity,shaftRockLowM:Infinity,shaftRockHighM:-Infinity,maxRawCutM:0,maxFillM:0};
 const {plants,stones}=json("src/world/plots.json");
 const flora=[...plants.map(([x,z,v])=>[x,z,1.45*v+.35]),...stones.map(([x,z,v])=>[x,z,.85*v+.30])]
   .filter(([x,z])=>Math.hypot(x-g.center[0],z-g.center[2])<47);
 function guard(x,y,z,part){
  stats[part]++;
  const room=cellAt(x,z);
  assert(withinWorld(x,z));
  if(part!=="upper"){
    if(room)assert(part==="lower"&&room.id==="tide-hall"&&room.layer==="L-2"&&!room.open&&!room.shaft&&!room.exit,room.id);
    assert(!waters.sample({x,y:y+.05,z},10.35,.035),"S4 deep overlap");
    stats.minOldWalkM=Math.min(stats.minOldWalkM,offset(x,z,dry[0],dry[1]),offset(x,z,dry[1],dry[2]));
    for(const [a,y0,b,r] of pillars)if(y0<-16)stats.lowerPierGapM=Math.min(stats.lowerPierGapM,Math.hypot(x-a,z-b)-r*1.21);
  }
  if(part!=="lower"){
    const h=height(x,z);
    assert(path(x,z)>=2&&!reserved(x,z,.15)&&!cablePlaza(x,z,.25)&&!waters.surface(x,z,10.35),"protected upper asset");
    if(part==="shaft"){
     stats.shaftRockLowM=Math.min(stats.shaftRockLowM,h);
     stats.shaftRockHighM=Math.max(stats.shaftRockHighM,h);
    }else{
     stats.maxRawCutM=Math.max(stats.maxRawCutM,h-y+.06);
     stats.maxFillM=Math.max(stats.maxFillM,y-h);
     if(room)stats.minSurfaceCoverAboveOldCaveM=Math.min(stats.minSurfaceCoverAboveOldCaveM,Math.min(h,y-.35)-room.floor(x,z)-room.height);
    }
    for(const [a,b,r] of flora)stats.minPlantProxyM=Math.min(stats.minPlantProxyM,Math.hypot(x-a,z-b)-r);
  }
 }
 const scan=(l,part)=>{
  const n=Math.ceil(l.lengthM/.08);
  for(let i=0;i<=n;i++){
   const {position:[x,y,z],tangent:[u,,v]}=l.at(l.lengthM*i/n),len=Math.hypot(u,v);
   for(let j=-10;j<=10;j++)guard(x-j*.138*v/len,y,z+j*.138*u/len,part);
  }
 };
 scan(bottom.lane,"lower");scan(surface.lane,"upper");
 const [u,,v]=g.forward;
 for(let i=-34;i<=34;i++)for(let j=-25;j<=25;j++){
   guard(g.center[0]+i*.1*u-j*.10*v,g.center[1],g.center[2]+i*.1*v+j*.1*u,"shaft");
 }
 assert(stats.minOldWalkM>1.6&&stats.lowerPierGapM>.02&&stats.minPlantProxyM>.1);
 assert(stats.minSurfaceCoverAboveOldCaveM>4&&stats.maxRawCutM<.80&&stats.maxFillM<5);
 // Original eastern-start trial, rejected by the actual pillar at (-93,-194).
 const obstruction=pillars.find(([x,,z])=>x===-93&&z===-194);assert(obstruction);
 const firstTangent=lowerSource.at(4.6).position;
 const signedPierGapM=Math.abs(Math.hypot(obstruction[0]-firstTangent[0],obstruction[2]-firstTangent[2]-6.2)-6.2)-obstruction[3];
 assert(signedPierGapM<0);
 const describe=t=>({id:t.run.id,layer:t.run.layer,lengthM:t.lane.lengthM,
  minRadiusM:Math.min(...t.lane.edges.map(e=>e.radius??Infinity)),maxGrade:Math.max(...t.lane.edges.map(e=>e.grade))});
 const total=surface.lane.lengthM+bottom.lane.lengthM;
 const report={schema:"windstars.m02.mining-pair.receipt.v1",src,registeredFingerprint:index.fingerprint,
   contacts:{lowerRun:tide.runs[0].id,stationingM:pair.takeoffM,reverse:true,
    upperPort:railPortPin(west),upperLeadPort:railPortPin(newEnd),
    upperSeamM:dist(west.position,newEnd.position),upperDot:dot(west.forward,newEnd.forward)},
   ledge:describe(bottom),ridge:describe(surface),designedLeadM:total,
   isolatedShaft:{center:g.center,forward:g.forward,riseM:plan.riseM,sections:plan.sections.length,
    ordinary24mDefaultDenied:true,serializedGrantDenied:true,gaugeM:plan.gaugeM},
   stats,rejectedFirstArc:{stationingM:4.6,signedPierGapM},
   alternatives:{continuousRampMinimumPlanM:plan.riseM/.16,stackedAtMost8mMinStages:Math.ceil(plan.riseM/8),
    reason:"Single long lab shaft has one transfer; 8-stage landings and an extended ramp need separate dry pockets, not assumed."},
   counts:{publicStationsAdded:0,grantedLinks:0,serviceM:0,loopsAdded:0},
   scope:"No donor modified; isolated cartography/Forge, not a network grant or game ride.",
   unverified:["S43 toe installation and switch interlocks","loaded branch crossing","world deployment","manual/automatic Web","Android"]};
 const crossover=opts.includes("--handover"),connected=crossover||opts.includes("--connected"),loaded=opts.includes("--loaded")||connected;
 if(loaded){
    report.driveSources=Object.fromEntries(["tests/m02-ridge-tide-drive.mjs","tools/m02-ridge-tide.mjs",
     ...connected?["src/cartography/m02-shaft-turnout.ts","src/cartography/m02-s43-carrier.ts",
       "src/cartography/m02-s43-scoped-route.ts","src/cartography/m02-s43-install.ts"]:[],
     "src/cartography/m02-lift-through.ts","src/cartography/rail-cart.ts","src/cartography/rail-hold.ts",
     "src/cartography/rail-lift.ts","src/cartography/rail-lift-view.ts","src/cartography/m02-loaded-lift-device.ts",
     "src/cartography/m02-loaded-lift-mechanics.ts","src/cartography/rail-line.ts","src/cartography/rail-fixed-track.ts",
     "src/cartography/rail-volume.ts","src/cartography/m02-measured-heads.ts","studio/forge/m02-long-shaft.ts",
     "src/cartography/m02-earthwork-mount.ts","src/cartography/m02-return-shared-mesh.ts","package-lock.json"].map(p=>[p,sha(p)]));
 }
 if(opts.includes("--native")||loaded){
   const {mountMineProbe}=await import("../tests/m02-ridge-tide-native.mjs");
   report.native=await mountMineProbe({tool,mod,T,es,scene,old,pair,shells,pillars,boxes,height,water:waters,path,reserved,loaded,connected,crossover});
   if(connected){
    report.unverified=["world deployment","automatic navigation","manual/automatic Web","Android"];
    report.linkTrial={scope:"One isolated M02 host only. No service activation.",
      branchM:report.native.fixedLeadM+report.native.turnoutM,
      donorIds:[old.tide.map.id,old.ridge.map.id],
      interlayerPath:[old.tide.map.stops.at(-1).id,map.devices[0].id,map.runs[0].id,map.devices[1].id,map.runs[1].id,...old.ridge.map.stops.slice(0,crossover?1:2).map(t=>t.id)],
      testedDirections:report.native.switch.entries};
   }
 }
 console.log(JSON.stringify(opts.includes("--sections")?{map,plan,g,contacts:report.contacts}:report,null,2));
 }
}finally{await tool.close()}
