import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createServer } from 'vite';
import { Vector3 } from 'three';
import { applyBenchHeight, assertStripWinding, buildM02Earthwork } from '../studio/forge/m02-earthwork.ts';

const here=path.dirname(fileURLToPath(import.meta.url));
const fixturePath=path.resolve(here,'../checks/m02/creekwind-south.json');
const [geography, districtFile, qa9RailCompiler, output]=process.argv.slice(2);
assert(geography&&districtFile&&qa9RailCompiler&&output,
  'node tests/m02-world-survey.mjs <exact 6965ad9 source> <field-habitat-v1 districts.json> <QA9 rail-line.ts> <new receipt path>');
const bytes=fs.readFileSync(fixturePath), fixture=JSON.parse(bytes);
const sha=(buffer)=>createHash('sha256').update(buffer).digest('hex');
const shaFile=(name)=>sha(fs.readFileSync(name));
const spec=fixture.construction;
assert.equal(shaFile(districtFile),spec.landscape.districtsSha256,'unverified production district archive');
assert.equal(shaFile(qa9RailCompiler),spec.railHost.compilerSha256,'unexpected QA rail integrator geometry');
const districts=JSON.parse(fs.readFileSync(districtFile));
const district=districts.find(q=>q.id==='creekwind');
assert.equal(district.exterior.tributary.flowTo,'ravine','non-continuous base water network');
const {compileFixedRailLane}=await import(pathToFileURL(path.resolve(qa9RailCompiler)));
const run=fixture.map.runs[0];
const build=(edges)=>compileFixedRailLane('main',edges,run.maxGrade,run.minRadiusM,3.6);
const lane=build(run.edges);
globalThis.location={search:'?studio=2'};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts,id:'creekwind',start:district.start})};
const server=await createServer({root:path.resolve(geography),configFile:false,appType:'custom',ssr:{noExternal:['@dimforge/rapier3d-compat']},
  server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},
  define:{__WS_PRIVATE_CREEK__:'false'}, logLevel:'error'});
const spanDistance=(x,z,A,B)=>{
  const dx=B[0]-A[0], dz=B[2]-A[2], ll=dx*dx+dz*dz;
  const t=ll?Math.max(0,Math.min(1,((x-A[0])*dx+(z-A[2])*dz)/ll)):0;
  return Math.hypot(x-A[0]-dx*t,z-A[2]-dz*t);
};
try {
  const {height,reserved,riverPass,area}=await server.ssrLoadModule('/src/land.ts');
  const {withinWorld,districtAt}=await server.ssrLoadModule('/src/cartography/active.ts');
  const {waters}=await server.ssrLoadModule('/src/cartography/water/map.ts');
  const {SITE_IDS}=await server.ssrLoadModule('/src/core/save.ts');
  assert(riverPass&&riverPass.deck.points.length>50,'original real-world boardwalk absent');
  assert.equal(SITE_IDS[area(...[237.5,139.1,23.74])],'windstars.base.site.meadow');
  assert.equal(districtAt(305,121.15)?.id,'creekwind');
  const farmInfo=spec.protected.farm;
  const farmFile=path.join(path.dirname(districtFile),'web','v01f','g',farmInfo.packetSha256+'.json');
  assert.equal(shaFile(farmFile),farmInfo.packetSha256,'actual farm collision packet differs');
  const {fieldFrame,groundContact}=await server.ssrLoadModule('/studio/forge/rural-frame.ts');
  const {instances,models}=JSON.parse(fs.readFileSync(farmFile));
  const farmPlan=JSON.parse(fs.readFileSync(path.join(geography,'studio/examples/creekwind-layout.json')));
  const farmReserve=farmPlan.reserves.find(r=>r.id===farmInfo.reserveId);
  assert(farmReserve&&instances.length>0,'existing farm absent');
  const boxes=[];let cropContactSamples=0;
  for(const i of instances){
    const m=models[i.modelId];assert(m,'unknown staged farm model');
    if(!i.instanceId.includes('/cw-crop-')||/^crop_/.test(m.local.asset_type))continue;
    const q=fieldFrame(i,m.local.asset_type), pos=new Vector3(...i.position);
    cropContactSamples+=groundContact(m,i,height,true).n;
    for(const b of m.local.collision_boxes){
      const corners=[].concat(...[b.min[0],b.max[0]].map(x=>[].concat(...[b.min[1],b.max[1]].map(y=>
        [b.min[2],b.max[2]].map(z=>new Vector3(x,y,z).applyQuaternion(q).add(pos))))));
      boxes.push({id:i.instanceId,loX:Math.min(...corners.map(v=>v.x)),hiX:Math.max(...corners.map(v=>v.x)),
        loZ:Math.min(...corners.map(v=>v.z)),hiZ:Math.max(...corners.map(v=>v.z))});
    }
  }
  assert(boxes.length>=6&&cropContactSamples>280,'field transformed foundation columns missing');
  const farmDistance=(x,z)=>{
    let d=Math.hypot(x-farmReserve.center[0],z-farmReserve.center[1])-farmReserve.radius;
    for(const b of boxes)d=Math.min(d,Math.max(b.loX-x,x-b.hiX,b.loZ-z,z-b.hiZ));
    return d;
  };
  const protectedAt=(x,z)=>!withinWorld(x,z)||reserved(x,z)||Boolean(waters.surface(x,z))||farmDistance(x,z)<farmInfo.footingMarginM;
  const paths=[
    {stopId:'m02.east-meadow',nose:'east',waypoints:[[245.77,138.2],[247.39,139.3]],anchorId:'m02.east-meadow.old-ground'},
    {stopId:'m02.creekwind-sw',nose:'east',waypoints:[[305.8,118.4],[301.2,111.9]],leadM:1.8,landingFeatherM:5.4,anchorId:'m02.creekwind-sw.outer-ground'}
  ];
  const policy={maxWalkGrade:.22,maxRiseM:1.55,terrainMarginM:.018};
  const earth=buildM02Earthwork(lane,spec.stops,paths,height,protectedAt,policy);
  const land=applyBenchHeight(height,earth.benches);
  const routeMetrics={meters:lane.lengthM,maxGrade:Math.max(...lane.edges.map(e=>e.grade)),
    minRadius:Math.min(...lane.edges.map(e=>e.radius??Infinity)),crossing:null,worstGroundClearM:Infinity,sweptTerrainChecks:0,
    roadClearM:Infinity,boardwalkClearM:Infinity,farmClearM:Infinity,farmBoxCount:boxes.length,cropContactSamples,wetSamples:0};
  const box=spec.railHost.loadedSweep;
  const r=box.widthM/2+box.marginM,tail=box.lengthM/2+box.marginM;
  const n=Math.ceil(lane.lengthM/.20), riverSkeleton=riverPass.deck.points;
  const ways=district.ways;
  for(let i=0;i<=n;i++){
    const s=i*lane.lengthM/n,p=lane.at(s),[x,y,z]=p.position,[tx,ty,tz]=p.tangent,m=Math.hypot(tx,tz);
    if(x>=248&&routeMetrics.crossing===null)routeMetrics.crossing={s,x,y,z};
    for(const u of [-tail,0,tail]) for(const v of [-r,0,r]){
      const X=x+u*tx-v*tz/m,Z=z+u*tz+v*tx/m;
      assert(withinWorld(X,Z),'stops or swept envelope outside actual outline');
      const dy=y+u*ty+box.centerHeightM-box.heightM/2-box.marginM-land(X,Z);
      routeMetrics.worstGroundClearM=Math.min(routeMetrics.worstGroundClearM,dy);
      routeMetrics.sweptTerrainChecks++;
      assert(dy>.05,'seat/car ground envelope fails');
      assert(!waters.surface(X,Z),'main run intersects actual water');
      assert(farmDistance(X,Z)>=farmInfo.footingMarginM,'occupied farm overlaps loaded vehicle');
    }
    for(const v of [-1.38,1.38]){
      const X=x-v*tz/m,Z=z+v*tx/m;
      for(const way of ways)for(let j=1;j<way.points.length;j++)
        routeMetrics.roadClearM=Math.min(routeMetrics.roadClearM,spanDistance(X,Z,way.points[j-1],way.points[j])-way.width/2);
      for(let j=1;j<riverSkeleton.length;j++)
        routeMetrics.boardwalkClearM=Math.min(routeMetrics.boardwalkClearM,spanDistance(X,Z,riverSkeleton[j-1],riverSkeleton[j]));
    }
  }
  assert(routeMetrics.crossing&&routeMetrics.roadClearM>.90&&routeMetrics.boardwalkClearM>40,'wrong route corridor');
  for(const strip of earth.strips)for(const row of strip.rows)for(const u of [0,.25,.5,.75,1])
    routeMetrics.farmClearM=Math.min(routeMetrics.farmClearM,farmDistance(row.left[0]*(1-u)+row.right[0]*u,row.left[2]*(1-u)+row.right[2]*u));
  assert(routeMetrics.farmClearM>.65,'foundation or apron intrudes on protected live farm');
  assert(farmDistance(309,114.43)<0,'must flag prior actual host farm collision');
  assert(earth.approaches[0].landAt[0]<248&&earth.approaches[1].landAt[0]>248);
  const dryGroundLinks=earth.approaches.map((a,i)=>{
    const [x,,z]=a.landAt, end=i===0?[242.5,141.2]:[299.846,109.228];
    const distance=Math.hypot(x-end[0],z-end[1]), n=Math.ceil(distance/.15);
    let y=land(x,z),maxGrade=0;
    for(let i=1;i<=n;i++){
      const X=x+(end[0]-x)*i/n,Z=z+(end[1]-z)*i/n,s=land(X,Z);
      assert(withinWorld(X,Z)&&!waters.surface(X,Z),'apron cannot reach actual dry ground');
      maxGrade=Math.max(maxGrade,Math.abs(s-y)/(distance/n));
      y=s;
    }
    assert(maxGrade<.22);
    return {stopId:a.stopId,realConnection:i===0?'original L0 meadow ground':'cw-main / cw-west published long edge',
      startXZ:[x,z],endXYZ:[end[0],y,end[1]],distanceM:distance,maxGrade,walking:'NOT RUN'};
  });
  const research=fixture.researchOnly.map(e=>{
    const q=build(e.edges);
    let cut=Infinity, fill=-Infinity, transverse=0, water=0, wetBody=null, freeboard=Infinity, oldBridgeDistance=Infinity;
    const bridge=district.ways.find(s=>s.id==='cw-brook-span');
    const N=Math.ceil(q.lengthM/.2);
    for(let i=0;i<=N;i++){
      const p=q.at(i*q.lengthM/N),[x,y,z]=p.position,[a,,b]=p.tangent,hz=Math.hypot(a,b);
      const g=[-1.38,0,1.38].map(v=>height(x-v*b/hz,z+v*a/hz));cut=Math.min(cut,y-Math.max(...g));fill=Math.max(fill,y-Math.min(...g));
      transverse=Math.max(transverse,Math.abs(g[0]-g[2])/2.76);
      const w=waters.surface(x,z);
      if(w){water++;freeboard=Math.min(freeboard,y-w.surfaceY);wetBody=w.body?.id??w.id;}
      if(bridge)for(let j=1;j<bridge.points.length;j++)oldBridgeDistance=Math.min(oldBridgeDistance,spanDistance(x,z,bridge.points[j-1],bridge.points[j]));
    }
    return {id:e.id,kind:e.kind,meters:q.lengthM,maxGrade:Math.max(...q.edges.map(t=>t.grade)),minRadiusM:Math.min(...q.edges.map(t=>t.radius??Infinity)),
      notBuilt:true,groundDeltaM:[cut,fill],crossSlope:transverse,wet:water,wetBody,freeboardM:Number.isFinite(freeboard)?freeboard:null,
      nearestOldBridgeCenterM:Number.isFinite(oldBridgeDistance)?oldBridgeDistance:null,state:e.state};
  });
  assert.equal(research[0].wet,0);assert(research[0].crossSlope>.30&&research[0].groundDeltaM[0]<-.40);
  assert(research[1].wet>30&&research[1].freeboardM>2.8);
  // No dirt apron or narrow strip can conceal an upstream geometry/protection error.
  assert.throws(()=>buildM02Earthwork(lane,spec.stops,paths,height,(x,z)=>protectedAt(x,z)||(x>248&&x<250&&z>135&&z<142),policy),/protected ground/);
  assert.throws(()=>buildM02Earthwork(lane,spec.stops,paths,height,(x,z)=>protectedAt(x,z)||x>239&&x<240&&z>141&&z<142,policy),/bench would modify protected ground|protected ground/);
  assert.throws(()=>buildM02Earthwork(lane,spec.stops,paths,(x,z)=>height(x,z)+(x>239&&x<241&&z>140&&z<142?.40:0),protectedAt,policy),/deep grading/);
  assert.throws(()=>assertStripWinding('turn reversal',[
    {left:[0,0,-1],right:[0,0,1],leftGroundY:0,rightGroundY:0},
    {left:[1,0,1],right:[1,0,-1],leftGroundY:0,rightGroundY:0},
  ]),/folded strip cross-section/);
  const broken=structuredClone(run.edges);broken[1].points[0][0]+=.020;
  assert.throws(()=>build(broken),/discontinuous fixed lane/);
  assert.equal(earth.benches.length,1);assert(earth.measurements.maxBenchCutM<=.16);
  assert.equal(land(251,132),height(251,132));
  assert.equal(land(256,15.301),height(256,15.301));
  assert.equal(land(350,73),height(350,73));
  const data={schema:'windstars.forge.rail-ground-survey.v1',inputs:{terrainSource:spec.landscape.source,
    geometrySha256:sha(bytes),districtsSha256:shaFile(districtFile),farmPacketSha256:shaFile(farmFile),compilerSha256:shaFile(qa9RailCompiler)},
    stage:'AUTHORIZED_ISOLATED_CANDIDATE',evidence:'Actual 6965ad9 world terrain and S4 fields via isolated Vite SSR. This proves surveyed geometry only.',
    routeMetrics, research, dryGroundLinks, runtime:'NOT RUN', android:'NOT RUN', signature:'NOT RUN',...earth};
  // The immutable strip geometry is used by the visual/collider installer; no opaque binary.
  fs.writeFileSync(output,JSON.stringify(data)+'\n');
  console.log(JSON.stringify({routeMetrics,research,dryGroundLinks,measurements:earth.measurements,approaches:earth.approaches,negative:6},null,2));
} finally {
  await server.close();
}
