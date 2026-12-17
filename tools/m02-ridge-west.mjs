// Reproducible measured continuation of the existing L0 ridge line. This never
// edits a regional donor, the world relief, a station position or the saved game.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createServer} from 'vite';
import {serializeProtectedFootprint as wire,surveyM02TerrainWaterRoad} from '../src/cartography/m02-template-protected.ts';
const f=process.argv[2],base='studio/examples/m02/',r=base+'silver-ridge.route.json',e=base+'silver-ridge.earthwork.json';
const sha=b=>createHash('sha256').update(b).digest('hex');
const terrain=sha(read(f)),oldRoute=sha(read(r)),oldWorks=sha(read(e));
assert.equal(terrain,'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4');
assert.equal(oldRoute,'4575829d42b1f5e907e7481d341862c3d6d603ab59cb23cff1e381ff77c0d8bd');
assert.equal(oldWorks,'6f4f2e822186d2f44fc1de758a146deac5218f05c7d29280ccdf6d619ab469f8');
const D=JSON.parse(read(f)),E=JSON.parse(read(e));
globalThis.location={search:'?studio=2'};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:D,id:'creekwind',start:D.find(p=>p.id==='creekwind').start})};
const s=await createServer({configFile:false,logLevel:'error',appType:'custom',server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
try{
 const {height,path,reserved}=await s.ssrLoadModule('/src/land.ts');
 const {withinWorld}=await s.ssrLoadModule('/src/cartography/active.ts');
 const {waters}=await s.ssrLoadModule('/src/cartography/water/map.ts');
 const cfg=JSON.parse(read(r)),route=cfg.map.runs[0],last=route.edges.at(-1).points;
 const p=last[3],dx=p[0]-last[2][0],dz=p[2]-last[2][2],len=Math.hypot(dx,dz),d=[dx/len,dz/len],n=[-d[1],d[0]];
 const plots=JSON.parse(read('src/world/plots.json'));
 // Cross-check the authored height against the actual 1 m terrain triangles.
 const q=(x,z)=>{
   const a=Math.floor(x),b=Math.floor(z),i=x-a,j=z-b;
   return i+j<=1?(1-i-j)*height(a,b)+i*height(a+1,b)+j*height(a,b+1):
     (i+j-1)*height(a+1,b+1)+(1-i)*height(a,b+1)+(1-j)*height(a+1,b);
 };
 const {buildM02Earthwork,offset}=await s.ssrLoadModule("/studio/forge/m02-earthwork.ts");
 const {compileFixedRailLane}=await s.ssrLoadModule("/src/cartography/rail-line.ts");
 const {compileM02ThroughService}=await s.ssrLoadModule("/src/cartography/m02-through-service.ts");
 const {railPortPin,surveyRailRegion,removeRailRegion}=await s.ssrLoadModule("/src/cartography/rail-region.ts");
 const {composeRailServiceAtlas,railServicePlan}=await s.ssrLoadModule("/src/cartography/rail-service-atlas.ts");
 const {plants,stones}=plots;
 const objects=[...plants.map(([x,z,v])=>[x,z,1.45*v+.35]),...stones.map(([x,z,v])=>[x,z,.85*v+.30])].filter(([x,z,v])=>Math.hypot(x-p[0],z-p[2])<82+v);
 const protectedAt=(x,z)=>!withinWorld(x,z)||!!reserved(x,z,.15)||!!waters.surface(x,z,10.35)||path(x,z)<2.15||objects.some(([a,b,v])=>(x-a)**2+(z-b)**2<v*v);
 const xyz=(a,y,w=0)=>[p[0]+a*d[0]+w*n[0],p[1]+y,p[2]+a*d[1]+w*n[1]];
 // [port-tangent metres, height delta m, signed rise/run, lateral m].
  // Match the old horizontal steel, gain the dry rock shoulder and drift
  // inward to avoid the tree at tangent 39.84 m. Flat terminal + overrun.
  // Ease the terminal trough over 3.5 m instead of 2 m: the shorter transition
 // blocked an actual 0.26 m swept lookahead against the running head.
 const profile=[[0,0,0,0],[3.2,.248,.155,0],[22,3.162,.155,0],[26,3.472,0,0],[29,3.472,0,0],[40,3.05,0,-1.6],[44,2.94,-.085,-1.6],[48,2.39,-.15,-1.6],[49.5,2.165,-.15,-1.6],[53,1.9025,0,-1.6],[60,1.9025,0,-1.6]];
 const id='m02.ridge-west',runId=id+'.run',edges=profile.slice(1).map(([a,y,h,w],i)=>{
  const [b,t,m,z]=profile[i],l=(a-b)/3;
  return {id:runId+'.e'+i,points:[xyz(b,t,z),xyz(b+l,t+m*l,z),xyz(a-l,y-h*l,w),xyz(a,y,w)]};
 });
 const old=cfg.map,lane=compileFixedRailLane("main",edges,.16,6,0),berth={id:id+'.bench',title:'岭西观景站',runId,sM:lane.lengthM-3.6};
 const map={...old,id,runs:[{...route,id:runId,edges}],stops:[berth],lines:[{id:id+".service",title:"银月岭西段",runs:[runId]}],ports:["start","end"].map(end=>({id:runId+"."+end,runId,end})),links:[]};
 const ends=(await surveyRailRegion(map,"world")).ports,prior=await surveyRailRegion(old,'world');
 map.links.push({id:id+'.join',from:railPortPin(prior.ports.find(v=>v.end==='end')),to:railPortPin(ends.find(v=>v.end==='start'))});
 const service=await compileM02ThroughService([old,map]);
 const policy={maxWalkGrade:.22,maxRiseM:3,extension:{regionId:map.id,index:service.index}};
 const pt=lane.at(berth.sM),side=-1,platform={side,centerOffsetM:2.02,widthM:1.26,lengthM:5.9,datumOffsetM:.5,center:offset(pt.position,pt.tangent,0,side*2.02,pt.position[1]+.5)};
 const stop={...berth,platform};
 const plan=(a,w)=>{const [x,,z]=xyz(a,0,w);return [x,z]};
 const guide={nose:"west",leadM:1.5,landingFeatherM:.75,waypoints:[plan(50,-3.62),plan(47,-3.62)],anchorId:"windstars.base.site.silver",stopId:stop.id};
 const forge=(g=guide,ground=q,guard=protectedAt,ctl=policy)=>buildM02Earthwork(lane,[stop],[g],ground,guard,ctl);
 const works=forge(guide,height),facets=forge();
 assert.equal(works.benches.length+facets.benches.length,0);
 assert.deepEqual(works.strips[0].rows[0],E.strips[0].rows.at(-1),'old bed seam shifted');
 assert.deepEqual(works.strips[0].rows[0].left,facets.strips[0].rows[0].left);
 assert.deepEqual(service.index.regions[0].fingerprint,prior.fingerprint);
 assert.equal(service.seams.length,1);
 assert(service.seams[0].link.gapM<1e-8&&service.seams[0].link.tangentDot>.9999999);
 const survey={samples:0,minGapM:Infinity,maxGapM:0,maxPierGapM:0,minOldPathM:Infinity,maxAnalyticErrorM:0};
 for(const strip of works.strips)for(const row of strip.rows)for(let j=0;j<=18;j++){
   const [x,y,z]=row.left.map((w,i)=>w+(row.right[i]-w)*j/18),g=q(x,z),gap=y-g;
   assert(!protectedAt(x,z)&&gap>=-.012&&gap<=3,'strip crosses protected ground or violates fill budget');
   survey.samples++;
   survey.minGapM=Math.min(survey.minGapM,gap);
   survey.maxGapM=Math.max(survey.maxGapM,gap);
   survey.minOldPathM=Math.min(survey.minOldPathM,path(x,z));
   survey.maxAnalyticErrorM=Math.max(survey.maxAnalyticErrorM,Math.abs(g-height(x,z)));
   if(j===0||j===18){
     const footing=Math.min(y-.06,(j?row.rightGroundY:row.leftGroundY)-.024);
     survey.maxPierGapM=Math.max(survey.maxPierGapM,footing-g);
     assert(footing<=g,'unfounded retaining wall');
   }
 }
 const grid=[-174,-113,-242,-204,1],hour=10.35;
 const witness=surveyM02TerrainWaterRoad(grid,hour,height,path,(x,z,h)=>waters.surface(x,z,h));
 const guard={grid,hour,samples:witness.totalSamples,sha256:sha(witness.canonical)};
 const atlas=composeRailServiceAtlas(service.index,service.order);
 const gate={indexFingerprint:service.index.fingerprint,indexGeneration:service.index.generation,
   regionReady:()=>true,permitsBoundary:()=>true};
 const from=service.berths[0].sM,to=service.berths.at(-1).sM;
 for(const [a,b,want] of [[from,to,[route.id,runId]],[to,from,[runId,route.id]]]){
    assert.deepEqual(railServicePlan(atlas,a,b,gate).map(k=>k.runId),want);
    for(const deny of [old.id,id])assert.deepEqual(railServicePlan(atlas,a,b,{...gate,regionReady:k=>k!==deny}),[]);
    assert.deepEqual(railServicePlan(atlas,a,b,{...gate,permitsBoundary:()=>false}),[]);
 }
 const stale=structuredClone(map);stale.links[0].from.fingerprint='0'.repeat(64);
 await assert.rejects(compileM02ThroughService([old,stale]),/版本不匹配/);
 const restored=await removeRailRegion(service.index,id,service.index.fingerprint);
 assert.equal(restored.regions.length,1);assert.equal(restored.regions[0].fingerprint,prior.fingerprint);assert.equal(restored.links.length,0);
 assert.throws(()=>forge(guide,height,()=>true),/protected ground/);
 assert.throws(()=>forge(guide,height,protectedAt,{...policy,maxRiseM:.35}),/lacks surface/);
 assert.throws(()=>forge(guide,height,protectedAt,{maxWalkGrade:.22,maxRiseM:3}),/complete and distinct/);
 const pack={schema:'windstars.m02.ridge-west.v1',terrain,oldRoute,oldWorks,map,stop,guide,guard,
   additionM:lane.lengthM,oldM:service.order[0].s1,fullM:service.line.routes.main.lengthM,
   ...works,externalPort:{...ends.find(p=>p.end==='end'),authorized:false}};
 const report={scope:'Isolated L0 upper ridge, no connection to Tide or Foothill. No additional cart or loop.',
   sha256:sha(wire(pack)),terrain,oldRoute,oldWorks,guard,profile,additionM:pack.additionM,fullM:pack.fullM,
   registered:service.berths,link:service.seams[0].link,maxGrade:Math.max(...lane.edges.map(e=>e.grade)),
   minRadiusM:Math.min(...lane.edges.map(e=>e.radius??Infinity)),fill:works.measurements,terrainCrossCheck:facets.measurements,
   survey,apron:works.approaches[0],outlet:pack.externalPort,
   negatives:['locked boundary','missing region','stale donor','protected object','insufficient support','unlinked terminal'],
   rollback:restored.regions[0].fingerprint,Web:'NOT RUN BY FORGE',Android:'NOT RUN',release:'HOLD'};
 for(const [path,obj,pretty] of [[base+'ridge-west.candidate.json',pack,0],['checks/m02/ridge-west-forge.json',report,2]]){
    const bytes=JSON.stringify(obj,null,pretty)+'\n';
    if(process.argv.includes('--emit'))write(path,bytes);
    else assert.equal(sha(read(path)),sha(bytes),'non-reproducible '+path);
    console.log(sha(bytes),path);
 }
 console.log(report.sha256,report.additionM,report.fullM,report.survey);
}finally{delete globalThis.location;delete globalThis.sessionStorage;await s.close();}

