// Small detachable docks for already-surveyed engineering samples, not
// world-network endpoints. Cant/track/chainage remains the original lane.
import {applyBenchHeight,assertStripWinding,offset,type Bench,type GroundProbe,type RailSurveyLane,type Row,type TerrainGuard,type WorldPoint} from './m02-earthwork';
export type Dock = {id:string;title:string;sM:number;platform:{side:1|-1;center:WorldPoint}};
export type DockSupport = {id:string;stopId:string;kind:'platform';rows:readonly Row[]};
export type Stair = {id:string;stopId:string;steps:readonly (readonly [Row,Row])[];entry:WorldPoint;exit:WorldPoint;path:readonly WorldPoint[]};
export type CandidateDocks = {construction:{stops:Dock[]};strips:DockSupport[];stairways:Stair[];benches:Bench[];
 approaches:{stopId:string;landAt:WorldPoint;platformNose:WorldPoint}[];dryGroundLinks:{stopId:string;endXYZ:WorldPoint}[];
 accessWitness:{stopId:string;kind:"MEASURED_STAIRS"|"DOCK_ONLY";start:WorldPoint;status:string}[]};
type Design={id:string;title:string;nominalM:number;outward:1|-1};
const r=(v:number)=>Number(v.toFixed(5));
const point=(p:WorldPoint)=>p.map(r) as unknown as WorldPoint;
const clamp=(x:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
const finite=(x:number)=>Number.isFinite(x);

function pathLimit(lane:RailSurveyLane){
 const samples:Array<readonly [number,number]>=[];
 for(let i=0,n=Math.ceil(lane.lengthM/.22);i<=n;i++){
  const q=lane.at(i*lane.lengthM/n).position;samples.push([q[0],q[2]]);
 }
 return (x:number,z:number)=>{
  let closest=Infinity;
  for(let j=1;j<samples.length;j++){
   const a=samples[j-1],b=samples[j],dx=b[0]-a[0],dz=b[1]-a[1];
   const u=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz));
   closest=Math.min(closest,Math.hypot(x-a[0]-u*dx,z-a[1]-u*dz));
  }
  return closest;
 };
}

/** Candidate platform is allowed a measured longitudinal grade (≤16%) only
 * for the existing latched holding/braking cart. Everything stepped has
 * real matched render/collision faces and foundation pegs on dry native soil. */
export function forgeSurveyedSampleDocks(lane:RailSurveyLane,described:readonly Design[],base:GroundProbe,protectedAt:TerrainGuard):CandidateDocks{
 if(described.length!==2)throw Error('M02 sample requires two genuinely surveyed docks');
 const nearLane=pathLimit(lane);
 const result:CandidateDocks={construction:{stops:[]},strips:[],stairways:[],benches:[],approaches:[],dryGroundLinks:[],accessWitness:[]};
 const bearing=(p:WorldPoint)=>!protectedAt(p[0],p[2])&&nearLane(p[0],p[2])>=1.28;
 for(const def of described){
  let landed=false, fallback:{p:Dock;rows:Row[];bench?:Bench;start:WorldPoint;cost:number}|undefined;
  for(const nudge of [0,.25,-.25,.50,-.50,.75,-.75]){
   const sM=def.nominalM+nudge, half=2.30, width=.65;
   if(sM<2.70||sM>lane.lengthM-2.70)continue;
   const q=lane.at(sM),{position:p,tangent:t}=q,hz=Math.hypot(t[0],t[2]),f:WorldPoint=[t[0]/hz,0,t[2]/hz],grade=t[1]/hz;
   if(Math.abs(grade)>.16)continue;
   for(const side of [-1,1] as const)for(const dv of [.50,.60,.66]){
    if(landed)break;
    const center=offset(p,t,0,2.02*side,p[1]+dv);
    const deck=(u:number,v:number)=>offset(center,f,u,v,center[1]+u*grade);
    let requiredCut=0, admissible=true;
    for(let j=0;j<=24;j++)for(let k=0;k<=6;k++){
     const a=deck(half*(j/12-1),width*(k/3-1)), h=base(a[0],a[2]);
     if(!bearing(a)||!finite(h)||a[1]-h>3.45){admissible=false;break;}
     requiredCut=Math.max(requiredCut,h+.030-a[1]);
    }
    if(!admissible||requiredCut>.16)continue;
    const bench:Bench={stopId:def.id,center,tangent:f,halfLengthM:half,halfWidthM:width,bevelM:.22,floorYM:center[1]-.030,maxCutM:.16,grade};
    const ground=requiredCut>0?applyBenchHeight(base,[bench]):base;
    for(let j=0;requiredCut>0&&j<=32;j++)for(let k=0;k<=12;k++){
     const a=deck((half+.23)*(j/16-1),(width+.23)*(k/6-1));
     if(!bearing(a)&&ground(a[0],a[2])!==base(a[0],a[2]))admissible=false;
    }
    if(!admissible)continue;
    const rows:Row[]=[],drow=(u:number):Row=>{
     const left=deck(u,-width),right=deck(u,width);
     return {left:point(left),right:point(right),leftGroundY:r(ground(left[0],left[2])),rightGroundY:r(ground(right[0],right[2]))};
    };
    for(let j=0;j<=24;j++)rows.push(drow(half*(j/12-1)));
    assertStripWinding(def.id,rows);
    const startOnDock=deck(-1.88*def.outward,0);
    const pDock={id:def.id,title:def.title,sM,platform:{side,center:point(center)}};
    const cost=requiredCut+dv*.02+Math.abs(nudge)*.01;
    if(!fallback||cost<fallback.cost)fallback={p:pDock,rows,bench:requiredCut>0?bench:undefined,start:point(startOnDock),cost};
    // Align with the dock at first, then fan gently away from the track.
    const start=deck(def.outward*half,0);
    for(const yaw of [0,.14,-.14,.28,-.28,.44,-.44,.61,-.61,.79,-.79]){
     if(landed)break;
     const u:WorldPoint=[def.outward*(f[0]*Math.cos(yaw)-f[2]*Math.sin(yaw)),0,def.outward*(f[2]*Math.cos(yaw)+f[0]*Math.sin(yaw))];
     for(let v=3.2;v<=10.4&&!landed;v+=.30){
      const end=offset(start,u,v,0), endY=ground(end[0],end[2])+.030, drop=start[1]-endY;
      if(!bearing(end)||Math.abs(drop)>3.3)continue;
      const count=Math.max(7,Math.ceil(v/.39),Math.ceil(Math.abs(drop)/.175)+1),rise=drop/(count-1);
      if(v/count<.29||Math.abs(rise)>.175)continue;
      const from=(k:number,x:number,y:number)=>offset(start,u,k*v/count,x,y);
      const ab=(k:number,y:number):Row=>{
       const left=from(k,-.55,y),right=from(k,.55,y);
       return {left:point(left),right:point(right),leftGroundY:r(ground(left[0],left[2])),rightGroundY:r(ground(right[0],right[2]))};
      };
      const steps:Array<readonly[Row,Row]>=[];let okay=true;
      for(let j=0;j<count;j++){
       const y=start[1]-rise*j;
       const A=ab(j,y),B=ab(j+1,y);
       for(const x of [-.55,0,.55])for(const q of [j,j+.5,j+1]){
        const f=from(q,x,y), d=y-ground(f[0],f[2]);
        if(!bearing(f)||d<-.025||d>3.45){okay=false;break;}
       }
       if(!okay)break;
       assertStripWinding(def.id+'.step', [A,B]);steps.push([A,B]);
      }
      // Verify the lower step joins a normal-standing patch, rather than a
      // closed cut wall, wet rim or elevated game spawn.
      const landing=offset(start,u,v+.86,0);
      for(const off of [-.5,0,.5])for(const a of [v,v+.4,v+.86]){
       const f=offset(start,u,a,off),h=ground(f[0],f[2]);
       if(!bearing(f)||Math.abs(h-endY)>.145)okay=false;
      }
      if(!okay)continue;
      const b=point([landing[0],ground(landing[0],landing[2]),landing[2]]);
      const rampPath=Array.from({length:4},(_,i)=>{const k=(i+1)*count/5;return point(from(k,0,start[1]-rise*Math.floor(k)));});
      const stairId=def.id+'.dry-stairs';
      result.construction.stops.push({id:def.id,title:def.title,sM,platform:{side,center:point(center)}});
      result.strips.push({id:def.id+'.deck',stopId:def.id,kind:'platform',rows});
      if(requiredCut>0)result.benches.push(bench);
      result.stairways.push({id:stairId,stopId:def.id,steps,entry:point(start),exit:point([end[0],endY,end[2]]),path:rampPath});
      result.approaches.push({stopId:def.id,landAt:point([end[0],endY,end[2]]),platformNose:point(start)});
      result.dryGroundLinks.push({stopId:def.id,endXYZ:b});
      result.accessWitness.push({stopId:def.id,kind:"MEASURED_STAIRS",start:b,status:"grounded route measured, real game NOT RUN"});
      landed=true;
     }
    }
   }
   if(landed)break;
  }
  if(!landed){
   if(!fallback)throw Error('M02 engineering berth has no measured dry foundation: '+def.id);
   result.construction.stops.push(fallback.p);
   result.strips.push({id:def.id+'.deck',stopId:def.id,kind:'platform',rows:fallback.rows});
   if(fallback.bench)result.benches.push(fallback.bench);
   result.accessWitness.push({stopId:def.id,kind:"DOCK_ONLY",start:fallback.start,
    status:"HOLD natural path beyond the physically supported trial dock; a normal save on the dock is usable only for sample driving"});
  }
 }
 return result;
}
