// Survey and build an opt-in intertie between two measured running lines.
// The editor owns the new edges and works, never the host stock or its switches.
import * as T from "three";
import {compileFixedRailLane, type RailEdge, type RailVec} from "../../src/cartography/rail-line";
import {railFrame, railSteels} from "../../src/cartography/rail-volume";
import type {ReturnMesh} from "../../src/cartography/m02-return-shared-mesh";
type Lane=ReturnType<typeof compileFixedRailLane>;
type Pin={edgeId:string;chainM:number;sign:1|-1;position:RailVec};
type Node=[number,number,number,number,number]; // x,z,yaw degrees from +X to +Z, height Y, rise/run
type Site={groundM:number;waterM:number|null;roadM:number;protected:boolean;occupied:boolean};
export type TerrainReader=(x:number,z:number)=>Site;
export type IntertiePlan={
 schema:"windstars.forge.m02.intertie.v1";id:string;gaugeM:1.06;layer:"L0";
 start:Pin;end:Pin;nodes:Node[];
 // Explicit bridge design zones. Outside them use the original 5.4 m short supports.
 bridges:{id:string;fromM:number;toM:number;limitM:number;depthM:number}[];
};
const V=T.Vector3,rad=Math.PI/180;
function fail(s:string):never { throw Error("M02 intertie: "+s); }
function resolvePin(lane:Lane,p:Pin):Node {
 if(![1,-1].includes(p.sign)||!Number.isFinite(p.chainM)||p.chainM<1.8||p.chainM>lane.lengthM-1.8)
  fail("unsafe or missing host chainage");
 const a=lane.at(p.chainM),[x,y,z]=a.position,[u,v,w]=a.tangent;
 if(a.edgeId!==p.edgeId||Math.abs(a.bankRad)>1e-7||p.position.length!==3||
    !p.position.every(Number.isFinite)||new V(...p.position).distanceTo(new V(x,y,z))>.0001)
  fail("host moved: "+p.edgeId);
 return [x,z,Math.atan2(w*p.sign,u*p.sign)/rad,y,v*p.sign/Math.hypot(u,w)];
}
export function compileIntertie(plan:IntertiePlan,before:Lane,after:Lane){
 if(plan.schema!=="windstars.forge.m02.intertie.v1"||plan.layer!=="L0"||plan.gaugeM!==1.06||
    !/^[a-z][a-z0-9.-]{3,50}$/.test(plan.id)||!plan.nodes.length)fail("invalid contract or gauge");
 const profile=[resolvePin(before,plan.start),...plan.nodes,resolvePin(after,plan.end)];
 const edges:RailEdge[]=profile.slice(1).map(([x,z,angle,y,h],i)=>{
  const [x0,z0,beta,y0,g]=profile[i],a=angle*rad,b=beta*rad;
  const r=Math.hypot(x-x0,z-z0)/(3*Math.cos(Math.atan2(Math.sin(a-b),Math.cos(a-b))/4)**2);
  return {id:plan.id+".e"+i,points:[[x0,y0,z0],[x0+r*Math.cos(b),y0+r*g,z0+r*Math.sin(b)],
   [x-r*Math.cos(a),y-r*h,z-r*Math.sin(a)],[x,y,z]]};
 });
 const lane=compileFixedRailLane("main",edges,.16,6,0);
 const fits=[{old:before,pin:plan.start,s:0},{old:after,pin:plan.end,s:lane.lengthM}].map(({old,pin,s})=>{
  const a=railFrame(old.at(pin.chainM)),b=railFrame(lane.at(s));
  const gapM=a.p.distanceTo(b.p),dot=a.f.dot(b.f)*pin.sign,up=a.u.dot(b.u);
  if(gapM>.001||dot<.99985||up<.99985)fail("socket mismatch "+pin.edgeId);
  return {edgeId:pin.edgeId,position:a.p.toArray(),gapM,dot,up};
 });
 let last=0;
 for(const b of plan.bridges){
  if(![b.fromM,b.toM,b.limitM,b.depthM].every(Number.isFinite)||b.depthM<.42||b.depthM>1.20||
   b.fromM<last||b.toM<=b.fromM||b.toM>lane.lengthM+.001||b.limitM>Math.min(42,b.depthM*38)||
   b.toM-b.fromM>b.limitM)fail("unbacked span "+b.id);
  last=b.toM;
 }
 return {lane,edges,fits,profile};
}
const tiny=1e-8;
export function buildIntertie(plan:IntertiePlan,before:Lane,after:Lane,site:TerrainReader){
 const compiled=compileIntertie(plan,before,after),{lane}=compiled,total=lane.lengthM;
 const depths=(s:number)=>Math.max(.42,...plan.bridges.map(b=>{
  const t=Math.max(0,Math.min(1,(s-b.fromM)/3,(b.toM-s)/3));
  return .42+(b.depthM-.42)*t;
 }));
 const cartesian=(s:number)=>railFrame(lane.at(s));
 const sample=(x:number,z:number)=>{
  const q=site(x,z);
  if(!q||!Number.isFinite(q.groundM)||!Number.isFinite(q.roadM)||
    (q.waterM!==null&&!Number.isFinite(q.waterM))||q.protected!==false)fail("protected or unknown site "+x+","+z);
  return q;
 };
 const stats={samples:0,waterHits:0,roadHits:0,waterGapM:Infinity,roadGapM:Infinity,
  minRailToGroundM:Infinity,minBearingRoadM:Infinity,maxPierM:0,maxShortSpanM:0};
 const n=Math.ceil(total/.125);
 for(let i=0;i<=n;i++){
  const s=i*total/n,f=cartesian(s),depth=depths(s);
  for(let k=-8;k<=8;k++){
   const p=f.p.clone().addScaledVector(f.right,k*1.35/8);
   const q=sample(p.x,p.z),clear=p.y-q.groundM;
   stats.samples++;
   if(q.occupied!==false||clear<.18)fail("ground or fixed object at "+s);
   stats.minRailToGroundM=Math.min(stats.minRailToGroundM,clear);
   if(q.waterM!==null){
    stats.waterHits++;stats.waterGapM=Math.min(stats.waterGapM,p.y-depth-q.waterM);
    if(p.y-depth-q.waterM<.55)fail("channel headroom at "+s);
   }
   if(q.roadM<2.1){
    stats.roadHits++;stats.roadGapM=Math.min(stats.roadGapM,clear-depth);
    if(clear-depth<2.60)fail("old road at "+s);
   }
  }
 }
 const bearing=(s:number)=>{
  const f=cartesian(s),t=f.f.clone().setY(0).normalize();
  let low=Infinity,high=-Infinity,road=Infinity;
  for(let i=-4;i<=4;i++)for(let j=-8;j<=8;j++){
   const p=f.p.clone().addScaledVector(t,i*.1125).addScaledVector(f.right,j*.12);
   const q=sample(p.x,p.z);
   if(q.waterM!==null||q.roadM<2.15||q.occupied!==false)return null;
   low=Math.min(low,q.groundM);high=Math.max(high,q.groundM);road=Math.min(road,q.roadM);
  }
  const top=f.p.y-depths(s)+.1,base=low-.20;
  if(top<=high+.34||top-base>13)return null;
  return {s,low,high,top,base,road};
 };
 type Seat=NonNullable<ReturnType<typeof bearing>>;
 const seats:Seat[]=[],spans:{fromM:number;toM:number;type:string}[]=[];
 const claim=(s:number,type:string)=>{
   const q=bearing(s);if(!q)fail("no dry clear abutment at "+s);
   const prev=seats.at(-1)?.s??0;
   if(type==="short"){
     stats.maxShortSpanM=Math.max(stats.maxShortSpanM,s-prev);
     if(s-prev>5.4+tiny)fail("unsupported ordinary span");
   }
   stats.minBearingRoadM=Math.min(stats.minBearingRoadM,q.road);
   stats.maxPierM=Math.max(stats.maxPierM,q.top-q.base);
   seats.push(q);spans.push({fromM:prev,toM:s,type});
 };
 // Both end datums are borne by pre-existing formations. Never add a pier under the old line.
 for(const b of plan.bridges){
  const a=seats.at(-1)?.s??0,num=Math.ceil((b.fromM-a)/5.4);
  for(let i=1;i<=num;i++)claim(a+(b.fromM-a)*i/num,"short");
  if(b.toM<total-.001)claim(b.toM,b.id);
  else spans.push({fromM:b.fromM,toM:total,type:b.id});
 }
 if(!spans.length||Math.abs(spans.at(-1)!.toM-total)>.001)fail("unresolved final approach");
 const geometry=fabricate(plan.id,lane,seats,depths);
 return {...compiled,spans,seats,stats,geometry};
}

// A single, visible cross-section supplies both Three and Rapier. Separate running
// surfaces so neither sleepers nor a deck under a missing rail can prove support.
function fabricate(id:string,lane:Lane,seats:{s:number;base:number;top:number;high:number}[],depth:(s:number)=>number){
 const parts:ReturnMesh[]=[];
 const pack=(tag:string,color:number)=>{
  const positions:number[]=[],indices:number[]=[];
  parts.push({id:id+"."+tag,color,positions,indices});
  return (rows:T.Vector3[][])=>{
   const first=positions.length/3;
   for(const [i,row] of rows.entries()){
    for(const v of row)positions.push(...v.toArray());
    if(i>0)for(let k=0;k<4;k++){
     const base=first+4*(i-1),a=base+k,b=base+(k+1)%4;
     indices.push(a,b,a+4,a+4,b,b+4);
    }
   }
   const a=first,b=a+4*(rows.length-1);
   indices.push(a,a+2,a+1,a,a+3,a+2,b,b+1,b+2,b,b+2,b+3);
  };
 };
 function face(p:T.Vector3,r:T.Vector3,u:T.Vector3,off:number,w:number,b:number,h:number){
  return [[-1,b],[-1,h],[1,h],[1,b]].map(([a,y])=>p.clone().addScaledVector(r,off+a*w/2).addScaledVector(u,y));
 }
 const worldY=new V(0,1,0);
 const count=Math.ceil(lane.lengthM/.34);
 const frames=Array.from({length:count+1},(_,i)=>{
  const s=i*lane.lengthM/count;return {...railFrame(lane.at(s)),s};
 });
 const deck=pack("bed",0x746c63);
 deck(frames.map(f=>face(f.p,f.right,worldY,0,2.06,-.182,-.004)));
 for(const side of [-1,1]){
  const name=side===1?"east":"west",girder=pack("stringer."+name,0x3c4b52);
  girder(frames.map(f=>face(f.p,f.right,worldY,side*.68,.236,-depth(f.s),-.166)));
  for(const [i,p]of railSteels.entries()){
   const draw=pack((i===railSteels.length-1?"head.":"profile."+i+".")+name,p.color);
   draw(frames.map(f=>face(f.p,f.right,f.u,side*.53,p.width,p.y-p.height/2,p.y+p.height/2)));
  }
 }
 const ties=pack("timber",0x74513d);
 for(let s=.29;s<lane.lengthM-.10;s+=.62){
  const f=railFrame(lane.at(s));
  ties([-.11,.11].map(t=>face(f.p.clone().addScaledVector(f.f,t),f.right,f.u,0,1.76,-.022,.112)));
 }
 for(const [index,b] of seats.entries()){
  const f=railFrame(lane.at(b.s)),t=f.f.clone().setY(0).normalize(),post=pack("pier."+index,0x706858);
  const box=(long:number,width:number,d:number,bottom:number,top:number)=>
   post([-1,1].map(k=>face(f.p.clone().setY(0).addScaledVector(t,k*long/2),f.right,worldY,d,width,bottom,top)));
  const footTop=Math.min(b.high+.15,b.top-.26);
  box(.90,1.92,0,b.base,footTop);
  box(.65,1.94,0,b.top-.25,b.top);
  for(const side of [-1,1])box(.59,.45,.61*side,footTop-.08,b.top-.16);
  const levels=Math.ceil((b.top-footTop)/2.65);
  for(let i=1;i<levels;i++){
   const y=footTop+(b.top-footTop)*i/levels;box(.35,1.46,0,y-.10,y+.10);
  }
 }
 return parts;
}
