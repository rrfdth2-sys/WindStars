import {readFileSync as read,writeFileSync as write} from "node:fs";import {createServer} from 'vite';

import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {serializeProtectedFootprint as wire,surveyM02TerrainWaterRoad} from '../src/cartography/m02-template-protected.ts';
const sha=b=>createHash('sha256').update(b).digest('hex');
const terrain=sha(read(process.argv[2])),oldWest=sha(read('studio/examples/m02/ridge-west.candidate.json')),flora=sha(read('src/world/plots.json'));
assert.equal(terrain,'5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4');
assert.equal(oldWest,'7a7890c0215b305e7341af301377f332f3f8955702f3e585cfb0a2bef82b92d1');
assert.equal(flora,'668bf91d20cbac07bb8be8f83ac0a1e66d007adf24ed2c02a142b152d8b793fe');
const D=JSON.parse(read(process.argv[2])); globalThis.location={search:'?studio=2'}; globalThis.sessionStorage={getItem:()=>JSON.stringify({districts:D,id:'creekwind',start:D.find(p=>p.id==='creekwind').start})};const s=await createServer({configFile:false,logLevel:'error',appType:'custom',server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:'false',__WS_PRIVATE_FACADES__:'false'}});
try{
const {height,path,reserved}=await s.ssrLoadModule('/src/land.ts'),{withinWorld}=await s.ssrLoadModule('/src/cartography/active.ts'),{waters}=await s.ssrLoadModule('/src/cartography/water/map.ts');
const cfg=JSON.parse(read('studio/examples/m02/ridge-west.candidate.json')),p=cfg.externalPort.position,[dx,_,dz]=cfg.externalPort.forward;
const q=(x,z)=>{const a=Math.floor(x),b=Math.floor(z),i=x-a,j=z-b;return i+j<=1?(1-i-j)*height(a,b)+i*height(a+1,b)+j*height(a,b+1):(i+j-1)*height(a+1,b+1)+(1-i)*height(a,b+1)+(1-j)*height(a+1,b);};
const {plants,stones}=JSON.parse(read('src/world/plots.json')),objects=[...plants.map(([x,z,v])=>[x,z,1.45*v+.35,"P"]),...stones.map(([x,z,v])=>[x,z,.85*v+.30,"R"])].filter(([x,z,v])=>Math.hypot(x-p[0],z-p[2])<200+v);
const tag=(x,z)=>!withinWorld(x,z)?'X':reserved(x,z,.15)?'B':path(x,z)<2.15?'D':waters.surface(x,z,10.35)?'W':objects.find(([a,b,v])=>Math.hypot(x-a,z-b)<v)?.[3]||'';
assert.equal(cfg.oldRoute,sha(read("studio/examples/m02/silver-ridge.route.json")));
assert.equal(cfg.oldWorks,sha(read("studio/examples/m02/silver-ridge.earthwork.json")));
assert.equal(cfg.externalPort.authorized,false);
// Signed horizontal yaw from +X to +Z, radians here. The two reverse arcs
// pass between the original surveyed trees; no scenery translation.
const angle=Math.atan2(dz,dx)+2*Math.PI;

const turn=(a,r,t,l,off=0)=>{
 const L=r*(a-angle),M=t*(a-Math.PI/2),b=angle+Math.min(l,L)/r,c=a-Math.max(0,Math.min(l-L,M))/t;
 const x=p[0]+r*(Math.sin(b)-Math.sin(angle))+t*(Math.sin(a)-Math.sin(c)),z=p[2]+r*(Math.cos(angle)-Math.cos(b))+t*(Math.cos(c)-Math.cos(a))+Math.max(0,l-L-M),f=l<L?b:c;
 return [x-off*Math.sin(f),z+off*Math.cos(f),f,L,M]
};
const at=(l,off)=>turn(235*Math.PI/180,7.4,6.4,l,off),[x0,,,L,M]=at(48);
const {compileFixedRailLane}=await s.ssrLoadModule('/src/cartography/rail-line.ts');
const {offset}=await s.ssrLoadModule('/studio/forge/m02-earthwork.ts');
const curvePos=(u,y,g)=>{const [x,z,h]=at(u);return [x,z,h*180/Math.PI,y,g]};
// [x m,z m,yaw degrees,y m,signed grade]. Station tangent follows the dry contour.
const profile=[
curvePos(0,p[1],0),curvePos(L,p[1]-.218,-.13),
curvePos(L+M/4,p[1]-.75,-.133),curvePos(L+M/2,p[1]-1.29,-.133),curvePos(L+3*M/4,p[1]-1.82,-.128),curvePos(L+M,p[1]-2.19,-.05),
[x0,-222,90,27.60,-.05],
[x0,-218,90,27.46,-.07],
[-179,-208,32,26.34,-.133],
[-172.7,-203.2,58,25.17,-.15],
[-171.7,-197.5,101,24.28,-.15],
[-173.3,-190,96,23.13,-.15],
[-172,-180,69,21.82,-.071],
[-163,-173.5,18,21.36,-.067],
[-151,-170.2,12,20.30,-.083],
[-143,-167,46,19.95,.015],
[-140,-161.80,65,20.04,0],
[-136.05,-156.4,45,19.68,0],
[-129.05,-149.4,45,19.68,0]
];
function edgesFor(profile){
 return profile.slice(1).map(([x,z,a,y,h],i)=>{
 const [x0,z0,b,y0,g]=profile[i];
 const dl=Math.hypot(x-x0,z-z0),aa=a*Math.PI/180,bb=b*Math.PI/180,handle=dl/(3*Math.cos((aa-bb)/4)**2);
 return {id:'m02.ridge-link.run.e'+i,points:[[x0,y0,z0],[x0+handle*Math.cos(bb),y0+handle*g,z0+handle*Math.sin(bb)],[x-handle*Math.cos(aa),y-handle*h,z-handle*Math.sin(aa)],[x,y,z]]}
 })
}

const {buildM02Earthwork}=await s.ssrLoadModule("/studio/forge/m02-earthwork.ts");
const {compileM02ThroughService}=await s.ssrLoadModule("/src/cartography/m02-through-service.ts");
const {railPortPin,surveyRailRegion,removeRailRegion}=await s.ssrLoadModule("/src/cartography/rail-region.ts");
const {composeRailServiceAtlas,railServicePlan}=await s.ssrLoadModule("/src/cartography/rail-service-atlas.ts");
const {spreadBearing,spreadReturns}=await s.ssrLoadModule('/src/cartography/m02-spread-bearing.ts');
const old=JSON.parse(read("studio/examples/m02/silver-ridge.route.json")).map,route=old.runs[0];
const id="m02.ridge-link",runId=id+".run",edges=edgesFor(profile);
const lane=compileFixedRailLane("main",edges,.16,6,0),berth={id:id+".saddle",title:"南鞍林场站",runId,sM:lane.lengthM-3.6};
const map={...old,id,runs:[{...route,id:runId,edges}],stops:[berth],lines:[{id:id+".service",title:"岭西南鞍段",runs:[runId]}],ports:["start","end"].map(end=>({id:runId+"."+end,runId,end})),links:[]};
const ends=(await surveyRailRegion(map,"world")).ports,prior=await surveyRailRegion(cfg.map,'world');
map.links.push({id:id+'.join',from:railPortPin(prior.ports.find(v=>v.end==='end')),to:railPortPin(ends.find(v=>v.end==='start'))});
const service=await compileM02ThroughService([old,cfg.map,map]);
const spreadCourses=[{fromM:1.8,toM:19.5,riseM:1.12,widenM:.17},{fromM:65.2,toM:78.75,riseM:.67,widenM:.22}];
const policy={maxWalkGrade:.22,maxRiseM:3,extension:{regionId:map.id,index:service.index},spreadCourses};
const pt=lane.at(berth.sM),side=-1,platform={side,centerOffsetM:2.02,widthM:1.26,lengthM:5.9,datumOffsetM:.5,center:offset(pt.position,pt.tangent,0,side*2.02,pt.position[1]+.5)};
const stop={...berth,platform};
const plan=(u,w)=>{const [x,,z]=offset(pt.position,pt.tangent,u,w);return [x,z]};
const guide={nose:"west",leadM:1.5,landingFeatherM:.75,waypoints:[plan(-9,-1.95),plan(-12,-3.3)],anchorId:"windstars.base.site.silver",stopId:stop.id};
const protectedAt=(x,z)=>!!tag(x,z);
const forge=(g=guide,ground=q,guard=protectedAt,ctl=policy)=>buildM02Earthwork(lane,[stop],[g],ground,guard,ctl);

const works=forge(guide,height),facets=forge();
assert.equal(works.benches.length+facets.benches.length,0);
assert.deepEqual(works.strips[0].rows[0],cfg.strips[0].rows.at(-1),'receiver formation moved');
assert.equal(service.index.regions[1].fingerprint,prior.fingerprint);
assert.equal(service.seams.length,2);
const weld=service.seams[1];
assert(Math.abs(weld.railM-cfg.fullM)<1e-7&&weld.link.gapM<1e-8&&weld.link.tangentDot>.9999999);
const caps=spreadBearing(works.strips);
const survey={samples:0,maxPierGapM:-Infinity,minGapM:Infinity,maxGapM:0,maxTotalRiseM:0,minOldPathM:Infinity,
  minPlotMarginM:Infinity,maxAnalyticErrorM:0,slabs:[]};
for(const strip of works.strips){
 const bearing=strip.footingFor;
 if(bearing)survey.slabs.push({id:strip.id,rows:strip.rows.length,first:bearing.startRow,riseToNativeM:0,
   lowerWallM:0,upperWallM:0});
 for(const [i,row] of strip.rows.entries())for(let j=0;j<=18;j++){
    const [x,y,z]=row.left.map((w,k)=>w+(row.right[k]-w)*j/18),g=q(x,z),seat=caps(strip.id,i)??g,gap=y-seat;
    assert(!protectedAt(x,z)&&gap>=-.012&&gap<=3,'protection/surface violation '+JSON.stringify({id:strip.id,i,j,x,z,gap}));
    survey.samples++;
    survey.minGapM=Math.min(survey.minGapM,gap);survey.maxGapM=Math.max(survey.maxGapM,gap);
    survey.maxTotalRiseM=Math.max(survey.maxTotalRiseM,y-g);survey.minOldPathM=Math.min(survey.minOldPathM,path(x,z));
    survey.maxAnalyticErrorM=Math.max(survey.maxAnalyticErrorM,Math.abs(g-height(x,z)));
    for(const [a,b,r] of objects)survey.minPlotMarginM=Math.min(survey.minPlotMarginM,Math.hypot(x-a,z-b)-r);
    if(j===0||j===18){
      const embedded=Math.min(y-.06,(j?row.rightGroundY:row.leftGroundY)-.024);
      survey.maxPierGapM=Math.max(survey.maxPierGapM,embedded-seat);
      assert(embedded<=seat,'suspended bearing wall '+JSON.stringify({id:strip.id,i,j,x,z,embedded,seat}));
    }
    if(bearing){
      const band=survey.slabs.at(-1),upper=works.strips[0].rows[bearing.startRow+i].left[1];
      band.riseToNativeM=Math.max(band.riseToNativeM,upper-g);
      band.lowerWallM=Math.max(band.lowerWallM,gap);band.upperWallM=Math.max(band.upperWallM,upper-y);
    }
 }
}
assert.equal(survey.slabs.length,2);
// In addition to transverse sections, survey the toe continuously along
// every height discontinuity on the actual triangulated terrain.
const endRows=spreadReturns(works.strips),closure={faces:endRows.length,samples:0,maxUnsealedGapM:0,minSeatM:Infinity,maxSeatM:0};
assert.equal(endRows.length,8);
for(const {a,b,toe} of endRows)for(let k=0;k<=100;k++){
 const t=k/100,x=a[0]+(b[0]-a[0])*t,z=a[2]+(b[2]-a[2])*t;
 const g=q(x,z),seat=g-(a[1]+(toe[1]-a[1])*t),gap=a[1]+(b[1]-a[1])*t-g;
 assert(!protectedAt(x,z)&&seat>=.012&&seat<=.15,"unfounded return "+[x,z,seat]);
 closure.samples++;
 closure.minSeatM=Math.min(closure.minSeatM,seat);closure.maxSeatM=Math.max(closure.maxSeatM,seat);
 closure.maxUnsealedGapM=Math.max(closure.maxUnsealedGapM,gap);
}
assert(closure.maxUnsealedGapM>1,"missing negative discontinuity witness");
const grid=[-189,-125,-245,-146,1],hour=10.35;
const witness=surveyM02TerrainWaterRoad(grid,hour,height,path,(x,z,h)=>waters.surface(x,z,h));
const guard={grid,hour,samples:witness.totalSamples,sha256:sha(witness.canonical)};
const atlas=composeRailServiceAtlas(service.index,service.order);
const gate={indexFingerprint:service.index.fingerprint,indexGeneration:service.index.generation,regionReady:()=>true,permitsBoundary:()=>true};
const from=service.berths[0].sM,to=service.berths.at(-1).sM;
const chain=service.order.map(x=>x.runId);
for(const [a,b,want] of [[from,to,chain],[to,from,[...chain].reverse()]]){
    assert.deepEqual(railServicePlan(atlas,a,b,gate).map(k=>k.runId),want);
    for(const deny of [old.id,cfg.map.id,id])assert.deepEqual(railServicePlan(atlas,a,b,{...gate,regionReady:k=>k!==deny}),[]);
    for(const seam of service.seams)assert.deepEqual(railServicePlan(atlas,a,b,{...gate,permitsBoundary:l=>l.id!==seam.link.id}),[]);
}
const stale=structuredClone(map);stale.links[0].from.fingerprint='0'.repeat(64);
await assert.rejects(compileM02ThroughService([old,cfg.map,stale]),/版本不匹配/);
const restored=await removeRailRegion(service.index,id,service.index.fingerprint);
assert.equal(restored.regions.length,2);assert.equal(restored.regions[1].fingerprint,prior.fingerprint);assert.equal(restored.links.length,1);
assert.throws(()=>forge(guide,height,()=>true),/protected ground/);
assert.throws(()=>forge(guide,height,protectedAt,{maxWalkGrade:.22,maxRiseM:3}),/complete and distinct/);
for(const [j,layer] of spreadCourses.entries()){
  assert.throws(()=>forge(guide,height,protectedAt,{...policy,spreadCourses:spreadCourses.filter((_,i)=>j!==i)}),/lacks surface/);
  const broken=structuredClone(works.strips);
  broken[j+1].rows[4].left[1]-=.07;
  assert.throws(()=>spreadBearing(broken),/misaligned/);
}
const pack={schema:'windstars.m02.ridge-link.v1',terrain,oldRoute:cfg.oldRoute,oldWorks:cfg.oldWorks,oldWest,flora,map,stop,guide,guard,
  additionM:lane.lengthM,oldM:cfg.fullM,fullM:service.line.routes.main.lengthM,...works,
  externalPort:{...ends.find(p=>p.end==='end'),authorized:false,cap:id+'.saddle.limit'}};
const report={scope:'L0 upper ridge to south saddle. Not a through connection to Silver Foothills. No extra cart or loop.',
  sha256:sha(wire(pack)),terrain,oldRoute:cfg.oldRoute,oldWorks:cfg.oldWorks,oldWest,flora,guard,profile,spreadCourses,
  previousM:[cfg.oldM,cfg.additionM],additionM:pack.additionM,fullM:pack.fullM,registered:service.berths,link:weld.link,
  maxGrade:Math.max(...lane.edges.map(e=>e.grade)),minRadiusM:Math.min(...lane.edges.map(e=>e.radius??Infinity)),
  fill:works.measurements,terrainCrossCheck:facets.measurements,survey,closure,apron:works.approaches[0],outlet:pack.externalPort,
  negatives:['locked boundary','absent region','stale donor','protected object','either footing removed','subsided footing','unlinked terminal'],
  rollback:restored.regions.map(r=>r.fingerprint),Web:'NOT RUN BY FORGE',Android:'NOT RUN',release:'HOLD'};
for(const [path,obj,pretty] of [['studio/examples/m02/ridge-link.candidate.json',pack,0],['checks/m02/ridge-link-forge.json',report,2]]){
 const bytes=JSON.stringify(obj,null,pretty)+'\n';
 if(process.argv.includes('--emit'))write(path,bytes);else assert.equal(sha(read(path)),sha(bytes),'non-reproducible '+path);
 console.log(sha(bytes),path);
}
if(process.argv.includes("--apron")){
 const transition={levelM:.24,blendEndM:1.8};
 const revised=forge({...guide,deckTransition:transition},height);
 assert.deepEqual(revised.approaches,works.approaches);
 for(const [i,row] of revised.strips.entries())
   if(row.kind!=="approach")assert.deepEqual(row,works.strips[i]);
 const before=works.strips.find(x=>x.kind==="approach"),after=revised.strips.find(x=>x.kind==="approach");
 const delta=[];
 for(const [i,row] of after.rows.entries()){
   const old=before.rows[i],copy=structuredClone(row);
   for(const side of ["left","right"])copy[side][1]=old[side][1];
   assert.deepEqual(copy,old);
   if(row.left[1]!==old.left[1]){
     assert(i>0&&i<=9&&row.left[1]>old.left[1]&&row.left[1]-old.left[1]<.022);
     assert.equal(row.right[1]-old.right[1],row.left[1]-old.left[1]);
     delta.push({i,y:row.left[1]});
   }
 }
 assert.equal(delta.length,9);
 const owner=sha(read("studio/examples/m02/ridge-link.candidate.json"));
 const out="studio/examples/m02/ridge-link-apron.candidate.json";
 const value=JSON.stringify({schema:"windstars.m02.saddle-apron.v1",owner,terrain,
   stop:stop.id,strip:before.id,transition,delta},null,2)+"\n";
 if(process.argv.includes("--emit-apron"))write(out,value);else assert.equal(read(out,"utf8"),value);
 console.log(sha(value),out);
}
console.log(report.sha256,report.additionM,report.fullM,report.survey);
}finally{await s.close();}
