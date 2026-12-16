// node tools/m02-mirror-lake.mjs <pinned field districts.json> [--emit]
// Forge input is a surveyed L0 alignment; the world, S4, buffers, cart,
// terrain and existing protected roads are not replicated or overridden.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import {createServer} from 'vite';
import {resolve} from 'node:path';
import {serializeProtectedFootprint as wire} from '../src/cartography/m02-template-protected.ts';
const field=process.argv[2], northRing=process.argv.includes('--north-ring'), emit=process.argv.includes('--emit');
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
 const naturalGroundLink=(approach,i,choices)=>{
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
   const out=choices.map(([len,bearing])=>check(len,bearing)).find(Boolean);
   assert(out,'no legal dry connector '+i);
   return out;
 };
 const dryGroundLinks=raw.approaches.map((a,i)=>naturalGroundLink(a,i,names[i].landingChoices));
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
   if(emit&&!northRing)write(path,bytes);else assert.equal(sha(read(path)),sha(bytes),'generated output drift: '+path);
   console.log(sha(bytes),path);
 }
 console.log('PASS existing Forge 1.06m isolated shore formation',lane.lengthM,limits,dryGroundLinks);
 if(northRing){
// Screen along true tangent from both closed ports; retain end nodes
// even when the next sector will require different vertical alignment.
 const spurs=earth.ports.map(port=>{
   const sign=port.end==='start'?-1:1;
   let count=0,rise=0,minRise=Infinity,minPathMargin=Infinity,last=port.position,firstBlocked=null;
   const probe=(s,v)=>offset(port.position,port.forward,s*sign,v,port.position[1]-.04);
   for(let i=1;i<=400;i++){
     const s=i*.2,vals=Array.from({length:15},(_,j)=>{
       const [x,y,z]=probe(s,(j-7)*1.38/7),h=mesh(x,z),a=y-h,d=path(x,z);
       const reason=!withinWorld(x,z)?'OUTSIDE_NATIVE_FIELD':reserved(x,z)?'RESERVED_SITE':
       blocked(x,z)?'EXISTING_OBJECT':waters.surface(x,z,10.35)?'S4_WATER':d<2?'PROTECTED_ROAD':
       a<0?'NEEDS_GRADE_OR_LOCAL_CUT':a>3?'EXCEEDS_EARTHWORK_BUDGET':null;
       return {x,y,z,h,a,d,reason};
     });
     const reject=vals.find(v=>v.reason);
     if(reject){firstBlocked={sM:s,...reject};break;}
     count+=vals.length;rise=Math.max(rise,...vals.map(t=>t.a));
     minRise=Math.min(minRise,...vals.map(t=>t.a));minPathMargin=Math.min(minPathMargin,...vals.map(t=>t.d));
     last=offset(port.position,port.forward,s*sign,0);
   }
   return {portId:port.id,portFingerprint:port.fingerprint,from:port.position,to:last,
     lengthM:count/15*.2,samples:count,maxRiseM:rise,minRiseM:minRise,minPathMargin,firstBlocked};
 });
 assert(spurs.every(p=>p.firstBlocked&&p.samples>0));
// Only the survey CLI opts in; the body of the older shoreline stays
// byte-identical. Reuse the verified detector, surface sampling and loading rules.
 const extend=JSON.parse(read('studio/examples/m02/north-ring.alignment.json'));
 const {railPortPin,surveyRailRegion,removeRailRegion}=await server.ssrLoadModule('/src/cartography/rail-region.ts');
 const {compileM02ThroughService}=await server.ssrLoadModule('/src/cartography/m02-through-service.ts');
 const {composeRailServiceAtlas,railServicePlan}=await server.ssrLoadModule('/src/cartography/rail-service-atlas.ts');
 const prior=earth.ports.find(p=>p.id===extend.to.portId);
 assert(prior&&prior.end==='start');assert.deepEqual(railPortPin(prior),extend.to);
 assert.equal(sha(read(artifact+'route.json')),extend.routeSha256);
 assert.equal(sha(read(artifact+'earthwork.json')),extend.earthworkSha256);
 const seg={id:extend.runId,layer:'L0',direction:'both',gaugeM:prior.gaugeM,maxGrade:.16,minRadiusM:6,edges:extend.edges};
 const north=compileFixedRailLane('main',seg.edges,seg.maxGrade,seg.minRadiusM,0);
 const prefix={schema:map.schema,id:extend.id,revision:1,world:map.world,units:map.units,north:map.north,runs:[seg],
   stops:[{id:extend.station.id,title:extend.station.title,runId:seg.id,sM:extend.station.sM}],
   lines:[{id:extend.id+'.service',title:extend.title,runs:[seg.id]}],devices:[],
   ports:[{id:extend.id+'.west',runId:seg.id,end:'start'},{id:extend.id+'.shore',runId:seg.id,end:'end'}],
   links:[],resources:[]};
 const endPort=(await surveyRailRegion(prefix,'world')).ports.find(h=>h.end==='end');
 const link={id:extend.id+'.join',from:railPortPin(endPort),to:extend.to};
 prefix.links.push(link);
 const order=[prefix.id,map.id],service=await compileM02ThroughService([map,prefix],order);
 const c=composeRailServiceAtlas(service.index,service.order),seam=service.seams[0];
 assert.equal(service.seams.length,1);assert(seam.link.gapM<1e-6&&seam.link.tangentDot>.999999);
 assert.equal(service.berths.length,3);assert.equal(service.berths[0].id,extend.station.id);
 assert.equal(service.index.regions[0].fingerprint,idx.regions[0].fingerprint);
 assert(Math.abs(north.lengthM+lane.lengthM-service.line.routes.main.lengthM)<1e-7);
 const gate={indexFingerprint:service.index.fingerprint,indexGeneration:service.index.generation,regionReady:()=>true,permitsBoundary:()=>true};
 const fromM=service.berths[0].sM,toM=service.berths.at(-1).sM;
 assert.deepEqual(railServicePlan(c,fromM,toM,gate).map(v=>v.runId),[seg.id,runId]);
 assert.deepEqual(railServicePlan(c,toM,fromM,gate).map(v=>v.runId),[runId,seg.id]);
 assert.deepEqual(railServicePlan(c,fromM,toM,{...gate,permitsBoundary:()=>false}),[]);
 assert.deepEqual(railServicePlan(c,fromM,toM,{...gate,regionReady:key=>key===map.id}),[]);
 await assert.rejects(compileM02ThroughService([map,prefix],[map.id,map.id]),/permutation/);
 await assert.rejects(compileM02ThroughService([map,prefix]),/adjacent/);
 const stale=structuredClone(prefix);stale.links[0].to.revision++;
 await assert.rejects(compileM02ThroughService([map,stale],order),/版本不匹配/);
 const rolled=await removeRailRegion(service.index,prefix.id,service.index.fingerprint);
 assert.equal(rolled.links.length,0);assert.equal(rolled.regions.length,1);
 assert.equal(rolled.regions[0].fingerprint,idx.regions[0].fingerprint);
 const stop=prefix.stops[0],q=north.at(stop.sM),center=offset(q.position,q.tangent,0,-2.02,q.position[1]+.5);
 const dock={id:stop.id,title:stop.title,sM:stop.sM,platform:{side:-1,centerOffsetM:2.02,widthM:1.26,lengthM:5.9,datumOffsetM:.5,center,tangent:q.tangent}};
 const policy={maxRiseM:3,maxWalkGrade:.22,extension:{regionId:prefix.id,index:service.index}};
 const buildNorth=(lane,plan=policy)=>buildM02Earthwork(lane,[dock],[extend.path],mesh,protect,plan);
 const exact=buildNorth(north);
 assert.equal(exact.benches.length,0);assert.equal(exact.strips.length,3);
 assert.throws(()=>buildNorth(north,{...policy,extension:{regionId:prefix.id,index:idx}}));
 assert.throws(()=>buildNorth(north,{maxRiseM:3,maxWalkGrade:.22}));
 assert.throws(()=>buildNorth(lane));
 const before=exact.strips[0].rows.at(-1),after=raw.strips[0].rows[0];
 assert.deepEqual(before,after);
 const checks={samples:0,wet:0,minRoadMarginM:Infinity,maxRiseM:0,minClearanceM:Infinity};
 for(const strip of exact.strips)for(const row of strip.rows)for(let j=0;j<=14;j++){
   const [x,y,z]=row.left.map((v,k)=>v+(row.right[k]-v)*j/14);
   checks.samples++;checks.minRoadMarginM=Math.min(checks.minRoadMarginM,path(x,z));
   checks.wet+=Number(!!waters.surface(x,z,10.35));checks.maxRiseM=Math.max(checks.maxRiseM,y-mesh(x,z));
   checks.minClearanceM=Math.min(checks.minClearanceM,y-mesh(x,z));
   assert(!protect(x,z)&&y-mesh(x,z)>=-.012&&y-mesh(x,z)<=3,'north corridor protection and support');
 }
 const northLink=naturalGroundLink(exact.approaches[0],0,extend.station.landingChoices);
 assert.equal(northLink.connectsTo,'OLD_RING_FOOTPATH');assert.equal(northLink.region,0);
 const samePath=Math.hypot(northLink.endXYZ[0]-dryGroundLinks[0].endXYZ[0],northLink.endXYZ[2]-dryGroundLinks[0].endXYZ[2]);
 assert(samePath>=18,'two old trail entrances cannot coincide');
 const protectedGrid=[-4,41,-89,-59,1],samples=[]; let wet=0;
 for(let x=-4;x<=41;x++)for(let z=-89;z<=-59;z++){
   const a=height(x,z),w=waters.surface(x,z,10.35);if(w?.body.id==='moon-lake')wet++;
   samples.push([a,path(x,z),w?[w.body.id,w.depth,w.bedY,w.surfaceY]:null]);
 }
 assert(wet>0);
 const route2={schema:'windstars.forge.rail-extension.v1',stage:'ADDITIVE_L0_REGIONAL_CANDIDATE',
  alignmentSha256:sha(read('studio/examples/m02/north-ring.alignment.json')),baseline:extend.source,map:prefix,
  construction:{stop:dock,path:extend.path,noGroundEdits:true,originalEntranceDistanceM:samePath}};
 const works={schema:earth.schema,fixtureSha256:sha(wire(route2)),stage:'STATIC_ISOLATED_GEOMETRY',...exact,
  measuredLengthM:north.lengthM,maxRailGrade:Math.max(...north.edges.map(e=>e.grade)),minRadiusM:Math.min(...north.edges.map(e=>e.radius??Infinity)),
  ports:service.index.regions.find(r=>r.id===prefix.id).ports,surface:checks,dryGroundLinks:[northLink],
  protectedOld:{grid:protectedGrid,hour:10.35,totalSamples:samples.length,wetSamples:wet,terrainWaterRoadSha256:sha(wire(samples))}};
 const plan={schema:'windstars.m02.north-ring.v1',status:'L1_GEOMETRY_ONLY',source:extend.source,ports:works.ports,link:seam.link,
  seam:{actualM:seam.railM,sameFoundedRow:before},berths:service.berths,additionalM:north.lengthM,totalM:service.line.routes.main.lengthM,
  terrain:checks,protectedOld:works.protectedOld,dryGroundLinks:works.dryGroundLinks,oldEntranceDistanceM:samePath,
  grade:works.maxRailGrade,minRadiusM:works.minRadiusM,apron:works.approaches[0],straightTangentSurveyOnly:spurs,
  negatives:['duplicate travel entry','missing order','stale revision','unready region','unsupported physical port','orphan berth','wrong survey','no owner'],
  rollback:'Removed owner of incoming link; base rail fingerprint and rows unchanged',android:'NOT RUN',L2:'NOT RUN by static check'};
 for(const [file,value] of [['studio/examples/m02/north-ring.route.json',route2],['studio/examples/m02/north-ring.earthwork.json',works],['checks/m02/north-ring-forge.json',plan]]){
   const bytes=JSON.stringify(value,null,value===works?0:2)+'\n';
   if(emit)write(file,bytes);else assert.equal(sha(read(file)),sha(bytes));
   console.log(sha(bytes),file);
 }
 console.log('PASS North Ring to original Mirror Lake via pinned start port',north.lengthM,checks,works.approaches);

 }
}finally{delete globalThis.location;delete globalThis.sessionStorage;await server.close();}
