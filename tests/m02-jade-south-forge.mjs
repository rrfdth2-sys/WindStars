import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import{fileURLToPath,pathToFileURL}from'node:url';
import{createServer}from'vite';
import{buildM02Earthwork}from'../studio/forge/m02-earthwork.ts';
const [geography,districtFile,compilerFile,out]=process.argv.slice(2);
assert(geography&&districtFile&&compilerFile&&out);
const here=path.dirname(fileURLToPath(import.meta.url)),read=p=>fs.readFileSync(p),sha=b=>createHash('sha256').update(b).digest('hex');
const raw=read(path.resolve(here,'../checks/m02/jade-south.route.json')),F=JSON.parse(raw),R=F.map.runs[0],S=F.construction;
assert.equal(sha(read(districtFile)),'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4');
assert.equal(sha(read(compilerFile)),'05d0301bf6f1ea6cabf6b0d8cf5db773172a7897fc60892552c9ea7a9a219e38');
const {compileFixedRailLane}=await import(pathToFileURL(path.resolve(compilerFile)));
const lane=compileFixedRailLane('main',R.edges,.16,6,3.6);
const noLink=map=>assert(map.links.length===0&&S.bothUnlinkedPortsClosed,'unapproved artificial route link');
noLink(F.map);assert.throws(()=>noLink({...F.map,links:[{to:'m02.village-south'}]}),/unapproved artificial/);
const D=JSON.parse(read(districtFile)),creek=D.find(x=>x.id==='creekwind'),jade=D.find(x=>x.id==='jade-valley'),road=jade.ways.find(w=>w.id==='jade-trail');
globalThis.location={search:'?studio=2'};globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:D,id:creek.id,start:creek.start})};
const srv=await createServer({root:path.resolve(geography),configFile:false,appType:'custom',ssr:{noExternal:['@dimforge/rapier3d-compat']},server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:'false'},logLevel:'error'});
try{
 const{height,reserved,riverPass}=await srv.ssrLoadModule('/src/land.ts'),{withinWorld,districtAt}=await srv.ssrLoadModule('/src/cartography/active.ts');
 const{waters}=await srv.ssrLoadModule('/src/cartography/water/map.ts'),{plotsClear}=await srv.ssrLoadModule('/src/world/strata.ts');
 const P=JSON.parse(read(path.join(geography,'src/world/plots.json')));
 const O=[...P.stones.filter(a=>a[2]>.9).map(([x,z,k])=>[x,z,.8*k,k+1.3]),...P.plants.map(([x,z,k])=>[x,z,.34*k,2.4*k])].filter(([x,z,r,pad])=>!plotsClear(x,z)&&!riverPass?.clear(x,z,pad));
 const gap=(x,z)=>Math.min(...O.map(([a,b,r])=>Math.hypot(x-a,z-b)-r));
 const lock=(x,z)=>!withinWorld(x,z)||reserved(x,z)||!!waters.surface(x,z)||gap(x,z)<.09;
 const policy={maxWalkGrade:.22,maxRiseM:1.55,terrainMarginM:.018,formation:{id:R.id+'.formation',halfWidths:()=>[1.38,1.38]}};
 const data=buildM02Earthwork(lane,S.stops,S.paths,height,lock,policy);
 assert.equal(data.benches.length,0);assert(S.noGroundEdits);
 for(const p of S.stops)assert.equal(districtAt(...[p.platform.center[0],p.platform.center[2]])?.id,jade.id);
 const qa=data.approaches.map((a,i)=>{
   const A=a.landAt,B=S.naturalRoadEnds[i],L=Math.hypot(A[0]-B[0],A[2]-B[2]),nx=(B[2]-A[2])/L,nz=(A[0]-B[0])/L;
   assert(road.points.some(p=>JSON.stringify(B)===JSON.stringify(p)));
   let grade=0,obstacle=Infinity,wet=0,probes=0;
   for(const off of [-.63,-.315,0,.315,.63]){
     let h=height(A[0]+nx*off,A[2]+nz*off);
     for(let j=1;j<=100;j++){
       const u=j/100,x=A[0]+(B[0]-A[0])*u+off*nx,z=A[2]+(B[2]-A[2])*u+off*nz,y=height(x,z);
       grade=Math.max(grade,Math.abs(y-h)*100/L);h=y;obstacle=Math.min(obstacle,gap(x,z));wet+=!!waters.surface(x,z);probes++;
     }
   }
   assert(grade<=.22&&wet===0&&obstacle>.312,'original ground connector obstructed or overgrade');
   return {stopId:a.stopId,existingRoadId:road.id,from:A,to:B,naturalGroundMetres:L,fullWalkFromDeckNoseMetres:L+a.lengthM,originalGroundMaxGrade:grade,minTreeStoneGapM:obstacle,probes,wet,construction:"none on existing connection"};
 });
 const measurements={swept:0,minBottomClearM:Infinity,minSideObstacleClearM:Infinity,footingObstacleGapM:Infinity};
 for(let i=0;i<=160;i++){
  const q=lane.at(lane.lengthM*i/160);
  for(const u of [-1.722,0,1.722])for(const v of [-1.047,0,1.047]){
   const x=q.position[0]+u,z=q.position[2]+v,d=q.position[1]+.063-height(x,z);
   assert(d>.05&&gap(x,z)>.05&&!waters.surface(x,z),'swept occupied');
   measurements.swept++;measurements.minBottomClearM=Math.min(measurements.minBottomClearM,d);
   measurements.minSideObstacleClearM=Math.min(measurements.minSideObstacleClearM,gap(x,z));
  }
 }
 for(const strip of data.strips)for(const row of strip.rows)for(const u of [0,.25,.5,.75,1]){
   const x=row.left[0]*(1-u)+row.right[0]*u,z=row.left[2]*(1-u)+row.right[2]*u;
   assert(!lock(x,z),'footing occupied');
   measurements.footingObstacleGapM=Math.min(measurements.footingObstacleGapM,gap(x,z));
 }
 const short=S.paths.map((p,i)=>{const x=i?197.85:167.65,D=i?1:-1;return {...p,leadM:3.5/3,waypoints:[[x+D*7/3,202.38],[x+D*3.5,202.38]]}});
 assert.throws(()=>buildM02Earthwork(lane,S.stops,short,height,lock,policy),/approach grade or crossfall/);
 assert.throws(()=>buildM02Earthwork(lane,S.stops,S.paths,height,(x,z)=>lock(x,z)||(x>180&&x<183&&z>203),policy),/protected ground/);
 const bed=data.strips[0],ground=JSON.stringify({schema:"windstars.forge.rail-earthwork-ground.v1",fixtureSha256:sha(raw),
  stage:"STATIC_ISOLATED_GEOMETRY",source:F.surveySource,...data,measurements:{...data.measurements,...measurements},dryGroundLinks:qa,portsClosed:true,negativeCases:3,
  runtime:"NOT RUN",Android:"NOT RUN",production:"HOLD"})+'\n';
 fs.writeFileSync(out,ground);console.log(JSON.stringify({measurements,qa,ramps:data.approaches,statistics:data.measurements,bedSections:bed.rows.length}));
} finally {await srv.close();}
