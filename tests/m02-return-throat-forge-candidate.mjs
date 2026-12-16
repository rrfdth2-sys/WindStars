import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
const sha=b=>createHash("sha256").update(b).digest("hex");
const json=p=>JSON.parse(read(p));
const [field,liftFile]=process.argv.slice(2);
assert(field&&liftFile,"usage: node tests/m02-return-two-options.mjs <pinned field districts.json> <accepted lift geometry.json>");
assert.equal(sha(read(field)),"5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4");
const g="studio/examples/m02/jade-west-return.geometry.json";
assert.equal(sha(read(g)),"2245bee6f908f51fa99b16ec0e435e4ae42f91894bdec0753332222953e984e1");
const districts=json(field);
globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts,id:"creekwind",start:districts.find(p=>p.id==="creekwind").start})};
const s=await createServer({configFile:false,logLevel:"error",appType:"custom",server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"}});
try{
const {height,path,reserved}=await s.ssrLoadModule("/src/land.ts");
const {waters}=await s.ssrLoadModule("/src/cartography/water/map.ts");
const {withinWorld}=await s.ssrLoadModule("/src/cartography/active.ts");
const mesh=(x,z)=>{const a=Math.floor(x),b=Math.floor(z),i=x-a,j=z-b,y1=height(a+1,b),y2=height(a,b+1);return i+j<1?(1-i-j)*height(a,b)+i*y1+j*y2:(i+j-1)*height(a+1,b+1)+(1-i)*y2+(1-j)*y1};
const fmt=x=>+x.toFixed(3);
const wp=(x,z)=>[x,z],norm=(v)=>Math.hypot(...v),sub=(a,b)=>a.map((x,i)=>x-b[i]),add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,k)=>a.map(x=>x*k),unit=a=>mul(a,1/norm(a)),dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const qd=j=>j[0]*j[0]+j[1]*j[1];
const upper=json(liftFile).upper.edges;
const plots=json("src/world/plots.json");
const keep=[...plots.stones.map(([x,z,r])=>[x,z,r*1.25+.5,"stone"]),...plots.plants.map(([x,z,r])=>[x,z,r*1.45+.35,"tree"])];
const roots=districts.flatMap(d=>d.features).filter(x=>x.solid&&/Tree|Pine/.test(x.model??"")).map(x=>({id:x.id,x:x.points[0][0],z:x.points[0][2],r:.35*x.scale}));
const blockers=[...roots,...plots.stones.map(([x,z,r],i)=>({id:"plot.stone."+i,x,z,r:.85*r}))];
const {compileFixedRailLane}=await s.ssrLoadModule("/src/cartography/rail-line.ts");
const old=compileFixedRailLane("main", upper,.16,6,0);
const pointAt=z=>{
 for(const e of upper){
  if(e.points.every(p=>Math.abs(p[0]-227.82207011321813)<1e-6)&&z>=e.points[0][2]&&z<=e.points[3][2]){
   const t=(z-e.points[0][2])/(e.points[3][2]-e.points[0][2]),u=1-t;
   return {y:u*u*u*e.points[0][1]+3*t*u*u*e.points[1][1]+3*t*t*u*e.points[2][1]+t*t*t*e.points[3][1],grad:3*(u*u*(e.points[1][1]-e.points[0][1])+2*u*t*(e.points[2][1]-e.points[1][1])+t*t*(e.points[3][1]-e.points[2][1]))/(e.points[3][2]-e.points[0][2]),edge:e.id};
  }
 }
};
const cx=227.82207011321813,shift=2.76,ds=12,results=[];
for(const z0 of [149.6,152,155,158,162,166,170,174,178,182,185]){
 for(const side of [-1,1]){
  const start=pointAt(z0),end=pointAt(z0+ds); if(!start||!end)continue;
  const p=[[cx,start.y,z0],[cx,start.y+start.grad*ds/3,z0+ds/3],[cx+side*shift,end.y-end.grad*ds/3,z0+ds*2/3],[cx+side*shift,end.y,z0+ds]];
  const edge={id:"m02.north-return.upper-approach.survey",points:p};
  let lane;
  try{lane=compileFixedRailLane("main",[edge],.16,6,0)}catch(e){results.push({z0,side,invalid:String(e)});continue}
  let fill=0,cut=0,protectedProbe=0,wet=0,blockersInSweep=new Set(),lowFoundationPads=[];
  for(let j=0;j<=48;j++){
    const t=j/48,u=1-t,z=z0+ds*t;
    const x=cx+side*shift*(3*t*t-2*t*t*t),y=u*u*u*p[0][1]+3*t*u*u*p[1][1]+3*t*t*u*p[2][1]+t*t*t*p[3][1],h=6*side*shift*u*t/ds,d=Math.hypot(h,1),tx=h/d,tz=1/d;
    for(const w of [-1.38,0,1.38]){
      const X=x+tz*w,Z=z-tx*w,g=mesh(X,Z);
      fill=Math.max(fill,y-g);cut=Math.max(cut,g-y);
      if(reserved(X,Z,.3))protectedProbe++;
      if(waters.surface(X,Z,10.35))wet++;
    }
    for(const b of blockers){
      const dx=b.x-x,dz=b.z-z,proj=tx*dx+tz*dz,lat=tz*dx-tx*dz;
      if(Math.hypot(Math.max(Math.abs(proj)-1.722,0),Math.max(Math.abs(lat)-1.167,0))<b.r)blockersInSweep.add(b.id);
    }
    if(j%12===0){
     const gs=[],suitable=[];
     for(const w of [-1.05,0,1.05]){
      let ok=true;
      for(const dx of [-.55,.55])for(const dz of [-.55,.55]){
       const X=x+tz*w+dx,Z=z-tx*w+dz,Y=mesh(X,Z);
       gs.push(Y);
       if(reserved(X,Z,.3)||path(X,Z)<2||waters.surface(X,Z,10.35)||blockers.some(b=>norm([b.x-X,b.z-Z])<b.r+.4)||Y>y-.12)ok=false;
      }
      if(ok)suitable.push(w);
     }
     lowFoundationPads.push({z,suitable});
    }
  }
  results.push({z0,side:side>0?"east":"west",dY:fmt(end.y-start.y),joinPoint:p[0],existingEdge:start.edge,fitM:lane.lengthM,branchPoints:p,maxDatumAboveGroundM:fmt(fill),cutM:fmt(cut),protectedProbe,wet,blockersInSweep:[...blockersInSweep],padSections:lowFoundationPads,policy:"only a geometric approach to an internal rail; no route authorization"});
 }
}
const sel=results.find(a=>a.z0===170&&a.side==="west");
assert(sel&&sel.fitM>12&&sel.protectedProbe===0&&sel.wet===0&&sel.blockersInSweep.length===0);
const branch=compileFixedRailLane("main",[{id:"m02.return.upper.14.west.branch",points:sel.branchPoints}],.16,6,0);
const edge=branch.edges[0];
const oldSite=json(liftFile),oldPiers=oldSite.piers;
const h=(t)=>3*t*t-2*t*t*t;
const y=(t)=>sel.branchPoints.reduce((sum,p,i)=>sum+p[1]*[Math.pow(1-t,3),3*t*Math.pow(1-t,2),3*t*t*(1-t),t*t*t][i],0);
const pads=[176,182].map(z=>{
 const t=(z-170)/12, x=cx-2.76*h(t)-1.05, footSub=.55;
 const padPts=[-footSub,0,footSub].flatMap(dx=>[-footSub,0,footSub].map(dz=>[x+dx,z+dz]));
 const bad=padPts.filter(([a,b])=>reserved(a,b,.3)||path(a,b)<2||waters.surface(a,b,10.35)||blockers.some(q=>norm([q.x-a,q.z-b])<q.r+.4));
 const padHeights=padPts.map(([a,b])=>mesh(a,b));
 const yRock=Math.max(...padHeights), baseYM=Math.min(...padHeights)-.15, hYM=y(t)-.12;
 const nearestOld=Math.min(...oldPiers.map(q=>norm([x-q.X,z-q.Z])-.55-Math.SQRT1_2*q.padSpanM));
 assert(bad.length===0&&nearestOld>.25&&hYM-yRock>.05);
 return {id:"m02.return.upper.14.pier."+z,centre:[x,z],padPlanM:[1.1,1.1],heightBandM:[baseYM,hYM],highestActualRockM:yRock,footingProbeCount:padHeights.length,minStockOldPadSurfaceGapM:nearestOld,status:"measured pad candidate, not a mounted foundation"};
});
const common=old.edges.find(e=>e.id===sel.existingEdge);
let touch=null;
for(let mm=0;mm<=common.lengthM;mm+=.001){
 const q=old.at(common.s0+mm);if(q.position[2]>=170){touch=q;break;}
}
assert(touch&&norm(sub(touch.position,sel.joinPoint))<.0011);
const b0=branch.at(0);
const tangentDot=touch.tangent.reduce((acc,a,i)=>acc+a*b0.tangent[i],0);
assert(tangentDot>.99985);
const firstReserveS=old.edges.find(e=>e.id===sel.existingEdge).s0;
const stopOffset=1.7+1.2+.65;
const result={schema:"windstars.m02.return.upper-throat-candidate.v1",status:"HOLD",host:"NOT RUN",sources:{terrain:sha(read(field)),lift:sha(read(liftFile))},scope:"Unregistered Forge geometric candidate, not a new transport edge in production.",
 turn:{stableId:"m02.return.upper.14.turnout",existingEdgeKept:sel.existingEdge,branchId:edge.id,gaugeM:1.06,branchPoints:sel.branchPoints,lengthM:edge.lengthM,grade:edge.grade,minRadiusM:edge.radius,tangentDot,positionFitM:norm(sub(touch.position,sel.joinPoint)),
 sharedThroat:{owner:"existing upper track; leave existing geometry unchanged in this stage",noParallelRailMountBeforePhysicalFork:true,requireSinglePhysicalTurnoutAndAbsoluteRouteLock:true},
 support:{newPadCandidates:pads,commonSupportCandidateOldPierS:38,minimumScreenSlope:0,maxGroundAboveDatumM:sel.cutM,maxDatumAboveGroundM:sel.maxDatumAboveGroundM,buildAndLoadTest:"NOT RUN"},
 authority:{routeConnections:[],allowNewRoute:false,protectedStandingStopOffsetM:stopOffset,existingApproachSampleOldSM:firstReserveS,require:["Two physically measured seated positions","Lock and pose independent","Occupied throat prohibits motion","Unknown feedback or mismatched route => no movement grant"],explicitlyUnverified:["physical frog fit","existing high-deck capacity","movable tongue and lock aligned","bidirectional gameplay"]}},
 negatives:results.filter(a=>a.z0===162),screenedSite:sel};
console.log(JSON.stringify(result,null,2));
}finally{await s.close()}
