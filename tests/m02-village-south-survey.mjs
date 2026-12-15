import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createServer} from 'vite';
import {Vector3} from 'three';
import {buildM02Earthwork,offset} from '../studio/forge/m02-earthwork.ts';

const here=path.dirname(fileURLToPath(import.meta.url));
const dataPath=path.resolve(here,'../checks/m02/creekwind-village-south-extension.json');
const json=fs.readFileSync(dataPath),X=JSON.parse(json),sha=q=>createHash('sha256').update(q).digest('hex');
const [geography,districtFile,compilerFile,output]=process.argv.slice(2);
assert(geography&&districtFile&&compilerFile&&output,'m02-village-south-survey <6965ad9> <districts file> <QA9 rail-line.ts> <output>');
const read=(p)=>fs.readFileSync(p);
assert.equal(sha(read(districtFile)),X.terrain.districtsSha256);
assert.equal(sha(read(compilerFile)),X.railHost.compilerSha256);
const oldBytes=read(path.resolve(here,'../studio/examples/m02/creekwind-south.route.json')),
  workBytes=read(path.resolve(here,'../studio/examples/m02/creekwind-south.earthwork.json'));
assert.equal(sha(oldBytes),X.baseline.routeSha256);assert.equal(sha(workBytes),X.baseline.earthworkSha256);
const old=JSON.parse(oldBytes),origWorks=JSON.parse(workBytes);
const {compileFixedRailLane}=await import(pathToFileURL(path.resolve(compilerFile)));
const build=q=>compileFixedRailLane('main',q.edges,q.maxGrade,q.minRadiusM,3.6);
const main=X.map.runs[0], Prev=build(old.map.runs[0]), Current=build(main);
const previous=Prev.at(Prev.lengthM), current=Current.at(0);
const fix=(n)=>Number(n.toFixed(6));
const dist=(a,b)=>Math.hypot(...a.map((n,i)=>n-b[i]));
const unitDot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
const verifyPort=(p,c)=>{
  assert(dist(p.position,c.position)<.001,'open boundary seam');
  assert(unitDot(p.tangent,c.tangent)>.99985,'boundary heading mismatch');
};
verifyPort(previous,current);
assert.deepEqual(previous.position,X.interface.previousEndpoint);
assert.equal(X.map.links[0].from.portId,old.map.ports.find(p=>p.end==='end').id);
assert.equal(X.map.links[0].from.revision,old.map.revision);
assert.equal(main.gaugeM,old.map.runs[0].gaugeM);
assert.equal(main.layer,'L0');
assert.equal(old.map.stops.at(-1).id,X.interface.startsAtExistingStop);
assert.equal(X.interface.authority,'NOT_GRANTED');assert.equal(X.interface.beyondNewEastPort,'CLOSED');

const districts=JSON.parse(read(districtFile)),creek=districts.find(d=>d.id==='creekwind');
globalThis.location={search:'?studio=2'};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts,id:creek.id,start:creek.start})};
const srv=await createServer({root:path.resolve(geography),configFile:false,appType:'custom',ssr:{noExternal:['@dimforge/rapier3d-compat']},
 server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:'false'},logLevel:'error'});
const pair=p=>[p[0],p[2]];
const pointSegment=(p,a,b)=>{
  const dx=b[0]-a[0],dz=b[1]-a[1],m=dx*dx+dz*dz;
  const t=m?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/m)):0;
  return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dz*t);
};
const segCross=(a,b,c,d)=>{
  const o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
  return o(a,b,c)*o(a,b,d)<-1e-11&&o(c,d,a)*o(c,d,b)<-1e-11;
};
function minStripGap(A,B) {
  const boundaries=r=>[
    ...r.rows.slice(1).flatMap((a,i)=>[[pair(r.rows[i].left),pair(a.left)],[pair(r.rows[i].right),pair(a.right)]]),
    [pair(r.rows[0].left),pair(r.rows[0].right)],[pair(r.rows.at(-1).left),pair(r.rows.at(-1).right)]];
  let min=Infinity;
  for(const [a,b] of boundaries(A))for(const [c,d] of boundaries(B)){
    if(segCross(a,b,c,d)) return 0;
    min=Math.min(min,pointSegment(a,c,d),pointSegment(b,c,d),pointSegment(c,a,b),pointSegment(d,a,b));
  }
  return min;
}
const roadDistance=(way,x,z)=>{
  const p=[x,z];let m=Infinity;
  for(let i=1;i<way.points.length;i++)m=Math.min(m,pointSegment(p,pair(way.points[i-1]),pair(way.points[i])));
  return m-way.width/2;
};
try {
  const {height,reserved,riverPass}=await srv.ssrLoadModule('/src/land.ts');
  const {withinWorld,districtAt}=await srv.ssrLoadModule('/src/cartography/active.ts');
  const {waters}=await srv.ssrLoadModule('/src/cartography/water/map.ts');
  const {fieldFrame,groundContact}=await srv.ssrLoadModule('/studio/forge/rural-frame.ts');
  const batch=read(path.join(path.dirname(districtFile),'web','v01f','g',X.baseline.cropPacketSha256+'.json'));
  assert.equal(sha(batch),X.baseline.cropPacketSha256);
  const {models,instances}=JSON.parse(batch), rules=JSON.parse(read(path.join(geography,'studio/examples/creekwind-layout.json')));
  const farmBoxes=[];
  for(const i of instances) {
    const m=models[i.modelId];
    if(!i.instanceId.includes('/cw-crop-')||/^crop_/.test(m.local.asset_type))continue;
    assert(groundContact(m,i,height,true).n>0);
    const orient=fieldFrame(i,m.local.asset_type), center=new Vector3(...i.position);
    for(const b of m.local.collision_boxes){
      const P=[b.min[0],b.max[0]].flatMap(x=>[b.min[1],b.max[1]].flatMap(y=>
        [b.min[2],b.max[2]].map(z=>new Vector3(x,y,z).applyQuaternion(orient).add(center))));
      farmBoxes.push({id:i.instanceId,x0:Math.min(...P.map(q=>q.x)),x1:Math.max(...P.map(q=>q.x)),
        z0:Math.min(...P.map(q=>q.z)),z1:Math.max(...P.map(q=>q.z))});
    }
  }
  assert(farmBoxes.length>=31);
  const safety=(x,z)=>{
    let farm=Infinity;
    for(const b of farmBoxes)farm=Math.min(farm,Math.max(b.x0-x,x-b.x1,b.z0-z,z-b.z1));
    const holds=rules.reserves.map(q=>Math.hypot(x-q.center[0],z-q.center[1])-q.radius);
    let plots=Infinity;
    for(const g of rules.plots){
      const w=rules.envelopes[g.model],X=x-g.center[0],Z=z-g.center[1],A=g.yaw*Math.PI/180,s=Math.sin(A),c=Math.cos(A);
      plots=Math.min(plots,Math.max(Math.abs(c*X-s*Z)-w.visibleX-.35,Math.abs(s*X+c*Z)-w.visibleZ-.45));
    }
    return {farm,plots,landmark:Math.min(...holds)};
  };
  const protectedAt=(x,z)=>{
    const g=safety(x,z);
    return !withinWorld(x,z)||reserved(x,z)||!!waters.surface(x,z)||Math.min(g.farm,g.plots,g.landmark)<.20;
  };
  const F=X.construction.formation;
  const blend=u=>{u=Math.min(1,Math.max(0,u));return u*u*(3-2*u);};
  const halfWidths=s=>{
    const seam=(F.oldPortHalfWidthM-F.normalHalfWidthM)*(1-blend(s/F.joinBlendM));
    const notch=F.insideShoulderNarrowM*blend(s/F.insideShoulderLeadM)*blend((F.insideShoulderEndM-s)/F.insideShoulderTaperOutM);
    const innerToe=(F.sharedPortInnerShoulderM-F.normalHalfWidthM)*(1-blend(s/F.innerJoinBlendM));
    return [F.normalHalfWidthM+innerToe-notch,F.normalHalfWidthM+seam];
  };
  const Works=buildM02Earthwork(Current,[X.construction.stop],[X.construction.approach],height,protectedAt,{
    maxWalkGrade:X.construction.walkingMaxGrade,maxRiseM:F.maxRiseM,maxPedestrianRiseM:X.construction.maximumPedestrianRiseM,terrainMarginM:.018,
    formation:{id:main.id+'.formation',halfWidths}
  });
  assert.equal(Works.benches.length,0,'extension must need no ground edit');
  const [bed,deck,apron]=Works.strips;
  const prior=origWorks.strips.find(s=>s.kind==='formation').rows.at(-1);
  assert.deepEqual(bed.rows[0].right,prior.right,'outside half of supported port seam differs');
  const a0=bed.rows[0].left, common=prior.left;
  assert(Math.abs(a0[1]-common[1])<.0001,'trimmed shoulder has a vertical seam');
  for(const o of [-.60,0,.60]){
    const S=offset(current.position,current.tangent,0,o,a0[1]);
    assert(pointSegment(pair(S),pair(bed.rows[0].left),pair(bed.rows[0].right))<.0001&&
      pointSegment(pair(S),pair(prior.left),pair(prior.right))<.0001,'running support strip open at peer port');
  }
  const eastAccess=origWorks.strips.filter(s=>s.stopId==='m02.creekwind-sw');
  const protectedInfra=[...eastAccess];
  const overlap={};
  for(const a of Works.strips)for(const b of protectedInfra){
    const clear=minStripGap(a,b);assert(clear>=.025,'new '+a.kind+' intersects existing vertical structure '+b.id);
    overlap[a.kind+'→'+b.kind]=fix(clear);
  }
  assert(minStripGap(bed,apron)>.038,'new ramp overlaps new railway');
  const geometry={meters:Current.lengthM,maxGrade:Math.max(...Current.edges.map(e=>e.grade)),
    minRadiusM:Math.min(...Current.edges.map(e=>e.radius??Infinity)),boundaryPositionGapM:dist(previous.position,current.position),
    tangentDot:unitDot(previous.tangent,current.tangent),boundaryFormationFaceMatches:true,minimumCropOrReserveGapM:Infinity,
    clearanceSurveySamples:0,vehicleSweptMinimumGroundGapM:Infinity,forestOrHouseSeparationM:Infinity,wetSamples:0,
    roadGapM:Infinity,oldWalkwayGapM:Infinity,protectedInfraGapM:overlap};
  const w0=X.railHost.loadedSweep,r=w0.widthM/2+w0.marginM,b=w0.lengthM/2+w0.marginM;
  const qN=Math.ceil(Current.lengthM/.19),go=riverPass.deck.points;
  for(let i=0;i<=qN;i++){
    const s=Current.lengthM*i/qN,p=Current.at(s);
    for(const u of [-b,0,b])for(const v of [-r,0,r]){
      const Q=offset(p.position,p.tangent,u,v,p.position[1]+u*p.tangent[1]+w0.centerHeightM-w0.heightM/2-w0.marginM);
      const h=height(Q[0],Q[2]), G=safety(Q[0],Q[2]);
      assert(!waters.surface(Q[0],Q[2])&&withinWorld(Q[0],Q[2]),'swept load left dry world outline');
      assert(Q[1]-h>.05&&G.farm>.20&&G.landmark>.20&&G.plots>.20,'occupied farm, house or terrain inside loaded envelope');
      geometry.clearanceSurveySamples++;
      geometry.vehicleSweptMinimumGroundGapM=Math.min(geometry.vehicleSweptMinimumGroundGapM,Q[1]-h);
      geometry.minimumCropOrReserveGapM=Math.min(geometry.minimumCropOrReserveGapM,G.farm,G.landmark);
      geometry.forestOrHouseSeparationM=Math.min(geometry.forestOrHouseSeparationM,G.plots);
    }
    for(const side of [-halfWidths(s)[0],halfWidths(s)[1]]){
      const G=offset(p.position,p.tangent,0,side),B=pair(G);
      for(const way of creek.ways)geometry.roadGapM=Math.min(geometry.roadGapM,roadDistance(way,G[0],G[2]));
      for(let j=1;j<go.length;j++)geometry.oldWalkwayGapM=Math.min(geometry.oldWalkwayGapM,pointSegment(B,pair(go[j-1]),pair(go[j])));
    }
  }
  const landingStart=Works.approaches[0].landAt,landing=X.construction.landingToRoad,way=creek.ways.find(w=>w.id===landing.way);
  assert(way.points.some(p=>JSON.stringify(p)===JSON.stringify(landing.point)));
  const groundLink={road:way.id,lengthM:Math.hypot(landingStart[0]-landing.point[0],landingStart[2]-landing.point[2]),maxGrade:0, drySteps:0};
  let prev=height(landingStart[0],landingStart[2]);
  for(let i=1;i<=36;i++){
    const t=i/36,x=landingStart[0]+t*(landing.point[0]-landingStart[0]),z=landingStart[2]+t*(landing.point[2]-landingStart[2]),y=height(x,z);
    assert(!waters.surface(x,z)&&withinWorld(x,z));
    groundLink.maxGrade=Math.max(groundLink.maxGrade,Math.abs(y-prev)*36/groundLink.lengthM);prev=y;groundLink.drySteps++;
  }
  assert(groundLink.maxGrade<.22&&groundLink.lengthM<3.5);

  const H=build({...main,edges:X.alternatives[0].edges}),failures={occupiedFarm:0,minimumFarmOrReserveGapM:Infinity};
  verifyPort(previous,H.at(0));
  for(let s=0;s<=H.lengthM;s+=.18){
    const p=H.at(s);
    for(const u of [-1.28,-.64,0,.64,1.28]){
      const [x,,z]=offset(p.position,p.tangent,0,u),g=safety(x,z),d=Math.min(g.farm,g.landmark);
      if(d<.20)failures.occupiedFarm++;
      failures.minimumFarmOrReserveGapM=Math.min(failures.minimumFarmOrReserveGapM,d);
    }
  }
  assert(failures.occupiedFarm>100&&failures.minimumFarmOrReserveGapM<-.75,'actual northern alternative would not show the occupied farm conflict');
  assert.throws(()=>verifyPort(previous,{...current,position:[current.position[0]+.020,...current.position.slice(1)]}),/open boundary seam/);
  assert.throws(()=>verifyPort(previous,{...current,tangent:[0,0,1]}),/boundary heading mismatch/);
  assert.throws(()=>buildM02Earthwork(Current,[X.construction.stop],[X.construction.approach],height,(x,z)=>protectedAt(x,z)||(x>317&&x<317.3&&z>120),{
    maxWalkGrade:.22,maxRiseM:2.2,formation:{id:main.id+'.formation',halfWidths}}),/protected ground/);

  const oldMine=districts.find(d=>d.id==='jade-valley'), hint=oldMine.features.filter(f=>['lift','portal','tunnel'].includes(f.kind));
  const mine={regionId:'windstars.base.network.'+oldMine.id,status:'SURVEY_ONLY',unchanged:true,anchors:hint.map(f=>({id:f.id,kind:f.kind,ends:[f.points[0],f.points.at(-1)],widthM:f.width??null,heightM:f.height??null})),
    railDeckShaft:'separate bounded sample required, do not cut old portal/lift/decks',westMeadow:'keep existing L0 west port; no invented L0↔L-1 connector'};
  const later={status:'UNBUILT_SURVEY',upcomingEastCandidateNote:'Direct outer ridge line climbs too quickly. Survey mountain-contour and two short dry foot approaches before extending this east endpoint.',
    toeStations:[[325,127],[329,128],[334,129],[339,130],[344,130]].map(([x,z])=>[x,height(x,z),z])};
  assert.equal(districtAt(X.construction.stop.railXYZ[0],X.construction.stop.railXYZ[2])?.id,'creekwind');
  const result={schema:'windstars.forge.rail-extension-ground.v1',fixtureSha256:sha(json),terrainSource:X.terrain.source,source:X.baseline,
    stage:'GEOMETRY_AND_S4_SURVEY_NOT_RUNNING',geometry,...Works,groundLink,
    services:[{id:old.map.stops.at(-1).id,isExisting:true,parentStationSM:old.map.stops.at(-1).sM,parentBoundarySM:Prev.lengthM,source:X.baseline.routeSha256},
      {id:X.construction.stop.id,isExisting:false,sM:X.construction.stop.sM}],
    alternatives:[{id:X.alternatives[0].id,lengthM:H.lengthM,state:'HOLD',...failures}],
    nextDirection:{mine,later},qualification:['preserves old west port and both old stops','permitted boundary authority absent','old farmhouse data and creek untouched'],
    runtime:'NOT RUN',Android:'NOT RUN',native:'NOT RUN',formal:'HOLD'};
  fs.writeFileSync(output,JSON.stringify(result)+'\n');
  console.log(JSON.stringify({geometry,measurements:Works.measurements,walk:groundLink,approaches:Works.approaches,alternative:failures,mine,later},null,2));
}finally{await srv.close();}
