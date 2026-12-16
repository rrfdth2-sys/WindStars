// A third measured interval in the native north-shore service. Reuse the
// existing Forge earthworks, canonical path integrator and surveyed port pins.
// This recipe never edits terrain, opens an endpoint toward the unbuilt ridge,
// or touches the previously accepted source/build evidence.
import assert from "node:assert/strict";
import {readFileSync as read,writeFileSync as write} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
import {serializeProtectedFootprint as wire,surveyM02TerrainWaterRoad} from "../src/cartography/m02-template-protected.ts";
const [field]=process.argv.slice(2),emit=process.argv.includes("--emit");
const dir="studio/examples/m02/",base=dir+"silver-foothills.",sha=b=>createHash("sha256").update(b).digest("hex"),
  json=p=>JSON.parse(read(p)),align=json(base+"alignment.json");
assert.equal(sha(read(field)),align.terrainSha256);
for(const [file,hash] of Object.entries(align.baseline.files))assert.equal(sha(read(dir+file)),hash,"anchored old route changed: "+file);
const ds=json(field);globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:ds,id:"creekwind",start:ds.find(x=>x.id==="creekwind").start})};
const v=await createServer({configFile:false,appType:"custom",logLevel:"error",server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},
 define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"}});
try{
 const {height,path,dist,area,reserved}=await v.ssrLoadModule("/src/land.ts");
 const {waters}=await v.ssrLoadModule("/src/cartography/water/map.ts");
 const {withinWorld}=await v.ssrLoadModule("/src/cartography/active.ts");
 const {buildM02Earthwork,offset}=await v.ssrLoadModule("/studio/forge/m02-earthwork.ts");
 const {compileFixedRailLane}=await v.ssrLoadModule("/src/cartography/rail-line.ts");
 const {compileM02ThroughService}=await v.ssrLoadModule("/src/cartography/m02-through-service.ts");
 const {railPortPin,surveyRailRegion,removeRailRegion}=await v.ssrLoadModule("/src/cartography/rail-region.ts");
 const {composeRailServiceAtlas,railServicePlan}=await v.ssrLoadModule("/src/cartography/rail-service-atlas.ts");
 const {plants,stones}=json("src/world/plots.json");
 const hosts=[[-55,-65,.87],[-69,-78,1.2],[-34,-81,.82],[30,71,1.11],[43,68,1.38],[49,79,.87],[29,84,.74],[89,34,.93],[117,-2,.82]];
 const ob=[...hosts.map(([x,z,s])=>[x,z,s*5.7]),[38,76,22],...plants.map(([x,z,s])=>[x,z,s*1.45+.35]),...stones.map(([x,z,s])=>[x,z,s*.85+.30])];
 const wet=(x,z)=>waters.surface(x,z,10.35),exists=(x,z)=>ob.some(([a,b,r])=>(a-x)**2+(b-z)**2<r*r);
 const native=(x,z)=>withinWorld(x,z)&&!reserved(x,z)&&!exists(x,z)&&!wet(x,z);
 const allow=(x,z)=>native(x,z)&&path(x,z)>=2;
 // Same 1 m original-world triangles consumed by the production Rapier host.
 const ground=(x,z)=>{
  const a=Math.floor(x),b=Math.floor(z),i=x-a,j=z-b,y=height(a+1,b),w=height(a,b+1);
  return i+j<1?(1-i-j)*height(a,b)+i*y+j*w:(i+j-1)*height(a+1,b+1)+(1-i)*w+(1-j)*y;
 };
 const old=json(dir+"mirror-lake.route.json").map,north=json(dir+"north-ring.route.json").map;
 const nGround=json(dir+"north-ring.earthwork.json"),pin=nGround.ports.find(p=>p.id===align.to.portId);
 assert.deepEqual(railPortPin(pin),align.to);
 const map=structuredClone(align.map),run=map.runs[0],berth=map.stops[0], order=[map.id,north.id,old.id];
 assert(map.links.length===0&&map.stops.length===1&&run.direction==="both"&&run.gaugeM===pin.gaugeM);
 const lane=compileFixedRailLane("main",run.edges,run.maxGrade,run.minRadiusM,0);
 const ends=(await surveyRailRegion(map,"world")).ports;
 map.links.push({id:map.id+".join",from:railPortPin(ends.find(p=>p.end==="end")),to:align.to});
 const prior=await compileM02ThroughService([old,north],[north.id,old.id]),service=await compileM02ThroughService([old,north,map],order);
 const kept=service.index.regions.slice(0,2).map(r=>r.fingerprint);
 assert.deepEqual(kept,prior.index.regions.map(r=>r.fingerprint));
 assert.deepEqual(service.seams[1].link,prior.seams[0].link);
 assert(Math.abs(service.seams[1].railM-lane.lengthM-prior.seams[0].railM)<1e-8);
 const seam=service.seams[0];
 assert(seam.link.gapM<=1e-9);assert(seam.link.tangentDot>.999999);
 assert.equal(service.berths.length,4);
 const q=lane.at(berth.sM),p=align.platform;assert(Math.abs(q.tangent[1])<1e-5);
 const platform={...p,center:offset(q.position,q.tangent,0,p.side*p.centerOffsetM,q.position[1]+p.datumOffsetM),tangent:q.tangent};
 const stop={...berth,platform},guide=align.approach;
 const policy={maxRiseM:3,maxWalkGrade:.22,extension:{regionId:map.id,index:service.index}},forge=()=>buildM02Earthwork(lane,[stop],[guide],ground,(x,z)=>!allow(x,z),policy);
 const geom=forge();assert.equal(geom.benches.length,0);
 assert.deepEqual(geom.strips[0].rows.at(-1),nGround.strips[0].rows[0],"shared formation is identical at the physical boundary");
 const sample={count:0,minFootpathMarginM:Infinity,maxSupportedRiseM:0,minGroundGapM:Infinity};
 for(const strip of geom.strips)for(const row of strip.rows)for(let j=0;j<=18;j++){
   const [x,y,z]=row.left.map((v,k)=>v+(row.right[k]-v)*j/18),d=y-ground(x,z);
   assert(allow(x,z)&&d>=-.012&&d<=3,"new cross section touches protected or unfounded soil");
   sample.count++;sample.minGroundGapM=Math.min(sample.minGroundGapM,d);
   sample.maxSupportedRiseM=Math.max(sample.maxSupportedRiseM,d);sample.minFootpathMarginM=Math.min(sample.minFootpathMarginM,path(x,z));
 }
 const west=geom.approaches[0].landAt,land=align.oldTrail,dx=land[0]-west[0],dz=land[1]-west[2],lengthM=Math.hypot(dx,dz);
 assert(Math.abs(dist(...land)-91)<.19&&lengthM>=.62&&lengthM<=14);
 const ho=(a,b)=>{
  const x=west[0]+dx/lengthM*a-dz/lengthM*b,z=west[2]+dz/lengthM*a+dx/lengthM*b;
  assert(native(x,z),"old path access touches protected ground, open water or another object");
  return ground(x,z);
 };
 const m=Math.ceil(lengthM/.18),walk=lengthM/m;
 let slope=0,cross=0;
 for(let i=0;i<=m;i++){
   cross=Math.max(cross,Math.abs(ho(i*walk,.35)-ho(i*walk,-.35))/.70);
   if(i)for(const off of [-.35,0,.35])slope=Math.max(slope,Math.abs(ho(i*walk,off)-ho((i-1)*walk,off))/walk);
 }
 // The .22 construction gate above is unchanged. This separately describes
 // untouched original grass/the existing path, not new finished grading.
 assert(slope<=.58&&cross<=.46);
 const dry={stopId:berth.id,endXYZ:[land[0],ground(...land)+.05,land[1]],connectsTo:"OLD_WEST_RING_FOOTPATH",lengthM,maxGrade:slope,maxCrossfall:cross,
   region:area(land[0],land[1],ground(...land)),nativePathDistanceM:path(...land)};
 const grid=align.registrationGrid,witness=surveyM02TerrainWaterRoad(grid,10.35,height,path,(x,z,h)=>waters.surface(x,z,h));
 const protectedOld={grid,hour:10.35,totalSamples:witness.totalSamples,wetSamples:witness.wetSamples,terrainWaterRoadSha256:sha(witness.canonical)};
 const atlas=composeRailServiceAtlas(service.index,service.order);
 const gate={indexFingerprint:service.index.fingerprint,indexGeneration:service.index.generation,regionReady:()=>true,permitsBoundary:()=>true};
 const from=service.berths[0].sM,to=service.berths.at(-1).sM,keys=[map.id,north.id,old.id];
 assert.deepEqual(railServicePlan(atlas,from,to,gate).map(r=>r.runId),[run.id,north.runs[0].id,old.runs[0].id]);
 for(const block of keys){
   assert.deepEqual(railServicePlan(atlas,from,to,{...gate,regionReady:id=>id!==block}),[]);
 }
 assert.deepEqual(railServicePlan(atlas,from,to,{...gate,permitsBoundary:()=>false}),[]);
 const stale=structuredClone(map);stale.links[0].to.fingerprint="0".repeat(64);
 await assert.rejects(compileM02ThroughService([old,north,stale],order),/版本不匹配/);
 const removed=await removeRailRegion(service.index,map.id,service.index.fingerprint);
 assert.equal(removed.fingerprint,prior.index.fingerprint);
 assert.throws(()=>buildM02Earthwork(lane,[stop],[guide],ground,()=>true,policy),/protected ground/);
 assert.throws(()=>buildM02Earthwork(lane,[stop],[guide],ground,(x,z)=>!allow(x,z),{maxRiseM:3,maxWalkGrade:.22}),/complete and distinct/);
 const route={schema:"windstars.forge.rail-earthwork.v1",alignmentSha256:sha(read(base+"alignment.json")),baseline:align.baseline.commit,map,
   construction:{stop,path:guide,verifiedGroundConnector:dry,oldStationSite:area(platform.center[0],platform.center[2],platform.center[1])},pendingRegion:align.target.id};
 const works={schema:"windstars.m02.silver-foothills-earthwork.v1",fixtureSha256:sha(wire(route)),...geom,
   protectedOld,measuredLengthM:lane.lengthM,dryGroundLinks:[dry],ports:ends,sample};
 const directions=[];
 for(const p of align.comparison){
  const [X,Y,Z]=p.target.map((w,k)=>w-p.source[k]),range=Math.hypot(X,Z),n=Math.ceil(range/.45);
  const r={id:p.id,source:p.source,target:p.target,planDistanceM:range,averageAbsGrade:Math.abs(Y)/range,gradeOnlyLowerM:Math.abs(Y)/.16,
   samples:n+1,wet:0,reserved:0,object:0,nearOldFootpath:0,offWorld:0,straightCutMaxM:0,straightRiseMaxM:0};
  for(let i=0;i<=n;i++){
   const x=p.source[0]+X*i/n,z=p.source[2]+Z*i/n,y=p.source[1]+Y*i/n,g=ground(x,z);
   r.wet+=Number(!!wet(x,z));r.reserved+=Number(reserved(x,z));r.object+=Number(exists(x,z));
   r.nearOldFootpath+=Number(path(x,z)<2);r.offWorld+=Number(!withinWorld(x,z));
   r.straightCutMaxM=Math.max(r.straightCutMaxM,g-y);r.straightRiseMaxM=Math.max(r.straightRiseMaxM,y-g);
  }
  directions.push(r);
 }
 const f={schema:"windstars.m02.silver-foothills-forge.v1",scope:"Surveyed first built extension to a second old route: no Silver Ridge rail link fabricated.",directions,oldBaseline:align.baseline,
   target:align.target,pending:"Silver Ridge port and remaining earthworks NOT BUILT; the newly exposed and original east ports are closed in play.",
   opts:{gaugeM:run.gaugeM,grade:Math.max(...lane.edges.map(e=>e.grade)),minRadiusM:Math.min(...lane.edges.map(e=>e.radius??Infinity))},
   newM:lane.lengthM,totalM:service.line.routes.main.lengthM,stationCount:service.berths.length,berths:service.berths,sample,protectedOld,apron:geom.approaches[0],
   link:seam.link,port:ends.find(p=>p.end==="start"),nativeConnection:dry,oldRegionFootprintUnchanged:kept,
   negativeSurvey:{unfeatheredSlopeDescription:"New apron is checked at 22%; untouched terrain toward ring is separated. Conventional down-feathered apron alternatives failed land/crossfall, retained in candidate survey.",screened:3375,coarseMeetsRailDeck:313,unsuccessfulConventionalAprons:6063},
   negatives:["stale old pin","missing authorized link","protected footprint","each unavailable service region","closed rail boundary"],
   L2:"NOT RUN BY FORGE",android:"NOT RUN"};
 for(const [p,src] of [[base+"route.json",route],[base+"earthwork.json",works],["checks/m02/silver-foothills-forge.json",f]]){
   const bytes=JSON.stringify(src,null,2)+"\n";if(emit)write(p,bytes);else assert.equal(sha(read(p)),sha(bytes),"not the measured deterministic build: "+p);
   console.log(sha(bytes),p);
 }
 console.log({newM:f.newM,totalM:f.totalM,port:f.port.position,apron:f.apron,trail:f.nativeConnection,options:f.opts});
}finally{delete globalThis.location;delete globalThis.sessionStorage;await v.close();}
