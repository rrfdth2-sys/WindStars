/** Opt-in, direction-aware Forge construction. Both leads are solved from the old
 * run tangent; a shaft is not a sloping rail or a grant of movement authority. */
import {compileFixedRailLane,type RailEdge,type RailVec} from "../../src/cartography/rail-line";
import {compileLongShaft} from "./m02-long-shaft";
import {checkLoadedLiftPortPair} from "../../src/cartography/rail-lift";
import type {RailRegionSpec} from "../../src/cartography/rail-region";
type Plan={
  id:string; takeoffM:number; lowerRadiusM:number; exitDeg:number; lowerFlatM:number;
  departM:number; upperFlatM:number; firstRadiusM:number; mainRadiusM:number; profile:[number,number][];
};
type PairSource=Pick<RailRegionSpec["runs"][number],"id"|"edges"|"layer"|"gaugeM">;
type V2=[number,number];
const {cos,sin,tan,abs,hypot,PI,atan2,asin}=Math;
const xyz=(p:V2,y:number):RailVec=>[p[0],y,p[1]];
const xy=(p:RailVec):V2=>[p[0],p[2]];
const pt=(q:V2,a:number,r:number):V2=>[q[0]+r*cos(a),q[1]+r*sin(a)];
const heading=(t:RailVec)=>atan2(t[2],t[0]);
const check=(ok:boolean,reason:string)=>{if(!ok)throw Error('M02 interlayer: '+reason)};
function pen(p:V2,a:number){
 const path:{p:V2;q:V2;d:number;a:number;b:number;sign:number}[]=[];
 function advance(d:number){
   const q=pt(p,a,d);path.push({p,q,d,a,b:a,sign:0});p=q;
 }
 function turn(r:number,b:number){
   const n=Math.ceil(abs(b-a)/(PI/4)),step=(b-a)/n;
   for(let i=0;i<n;i++){
     const t=a+step,sign=Math.sign(step),c=pt(p,a+sign*PI/2,r),q=pt(c,t-sign*PI/2,r);
     path.push({p,q,d:r*abs(step),a,b:t,sign});p=q;a=t;
   }
 }
 function edges(id:string,h:(s:number)=>[number,number]):RailEdge[]{
  let s=0;return path.map(({p,q,d,a,b,sign},i)=>{
   const span=sign?4/3*d/abs(b-a)*tan(abs(b-a)/4):d/3;
   const [y,dy]=h(s),[v,dv]=h(s+=d);
   return {id:id+i,points:[xyz(p,y),xyz(pt(p,a,span),y+dy*span),xyz(pt(q,b,-span),v-dv*span),xyz(q,v)]};
  });
 }
 return {advance,turn,edges,get p(){return p},get length(){return path.reduce((s,e)=>s+e.d,0)}};
}
// Grades between the knots interpolate in rail-plan distance, not world X.
function profile(y:number,knots:[number,number][]){
 check(knots.length>=2&&knots.every(([s,k],i)=>Number.isFinite(s)&&abs(k)<=.16&&
  (i===0?s===0&&k===0:s>knots[i-1][0]))&&knots.at(-1)![1]===0,"vertical plan");
 return (s:number):[number,number]=>{
   let Y=y;
   for(let i=1;i<knots.length;i++){
    const [u,g]=knots[i-1],[v,k]=knots[i],x=Math.min(v,s),m=g+(k-g)*(x-u)/(v-u);
    Y+=(x-u)*(g+m)/2;
    if(x>=s)return [Y,m];
   }
   return [Y,0];
 };
}
export function buildShaftLeads(low:PairSource,high:PairSource,recipe:Plan){
 const {id,takeoffM,lowerRadiusM:r,exitDeg,lowerFlatM,upperFlatM:d,firstRadiusM:r0,mainRadiusM:r1}=recipe;
 check(low.gaugeM===1.06&&high.gaugeM===1.06&&low.layer!==high.layer&&
   Math.min(r,r0,r1)>=6&&Math.max(r,r0,r1)<=60&&exitDeg>=50&&exitDeg<=125&&
   recipe.departM>5&&recipe.departM<35&&Math.min(lowerFlatM,d)>=4.8&&Math.max(lowerFlatM,d)<=25,"geometry or donor");
 const lowerSource=compileFixedRailLane("main",low.edges,.16,6,0);
 const upperSource=compileFixedRailLane("main",high.edges,.16,6,0);
 check(takeoffM>=6.4&&takeoffM<=lowerSource.lengthM-3.6,"points window");
 const toe=lowerSource.at(takeoffM),ridge=upperSource.at(0);
 check(abs(toe.tangent[1])<1e-5&&abs(ridge.tangent[1])<1e-5,"landing tangent");
 const aim=heading(toe.tangent)+PI,psi=aim-(PI-exitDeg*PI/180),y0=toe.position[1];
 const l=pen(xy(toe.position),aim);
 l.turn(r,psi);l.advance(lowerFlatM);
 const lowEdges=l.edges(id+".b",()=>[y0,0]),shaft=pt(l.p,psi,2.775),exit=pt(l.p,psi,5.55);
 // Surface end feeds a clockwise arc, common tangent and anticlockwise return,
 // rather than putting both landings on the same face of the carrier.
 const P=xy(ridge.position),begin=heading(ridge.tangent)+PI,end=psi+PI;
 const Q=pt(exit,psi,d),a=pt(pt(P,begin,recipe.departM),begin-PI/2,r0),b=pt(Q,end+PI/2,r1);
 const dx=b[0]-a[0],dz=b[1]-a[1],gap=hypot(dx,dz);
 check(gap>r0+r1+.01,"no common tangent");
 const beta=atan2(dz,dx)-asin((r0+r1)/gap);
 check(beta<begin&&beta<end&&end-beta<2*PI,"invalid winding");
 const top=pen(P,begin);
 top.advance(recipe.departM*.40);top.advance(recipe.departM*.60);
 top.turn(r0,beta);top.advance(Math.sqrt(gap**2-(r0+r1)**2));top.turn(r1,end);top.advance(d);
 const knots:[number,number][]=[...recipe.profile,[top.length-d-2,-.11],[top.length-d,0]];
 const h=profile(ridge.position[1],knots),y1=h(top.length)[0];
 const highEdges=top.edges(id+".a",h).reverse().map((edge):RailEdge=>{
  const [a,b,c,d]=edge.points;
  return {id:edge.id,points:[d,c,b,a]};
 });
 function lead(key:string,layer:PairSource["layer"],edges:RailEdge[]){
  const run={id:key,layer,gaugeM:1.06,maxGrade:.16,minRadiusM:6,direction:"both" as const,edges};
  const lane=compileFixedRailLane("main",edges,.16,6,0);
  return {run,lane};
 }
 const bottom=lead(id+".low",low.layer,lowEdges),surface=lead(id+".high",high.layer,highEdges);
 const plan=compileLongShaft({schema:"windstars.forge.m02-long-shaft.v1",scope:"isolated-lab-only",id:id+".shaft",
   riseM:y1-y0,lowerY:y0,gaugeM:1.06,deckLengthM:5.55,deckWidthM:2.50,maxBayM:8,landingYs:[y0,y0+(y1-y0)]});
 const c={id:plan.id,measuredRiseM:plan.riseM,deckLengthM:plan.deckLengthM,deckWidthM:plan.deckWidthM,
   sweptHeadroomM:2.8,maxSpeedMps:1.2,accelerationMps2:.65,emergencyDecelMps2:1.05};
 const port=(f:ReturnType<typeof bottom.lane.at>)=>({position:f.position,tangent:f.tangent,gaugeM:1.06});
 const g={center:xyz(shaft,y0),forward:xyz([cos(psi),sin(psi)],0),
   low:port(bottom.lane.at(bottom.lane.lengthM)),high:port(surface.lane.at(0))};
 checkLoadedLiftPortPair(c,g.center,g.forward,g.low,g.high);
 const runs=[bottom.run,surface.run];
 const map:RailRegionSpec={schema:"windstars.rail.region.v1",world:"windstars",id,revision:1,north:"-Z",units:"m",
   runs,stops:[],links:[],lines:[],resources:[],devices:[
     {id:id+".switch",kind:"turnout",runId:bottom.run.id,sM:0,resources:[]},
     {id:plan.id,kind:"lift",runId:bottom.run.id,sM:bottom.lane.lengthM,resources:[]}
   ],ports:runs.flatMap(run=>(["start","end"] as const).map(end=>({id:run.id+"."+end,runId:run.id,end})))};
 return {map,plan,c,g,bottom,surface,toe,takeoffM,lowerSource,upperSource};
}
export type ShaftPair=ReturnType<typeof buildShaftLeads>;
