// Isolated Web construction. Explicit field pin, native +Y world coordinates.
// node tools/m02-ridge-tide.mjs <verified-field-dir> studio/examples/m02
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync as read,writeFileSync as write,mkdirSync} from "node:fs";
import {resolve,join} from "node:path";
import {createServer} from "vite";
const [base,out=".studio-build/ridge-tide"]=process.argv.slice(2);
const digest=b=>createHash("sha256").update(b).digest("hex");
const job=JSON.parse(read("studio/examples/m02/ridge-tide.inputs.json"));
const districts=read(join(base,"districts.json"));
assert.equal(digest(districts),job.terrain,"unsurveyed field");
assert.equal(job.gaugeM,1.06);
mkdirSync(out,{recursive:true});
const emit=(name,o)=>{
  const data=JSON.stringify(o)+"\n";write(join(out,name),data);return digest(data);
};
const D=JSON.parse(districts),d=D.find(q=>q.caveStudy);
globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:D,id:d.id,start:d.start})};
const srv=await createServer({root:resolve("."),configFile:false,logLevel:"error",appType:"custom",
  server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},
  define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"}});
try{
 const {height,reserved,riverPass,path}=await srv.ssrLoadModule("/src/land.ts");
 const {withinWorld}=await srv.ssrLoadModule("/src/cartography/active.ts");
 const {waters}=await srv.ssrLoadModule("/src/cartography/water/map.ts");
 const {cellAt}=await srv.ssrLoadModule("/src/cartography/cells.ts");
 const {plotsClear}=await srv.ssrLoadModule("/src/world/strata.ts");
 const {wayNodes}=await srv.ssrLoadModule("/src/cartography/wayfinding.ts");
 const {buildM02Earthwork,offset}=await srv.ssrLoadModule("/studio/forge/m02-earthwork.ts");
 const {compileFixedRailLane}=await srv.ssrLoadModule("/src/cartography/rail-line.ts");
 const {railRegistry,emptyRailRegions}=await srv.ssrLoadModule("/src/cartography/rail-region.ts");
 const P=JSON.parse(read("src/world/plots.json"));
 const O=[...P.stones.map(([x,z,k])=>[x,z,.8*k,k+1.3]),...P.plants.map(([x,z,k])=>[x,z,.34*k,2.4*k])].filter(([x,z,r,pad])=>!plotsClear(x,z)&&!riverPass?.clear(x,z,pad));
 const keep=d.caveStudy.regional.cuts.find(f=>f.target==="tide-hall").localKeep;
 const index=railRegistry(await emptyRailRegions("world"));
 const regions=[],negatives=[];
 for(const p of job.entries){
  const id=p.id,runId=id+".run",underground=p.layer==="L-2", edges=p.points.map((points,i)=>({id:runId+".e"+i,points}));
  assert(underground||p.layer==="L0");
  const lane=compileFixedRailLane("main",edges,.16,6,p.inset);
  const stops=p.ends.map((title,i)=>({id:id+"."+["a","b"][i],title,runId,sM:i?lane.lengthM-p.inset:p.inset}));
  const map={schema:"windstars.rail.region.v1",id,revision:1,world:"windstars",units:"m",north:"-Z",
   runs:[{id:runId,layer:p.layer,direction:"both",gaugeM:job.gaugeM,maxGrade:.16,minRadiusM:6,edges}],stops,
   lines:[{id:id+".service",title:p.title,runs:[runId]}],devices:[],ports:["start","end"].map(end=>({id:runId+"."+end,runId,end})),links:[],resources:[]};
  const decks=stops.map(s=>{
   const {position:q,tangent:t}=lane.at(s.sM);
   return {...s,platform:{side:p.side,centerOffsetM:2.02,widthM:1.26,lengthM:p.platformLength,datumOffsetM:p.datum,center:offset(q,t,0,p.side*2.02,q[1]+p.datum)}};
  });
  const paths=p.paths.map((a,i)=>({...a,anchorId:p.anchor,stopId:stops[i].id}));
  const base=(x,z)=>underground?cellAt(x,z)?.floor(x,z):height(x,z);
  const ops=O.filter(([x,z])=>Math.hypot(x-p.foot[0][0],z-p.foot[0][2])<lane.lengthM+35);
  const margins={};let probes=0;
  const minimum=(key,n)=>{margins[key]=Math.min(margins[key]??Infinity,n);return n};
  const locked=(x,z)=>{
   probes++;
   const c=cellAt(x,z);
   if(!withinWorld(x,z))return true;
   if(!underground)return reserved(x,z)||!!c?.open||!!waters.surface(x,z)||path(x,z)<1.45||ops.some(([u,v,k])=>Math.hypot(x-u,z-v)<k+.48);
   if(!c||c.id!=="tide-hall"||c.layer!==p.layer||c.shaft||c.open||c.exit)return true;
   const y=c.floor(x,z);
   if([.05,.65,1.6,2.46].some(h=>waters.sample({x,y:y+h,z},10.35,.035)))return true;
   if(keep.some(([a,b,r])=>minimum("keepM",Math.hypot(x-a,z-b)-r)<.05))return true;
   for(const a of [-109,-101,-93,-85])for(const b of [-204,-194])if(minimum("pierM",Math.hypot(x-a,z-b)-.56*1.21)<.05)return true;
   return minimum("rockCoverM",height(x,z)-y-c.height)<6.50||minimum("rideRoofM",y+c.height-p.points[0][0][1]-2.46)<.05;
  };
  const options={maxWalkGrade:.22,maxRiseM:1.55,terrainMarginM:.018,formation:{id:id+".formation",halfWidths:()=>[1.38,1.38]}};
  const E=buildM02Earthwork(lane,decks,paths,base,locked,options);
  assert(!E.benches.length&&E.measurements.maxBenchCutM===0);
  // Interior samples of the moving cuboid including the host query margin;
  // the runtime also casts the true rotated body in Rapier on each movement.
  const n=Math.ceil((stops[1].sM-stops[0].sM)/.2);
  for(let j=0;j<=n;j++){
   const {position:q,tangent:t}=lane.at(stops[0].sM+(stops[1].sM-stops[0].sM)*j/n);
   for(const u of [-1.722,0,1.722])for(const v of [-1.167,0,1.167]){
    const [x,y,z]=offset(q,t,u,v);
    assert(!locked(x,z)&&minimum("railGroundM",y-base(x,z))>.05,"vehicle envelope crosses old works or ground");
   }
  }
  const dryGroundLinks=E.approaches.map((a,i)=>{
   const endXYZ=p.foot[i];
   let nodeId=null;
   if(underground){
    nodeId=i?"tide":"tide-in";const w=wayNodes[nodeId];assert.deepEqual([w.x,w.y,w.z],endXYZ);
   }
   assert(Math.abs(base(endXYZ[0],endXYZ[2])-endXYZ[1])<.001,"old landing drifted");
   const walk=underground?[[a.landAt[0],endXYZ[1],endXYZ[2]]]:[];
   const legs=[endXYZ,...walk,a.landAt];
   for(let k=1;k<legs.length;k++){
    const [x,,z]=legs[k-1],dx=legs[k][0]-x,dz=legs[k][2]-z,l=Math.hypot(dx,dz),n=Math.ceil(l/.10);
    let prev=base(x,z);
    for(let j=1;j<=n;j++){
     const u=x+dx*j/n,v=z+dz*j/n,next=base(u,v);
     assert(Math.abs(next-prev)*n<=.22*l+1e-6&&!locked(u,v),"prior walking approach obstructed");
     prev=next;
    }
   }
   return {stopId:a.stopId,endXYZ,nodeId,walk};
  });
  const bad=(label,fn,pattern)=>{
   assert.throws(fn,e=>{negatives.push({id,label,error:e.message});return pattern.test(e.message)});
  };
  bad("denied ground",()=>buildM02Earthwork(lane,decks,paths,base,()=>true,options),/protected/);
  bad("undersized formation",()=>buildM02Earthwork(lane,decks,paths,base,locked,{...options,formation:{id:id+".bad",halfWidths:()=>[.4,1.38]}}),/formation width/);
  if(underground){
   const long=compileFixedRailLane("main",[{id:id+".overreach",points:[0,1/3,2/3,1].map(u=>[-102.22+14.54*u,-25.936,-196.22])}],.16,6,p.inset);
   assert.equal(cellAt(-87.87917808219,-194.84).id,"drowned-river");
   bad("rejected 14.54m extension into drowned-river",()=>buildM02Earthwork(long,decks,paths,base,(x,z)=>cellAt(x,z)?.id!=="tide-hall",options),/protected/);
  }
  const prefix=id.slice(4);
  const route=emit(prefix+".route.json",{schema:"windstars.forge.rail-earthwork.v1",map,construction:{stops:decks,paths}});
  const works=emit(prefix+".earthwork.json",{...E,dryGroundLinks,fixtureSha256:route,terrain:job.terrain});
  const live=(await index.register(map,index.read().fingerprint)).regions.find(r=>r.id===id);
  assert(live&&Math.abs(live.runs[0].lengthM-lane.lengthM)<1e-6&&!index.read().links.length);
  regions.push({id,revision:live.revision,title:p.title,layer:p.layer,gaugeM:job.gaugeM,
   fingerprint:live.fingerprint,routeSha256:route,worksSha256:works,runs:map.runs,
   measuredLengthM:lane.lengthM,berthDistanceM:stops[1].sM-stops[0].sM,loop:false,access:p.access,
   stops:live.stopAnchors,ports:live.ports.map(port=>({...port,authorized:false})),links:[],
   probes,minimum:margins,measurements:E.measurements,dryGroundLinks});
  console.log(id,lane.lengthM,probes,margins);
 }
 console.log(emit("ridge-tide.manifest.json",{schema:"windstars.forge.branch-atlas.v1",source:job.source,terrain:job.terrain,scope:"isolated Web: surveyed, generated; see separate runtime receipts",units:"m",north:"-Z",regions,links:[],negatives,android:"NOT RUN",signing:"NOT RUN"}));
}finally{await srv.close()}
