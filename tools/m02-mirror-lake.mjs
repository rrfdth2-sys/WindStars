// node tools/m02-mirror-lake.mjs <pinned field districts.json> [--emit]
// Forge input is a surveyed L0 alignment; the world, S4, buffers, cart,
// terrain and existing protected roads are not replicated or overridden.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import {createServer} from 'vite';
import {resolve} from 'node:path';
import {serializeProtectedFootprint as wire} from '../src/cartography/m02-template-protected.ts';
const field=process.argv[2], emit=process.argv[3]==='--emit';
const sha=s=>createHash('sha256').update(s).digest('hex');
const artifact='studio/examples/m02/mirror-lake.';
const recipe=JSON.parse(read(artifact+'alignment.json'));
assert.equal(sha(read(field)),recipe.districtsSha256);
const districts=JSON.parse(read(field));
globalThis.location={search:'?studio=2'};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts,id:'creekwind',start:districts.find(x=>x.id==='creekwind').start})};
const server=await createServer({root:resolve('.'),configFile:false,logLevel:'error',appType:'custom',
  server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},
  define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
try{
 const {height,path,area,reserved}=await server.ssrLoadModule('/src/land.ts');
 const {waters}=await server.ssrLoadModule('/src/cartography/water/map.ts');
 const {withinWorld}=await server.ssrLoadModule('/src/cartography/active.ts');
 const {buildM02Earthwork,offset}=await server.ssrLoadModule('/studio/forge/m02-earthwork.ts');
 const {compileFixedRailLane}=await server.ssrLoadModule('/src/cartography/rail-line.ts');
 const {railRegistry,emptyRailRegions}=await server.ssrLoadModule('/src/cartography/rail-region.ts');
 const plots=JSON.parse(read('src/world/plots.json'));
 // Conservative 2D exclusions: don't remove an existing stem or stone for
 // construction. Existing buildings in valley.ts and the quay are exclusion
 // areas even before their runtime colliders can be probed.
 const houses=[[30,71,1.11],[43,68,1.38],[49,79,.87],[29,84,.74],[89,34,.93],[117,-2,.82],[-55,-65,.87],[-69,-78,1.2],[-34,-81,.82]];
 const sites=[...houses.map(([x,z,s])=>[x,z,s*5.7]),[38,76,22],...plots.plants.map(([x,z,s])=>[x,z,s*1.45+.35]),...plots.stones.map(([x,z,s])=>[x,z,s*.85+.3])];
 const blocked=(x,z)=>sites.some(([a,b,r])=>(a-x)**2+(b-z)**2<r*r);
 const dry=(x,z)=>withinWorld(x,z)&&!reserved(x,z)&&!blocked(x,z)&&!waters.surface(x,z,10.35);
 const protect=(x,z)=>!dry(x,z)||path(x,z)<2;
 // Same 1 m original-world vertex grid and SE/SW split as Physics.stream.
 const mesh=(x,z)=>{
   const a=Math.floor(x),b=Math.floor(z),i=x-a,j=z-b, y1=height(a+1,b),y2=height(a,b+1);
   return i+j<1?(1-i-j)*height(a,b)+i*y1+j*y2:(i+j-1)*height(a+1,b+1)+(1-i)*y2+(1-j)*y1;
 };
 const {id,runId,edges,stops:names}=recipe;
 const run={id:runId,layer:'L0',direction:'both',gaugeM:1.06,maxGrade:.16,minRadiusM:6,edges};
 const lane=compileFixedRailLane('main',edges,run.maxGrade,run.minRadiusM,0);
 assert.equal(lane.edges.length,3);
 const stops=names.map(({id,title},i)=>({id,title,runId,sM:i?lane.lengthM-3.6:3.6}));
 const map={schema:'windstars.rail.region.v1',id,revision:1,world:'windstars',units:'m',north:'-Z',runs:[run],stops,
  lines:[{id:id+'.service',title:'镜月湖观景线',runs:[runId]}],devices:[],
  ports:['start','end'].map((end,i)=>({id:id+(i?'.east':'.north'),runId,end})),links:[],resources:[]};
 const stationPlan=stops.map(({id,title,sM})=>{
   const q=lane.at(sM),center=offset(q.position,q.tangent,0,-2.02,q.position[1]+.50);
   assert.equal(area(center[0],center[2],center[1]),1,'station outside existing Mirror Lake');
   return {id,title,sM,platform:{side:-1,centerOffsetM:2.02,widthM:1.26,lengthM:5.9,datumOffsetM:.5,center,tangent:q.tangent}};
 });
 const paths=names.map((q,i)=>({stopId:q.id,nose:i?'east':'west',waypoints:q.waypoints,leadM:2,landingFeatherM:2,anchorId:q.anchorId}));
 const build=()=>buildM02Earthwork(lane,stationPlan,paths,mesh,protect,{maxRiseM:3,maxWalkGrade:.22});
 const raw=build();
 assert.equal(raw.benches.length,0,'surface relief not authorized in this recipe');
 assert.equal(raw.strips.length,5);
 // The original Forge sample tagged every formation with its own demo ID.
 // Scope only this generated ID; never republish a Creekwind identity here.
 raw.strips[0].id=runId+'.formation';
 const limits={minRoadMarginM:Infinity,wetHits:0,maxRiseM:0,checks:0};
 for(const strip of raw.strips)for(const row of strip.rows)for(let j=0;j<=14;j++){
   const [x,y,z]=row.left.map((v,k)=>v+(row.right[k]-v)*j/14);
   limits.checks++;limits.minRoadMarginM=Math.min(limits.minRoadMarginM,path(x,z));
   limits.wetHits+=Number(!!waters.surface(x,z,10.35));
   limits.maxRiseM=Math.max(limits.maxRiseM,y-mesh(x,z));
   assert(!protect(x,z)&&y-mesh(x,z)>=-.012&&y-mesh(x,z)<=3,'dry founded cross section '+strip.id);
 }
 const witnesses=[];
 for(let n=0;n<=Math.ceil(lane.lengthM/.40);n++){
   const sM=lane.lengthM*n/Math.ceil(lane.lengthM/.40), q=lane.at(sM);
   let dist=0;
   while(dist<=16){
     const [x,,z]=offset(q.position,q.tangent,0,dist);
     const w=waters.surface(x,z,10.35);
     if(w?.body.id==='moon-lake'&&w.depth>0){witnesses.push({sM,dist});break;}
     dist+=.1;
   }
 }
 assert(witnesses.length===1+Math.ceil(lane.lengthM/.4),'cannot see the true lake along all sampled normals');
 const dryGroundLinks=raw.approaches.map((approach,i)=>{
   const [a,,b]=approach.landAt,check=(length,bearing)=>{
     const theta=bearing*Math.PI/180,dx=Math.cos(theta),dz=Math.sin(theta);
     const q=(t,d=0)=>[a+t*dx-d*dz,b+t*dz+d*dx];
     let maxGrade=0,cross=0;
     for(let k=0,n=Math.ceil(length/.2);k<n;k++){
       const t=k*length/n;
       for(const o of [-.35,0,.35]){
         const p=q(t,o),p2=q(t+length/n,o);if(!dry(...p)||!dry(...p2))return;
         maxGrade=Math.max(maxGrade,Math.abs(mesh(...p2)-mesh(...p))*n/length);
       }
       cross=Math.max(cross,Math.abs(mesh(...q(t,.35))-mesh(...q(t,-.35)))/.7);
       if(maxGrade>.22||cross>.22)return;
     }
     const [x,z]=q(length);
     if(!i&&path(x,z)>.21)return;
     const endXYZ=[x,mesh(x,z)+.05,z];
     return {stopId:approach.stopId,endXYZ,maxGrade,cross,lengthM:length,connectsTo:i?'DRY_BANK_ONLY':'OLD_RING_FOOTPATH',
       region:area(x,z,endXYZ[1]),nativePathDistanceM:path(x,z)};
   };
   const out=names[i].landingChoices.map(([len,bearing])=>check(len,bearing)).find(Boolean);
   assert(out,'no legal dry connector '+i);
   return out;
 });
 assert.equal(dryGroundLinks[0].region,0);
 const construction={protectedRegion:'windstars.base.site.mirror',noGroundEdits:true,bothUnlinkedPortsClosed:true,
 stops:stationPlan,paths,naturalRoadEnds:[dryGroundLinks[0].endXYZ.concat('L0')]};
 const route={schema:'windstars.forge.rail-earthwork.v1',scope:'ISOLATED_REGIONAL_CANDIDATE',
  surveySource:recipe.source,alignmentSha256:sha(read(artifact+'alignment.json')),map,construction};
 const registry=railRegistry(await emptyRailRegions('world')),idx=await registry.register(map,registry.read().fingerprint);
 assert.equal(idx.links.length,0);assert.equal(idx.regions.length,1);
 const rows=[],grid=[25,88,-84,-25,1];let wetSamples=0;
 const [x0,x1,z0,z1,step]=grid;
 for(let x=x0;x<=x1;x+=step)for(let z=z0;z<=z1;z+=step){
   const y=height(x,z),w=waters.surface(x,z,10.35);
   if(w?.body.id==='moon-lake')wetSamples++;
   rows.push([y,path(x,z),w?[w.body.id,w.depth,w.bedY,w.surfaceY]:null]);
 }
 assert(wetSamples>100);
 const earth={schema:'windstars.forge.rail-earthwork-ground.v1',fixtureSha256:sha(wire(route)),stage:'STATIC_ISOLATED_GEOMETRY',
  source:recipe.source,...raw,dryGroundLinks,measuredLengthM:lane.lengthM,ports:idx.regions[0].ports,
  maxRailGrade:Math.max(...lane.edges.map(e=>e.grade)),minRadiusM:Math.min(...lane.edges.map(e=>e.radius??Infinity)),
  shore:{samples:witnesses.length,minDistanceM:Math.min(...witnesses.map(r=>r.dist)),maxDistanceM:Math.max(...witnesses.map(r=>r.dist))},
  surface:limits,protectedOld:{grid,hour:10.35,totalSamples:rows.length,wetSamples,terrainWaterRoadSha256:sha(wire(rows))}};
 const rejected=[['town house mounts',()=>assert(!protect(30,71))],['old road overlap',()=>assert(!protect(...[dryGroundLinks[0].endXYZ[0],dryGroundLinks[0].endXYZ[2]]))],
  ['wet bed',()=>assert(!protect(35,-45))],['incomplete apron',()=>buildM02Earthwork(lane,stationPlan,paths.slice(1),mesh,protect,{maxRiseM:3,maxWalkGrade:.22})],
  ['broken rail seam',()=>{const bad=structuredClone(edges);bad[1].points[0][1]+=.20;compileFixedRailLane('main',bad,.16,6,0)}]];
 for(const [,negative] of rejected)assert.throws(negative);
 const log={lane:runId,lengthM:lane.lengthM,grades:[earth.maxRailGrade,earth.measurements.maxApproachGrade],
   dryGroundLinks,shore:earth.shore,surface:limits,protectedOld:earth.protectedOld,
   rejected:rejected.map(([why])=>why),closedPorts:earth.ports,stationAnchors:idx.regions[0].stopAnchors,android:'NOT RUN',liveRide:'NOT RUN by static survey'};
 for(const [path,value] of [[artifact+'route.json',route],[artifact+'earthwork.json',earth],['checks/m02/mirror-lake-forge.json',log]]){
   const bytes=JSON.stringify(value,null,value===earth?0:2)+'\n';
   if(emit)write(path,bytes);else assert.equal(sha(read(path)),sha(bytes),'generated output drift: '+path);
   console.log(sha(bytes),path);
 }
 console.log('PASS existing Forge 1.06m isolated shore formation',lane.lengthM,limits,dryGroundLinks);
}finally{delete globalThis.location;delete globalThis.sessionStorage;await server.close();}
