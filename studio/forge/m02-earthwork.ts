// Geometry only: all XYZ and arc lengths are metres in the existing L0 world.
// The runtime owns the shared mesh/collider and must consume the same rows.
// No edit is applied to the production terrain or save system by importing this.
import type {RegionalRailIndex} from "../../src/cartography/rail-region";
export type WorldPoint = readonly [number, number, number];
type Pose = {readonly position: WorldPoint; readonly tangent: WorldPoint};
export type RailSurveyLane = {readonly lengthM: number; at(sM: number): Pose};
type PlatformSpec = { id: string; sM: number; platform: {
  side: number; centerOffsetM: number; widthM: number; lengthM: number; datumOffsetM: number;
} };
export type GroundProbe = (x:number,z:number)=>number;
export type TerrainGuard = (x:number,z:number)=>boolean;
export type Waypoint = readonly [number,number];
export type FootpathSpec = { stopId:string; nose:'west'|'east'; waypoints:readonly Waypoint[]; leadM?:number; landingFeatherM?:number;
  landingStyle?:'feathered'|'level-step';
  /** Optional local tangent fit at the deck nose. Measured from the deck,
   * never from the ground-side landing. No change to the footprint. */
  deckTransition?:{levelM:number;blendEndM:number};
  /** Stable published old-region anchor, not a teleport or entrance radius. */
  anchorId:string; };
const stationStrip='PLATFORM';
const projectArea=(p:WorldPoint,q:WorldPoint,r:WorldPoint)=>(q[0]-p[0])*(r[2]-p[2])-(q[2]-p[2])*(r[0]-p[0]);
const bevelM=.28, lowerM=.024, maxWestBenchCutM=.16;
const float=(n:number)=>Number(n.toFixed(4));
export const offset=(p:WorldPoint,t:WorldPoint,u:number,v:number,y=p[1]):WorldPoint=>{
  const n=Math.hypot(t[0],t[2]);
  if(!Number.isFinite(n)||n<1e-9) throw Error('M02: invalid horizontal frame');
  const x=t[0]/n,z=t[2]/n;
  return [p[0]+x*u-z*v,y,p[2]+z*u+x*v];
};
const check=(ok:unknown,msg:string)=>{if(!ok)throw Error('M02: '+msg)};
const smooth=(x:number)=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
export type Row = {left:WorldPoint; right:WorldPoint; leftGroundY:number; rightGroundY:number};
type Strip = {id:string;stopId?:string;kind:'formation'|'platform'|'approach';rows:Row[];
  footingFor?:{id:string;startRow:number}};
/** Local spread course below a tall formation, not an increased wall limit.
 * Same stationing as upper work; the wider lower courses are real closed
 * solids on the native survey, with visible shoulders and blocking walls. */
type SpreadCourse={fromM:number;toM:number;riseM:number;widenM:number};
export type Bench = {stopId:string;center:WorldPoint;tangent:WorldPoint;halfLengthM:number;halfWidthM:number;bevelM:number;floorYM:number;maxCutM:number;grade?:number};
const writePoint=(p:WorldPoint):WorldPoint=>[float(p[0]),float(p[1]),float(p[2])];
export function applyBenchHeight(base:GroundProbe, benches:readonly Bench[]):GroundProbe{
  return (x,z)=>{
    const h=base(x,z);
    let lower=h;
    for(const b of benches){
      const [dx,dz]=[x-b.center[0],z-b.center[2]], [tx,,tz]=b.tangent;
      const fx=dx*tx+dz*tz, side=-dx*tz+dz*tx;
      const excess=Math.max(Math.abs(fx)-b.halfLengthM,Math.abs(side)-b.halfWidthM);
      if(excess>=b.bevelM) continue;
      const limit=h-Math.min(b.maxCutM, Math.max(0,h-b.floorYM-(b.grade??0)*fx))*(1-smooth(excess/b.bevelM));
      lower=Math.min(lower,limit);
    }
    return lower;
  };
}

export function assertStripWinding(id:string, rows:readonly Row[]):number {
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1],b=rows[i];
    check(projectArea(a.left,a.right,b.left)<-.008&&projectArea(b.left,a.right,b.right)<-.008,
      'folded strip cross-section '+id+' at row '+i);
  }
  return 2*(rows.length-1);
}

export function buildM02Earthwork(lane:RailSurveyLane, stops:readonly PlatformSpec[], paths:readonly FootpathSpec[],
  base:GroundProbe, protectedAt:TerrainGuard, policy:{maxWalkGrade:number;maxRiseM:number;terrainMarginM?:number;spreadCourses?:readonly SpreadCourse[];extension?:{regionId:string;index:RegionalRailIndex}}) {
  check(Number.isFinite(lane.lengthM)&&lane.lengthM>=8,'incomplete lane');
  const e=policy.extension;
  check(stops.length===paths.length&&stops.length===(e?1:2)&&new Set(stops.map(s=>s.id)).size===stops.length,
    'expected complete and distinct stops and approach specifications');
  const addition=e?.index.regions.find(r=>r.id===e.regionId);
  if(e){
    // Fail closed for a single terminal. Only the new owner of a real
    // admitted physical seam may supply one deck, never an orphaned lane.
    const joins=e.index.links.filter(l=>l.owner===e.regionId),r=addition?.runs[0],s=addition?.stopAnchors[0];
    const j=joins[0],port=j&&(j.from.regionId===e.regionId?j.from:j.to);
    check(e.index.scope==='world'&&addition?.runs.length===1&&addition.stopAnchors.length===1&&
      joins.length===1&&port.regionId===e.regionId&&j.gapM<.001&&j.tangentDot>.99985&&r&&r.id===port.runId&&
      Math.abs(r.lengthM-lane.lengthM)<1e-6&&s?.id===stops[0].id&&Math.abs(s.sM-stops[0].sM)<1e-6,
      'single-stop extension requires a registered boundary and matching berth');
    for(let i=0,n=Math.ceil(lane.lengthM/.20);i<=n;i++){
      const d=i*lane.lengthM/n,a=lane.at(d),b=r!.at(d);
      check(a.position.every((v,k)=>Math.abs(v-b.position[k])<.001)&&
        a.tangent.every((v,k)=>Math.abs(v-b.tangent[k])<.001),'earthwork differs from admitted extension');
    }
  }
  const strips:Strip[]=[], benches:Bench[]=[];
  const stats={gridStepM:.20,supportCheckCount:0,slopeCheckCount:0,benchProbeCount:0,maxBenchCutM:0,stripTriangles:0,
    minFormationGapM:Infinity,maxFormationGapM:0,maxApproachGrade:0,maxSupportRiseM:0};
  const planned=stops.map(c=>{
    const q=lane.at(c.sM),{position:p,tangent:t}=q,{side,centerOffsetM,widthM,lengthM,datumOffsetM}=c.platform;
    const n=Math.hypot(t[0],t[2]),tf:WorldPoint=[t[0]/n,0,t[2]/n];
    check((side===1||side===-1)&&c.sM>lengthM/2&&c.sM<lane.lengthM-lengthM/2&&Math.abs(t[1])<.001,'invalid or non-flat berth '+c.id);
    const center=offset(p,tf,0,side*centerOffsetM,p[1]+datumOffsetM);
    return {stop:c,center,tangent:tf,halfLengthM:lengthM/2,halfWidthM:widthM/2};
  });
  for(const site of planned){
    const {stop,center,tangent,halfLengthM,halfWidthM}=site;
    let cut=0;
    const reachL=halfLengthM+bevelM, reachW=halfWidthM+bevelM;
    for(let i=0;i<=Math.ceil(reachL*16);i++)for(let j=0;j<=Math.ceil(reachW*16);j++){
      const a=(2*i/Math.ceil(reachL*16)-1)*reachL,b=(2*j/Math.ceil(reachW*16)-1)*reachW;
      const p=offset(center,tangent,a,b),h=base(p[0],p[2]);
      if(Math.abs(a)<=halfLengthM&&Math.abs(b)<=halfWidthM)cut=Math.max(cut,h-center[1]+lowerM);
    }
    check(cut<=maxWestBenchCutM,'cannot seat platform without deep grading '+stop.id);
    if(cut>0){
      const b={stopId:stop.id,center,tangent,halfLengthM,halfWidthM,bevelM,floorYM:center[1]-lowerM,maxCutM:maxWestBenchCutM};
      const cutHeight=applyBenchHeight(base,[b]);
      // Include the feathered edge around the deck, never a protected road or shore.
      for(let i=0;i<=48;i++)for(let j=0;j<=20;j++){
        const p=offset(center,tangent,(2*i/48-1)*reachL,(2*j/20-1)*reachW);
        const d=base(p[0],p[2])-cutHeight(p[0],p[2]);stats.benchProbeCount++;
        if(d>1e-9){
          check(!protectedAt(p[0],p[2]),'bench would modify protected ground '+stop.id);
          stats.maxBenchCutM=Math.max(d,stats.maxBenchCutM);
        }
      }
      benches.push(b);
    }
  }
  const ground=applyBenchHeight(base,benches);
  const contact=(p:WorldPoint,role:string,supportY?:number)=>{
    const h=supportY??ground(p[0],p[2]),gap=p[1]-h;
    check(Number.isFinite(h)&&!protectedAt(p[0],p[2]),role+' crosses protected ground');
    check(gap>=-(policy.terrainMarginM??.012)&&gap<=policy.maxRiseM, role+' lacks surface clearance or support budget ('+gap.toFixed(3)+'m)');
    stats.supportCheckCount++;stats.maxSupportRiseM=Math.max(stats.maxSupportRiseM,gap);
    return h;
  };
  const row=(left:WorldPoint,right:WorldPoint,role:string,supportY?:number):Row=>{
    const u=contact(left,role,supportY), v=contact(right,role,supportY), middle:WorldPoint=left.map((x,i)=>(x+right[i])/2) as unknown as WorldPoint;
    const m=contact(middle,role,supportY);
    if(role==='formation')for(const [p,h] of [[left,u],[right,v],[middle,m]] as const){
      stats.minFormationGapM=Math.min(stats.minFormationGapM,p[1]-h);stats.maxFormationGapM=Math.max(stats.maxFormationGapM,p[1]-h);
    }
    return {left:writePoint(left),right:writePoint(right),leftGroundY:float(u),rightGroundY:float(v)};
  };
  const rows:Row[]=[], sc=Math.ceil(lane.lengthM/stats.gridStepM);
  const formationId=addition?addition.runs[0].id+'.formation':'m02.east-meadow.creekwind-sw.formation';
  const footings=(policy.spreadCourses??[]).map((plan,i,plans)=>{
    const {fromM,toM,riseM,widenM}=plan;
    check(e&&plans.length<=4&&fromM>=.4&&toM<=lane.lengthM-.4&&toM-fromM>=1&&
      (!i||plans[i-1].toM+.4<=fromM)&&riseM>=.16&&riseM<=1.5&&widenM>=.12&&widenM<=.75,
      'invalid bearing course bounds');
    const strip:Strip={id:formationId+'.spread.'+i,kind:'formation',rows:[],
      footingFor:{id:formationId,startRow:Math.ceil(sc*fromM/lane.lengthM)}};
    return {plan,strip};
  });
  for(let i=0;i<=sc;i++){
    const s=lane.lengthM*i/sc, {position:p,tangent:t}=lane.at(s);
    const tapered=smooth((s-10.5)/1.2)*smooth((18-s)/1.2);
    const left=e?1.38:1.38-(1.38-1.24)*tapered;
    const footing=footings.find(f=>s>=f.plan.fromM&&s<=f.plan.toM);
    let cap:number|undefined;
    if(footing){
      const {plan,strip}=footing,w=1.38+plan.widenM;
      const bed=Array.from({length:17},(_,j)=>{
        const [x,,z]=offset(p,t,0,w*(j/8-1));
        check(!protectedAt(x,z),'spread footing crosses protected ground');
        return ground(x,z);
      });
      cap=float(Math.max(...bed)+plan.riseM);
      check(cap-Math.min(...bed)<=policy.maxRiseM&&cap<p[1]-.20,'spread footing lacks support or headroom');
      check(i===strip.footingFor!.startRow+strip.rows.length,'spread footing stationing changed');
      strip.rows.push(row(offset(p,t,0,-w,cap),offset(p,t,0,w,cap),'spread'));
    }
    rows.push(row(offset(p,t,0,-left,p[1]-.04),offset(p,t,0,1.38,p[1]-.04),'formation',cap));
  }
  strips.push({id:formationId,kind:'formation',rows},...footings.map(f=>f.strip));
  const approaches=[];
  for(const site of planned){
    const {stop,center,tangent,halfLengthM,halfWidthM}=site;
    const detail=paths.find(a=>a.stopId===stop.id);
    check(detail&&detail!.waypoints.length===2,'missing apron control and dry landing '+stop.id);
    const {nose,waypoints,anchorId,leadM=1.15,landingFeatherM=.95,landingStyle='feathered'}=detail!, sign=nose==='west'?-1:1;
    check(landingStyle==='feathered'||(e&&landingStyle==='level-step'),'only registered extension can have a level landing step');
    const deck:Row[]=[], n=Math.ceil(2*halfLengthM/stats.gridStepM);
    for(let i=0;i<=n;i++){
      const u=halfLengthM*(2*i/n-1);
      deck.push(row(offset(center,tangent,u,-halfWidthM),offset(center,tangent,u,halfWidthM),stationStrip+' '+stop.id));
    }
    strips.push({id:stop.id+'.deck',stopId:stop.id,kind:'platform',rows:deck});
    const join=offset(center,tangent,sign*halfLengthM,0);
    const direction:WorldPoint=[tangent[0]*sign,0,tangent[2]*sign];
    check(Number.isFinite(leadM)&&leadM>=.30&&leadM<=2.0,'invalid approach tangent lead '+stop.id);
    const knots=[join, offset(join,direction,leadM,0),...waypoints.map(([x,z])=>[x,0,z] as WorldPoint)];
    const last=knots.length-1, end=knots[last], toeWidth=halfWidthM*.76;
    let endY=base(end[0],end[2])+.024;
    let toe:undefined|{kind:'LEVEL_STEP';maxCentreRiseM:number;maxEdgeRiseM:number;clearWidthM:number;nativeGroundM:number};
    if(landingStyle==='level-step'){
      // Do not flatten the existing crossfall. A short, level, founded nose
      // ends in one low step sized to an ordinary player capsule. Both the
      // daily route and the original terrain remain exactly as surveyed.
      const before=knots[last-1],t=[end[0]-before[0],0,end[2]-before[2]] as const;
      const native=(along:number,across:number)=>{
        const a=offset(end,t,along,across);
        return base(a[0],a[2]);
      };
      endY=Math.max(...Array.from({length:17},(_,j)=>native(0,toeWidth*(j/8-1))))+.018;
      let mid=0,edge=0;
      for(let j=0;j<=16;j++)for(const u of [0,.10,.20]){
        const v=toeWidth*(j/8-1),d=endY-native(u,v);
        edge=Math.max(edge,Math.abs(d));if(Math.abs(v)<=.23){mid=Math.max(mid,Math.abs(d));}
      }
      check(mid<=.175&&edge<=.31,'unsupported low landing step '+stop.id);
      toe={kind:'LEVEL_STEP',maxCentreRiseM:float(mid),maxEdgeRiseM:float(edge),clearWidthM:2*toeWidth,nativeGroundM:float(native(0,0))};
    }
    // Cubic, rather than separate straight quads, to preserve cross-section
    // ordering around the two inside turns. Exact tangent at the deck interface.
    const curve=(t:number)=>{
      const u=1-t,a=knots[0],b=knots[1],c=knots[2],d=knots[3];
      const coord=(i:0|2)=>u*u*u*a[i]+3*u*u*t*b[i]+3*u*t*t*c[i]+t*t*t*d[i];
      const deriv=(i:0|2)=>3*(u*u*(b[i]-a[i])+2*u*t*(c[i]-b[i])+t*t*(d[i]-c[i]));
      return {p:[coord(0),0,coord(2)] as WorldPoint,t:[deriv(0),0,deriv(2)] as WorldPoint};
    };
    const arc:number[]=[0];
    let p=curve(0).p;
    for(let i=1;i<=128;i++){
      const q=curve(i/128).p;
      arc[i]=arc[i-1]+Math.hypot(q[0]-p[0],q[2]-p[2]); p=q;
    }
    check(Number.isFinite(landingFeatherM)&&landingFeatherM>=.50&&landingFeatherM<=arc[128]*.60,'invalid dry landing damping length '+stop.id);
    const length=arc[128], grade=(endY-join[1])/length;stats.slopeCheckCount++;
    check(length>=2&&Math.abs(grade)<=policy.maxWalkGrade,'approach grade to real dry ground '+stop.id);
    stats.maxApproachGrade=Math.max(stats.maxApproachGrade,Math.abs(grade));
    const blend=detail!.deckTransition;
    if(blend!==undefined)check(blend&&Number.isFinite(blend.levelM)&&Number.isFinite(blend.blendEndM)&&
      blend.levelM>=stats.gridStepM&&blend.levelM<=.75&&blend.blendEndM>=blend.levelM+.50&&
      blend.blendEndM<=Math.min(length*.5,length-landingFeatherM),'invalid deck transition '+stop.id);
    const stripsAccess:Row[]=[], nAccess=Math.ceil(length/stats.gridStepM);
    let maxLocalWalkGrade=0, maxLocalCrossSlope=0;
    for(let i=0;i<=nAccess;i++){
      const distance=length*i/nAccess;
      let j=1;while(j<128&&arc[j]<distance)j++;
      const t=(j-1+(distance-arc[j-1])/(arc[j]-arc[j-1]))/128;
      // Fit only the first span. The actual sampled edge grade and
      // crossfall below, not the nominal grade, decide acceptance.
      const gain=blend?smooth((distance-blend.levelM)/(blend.blendEndM-blend.levelM)):1;
      const {p,t:section}=curve(t), position:WorldPoint=[p[0],join[1]+distance*grade*gain,p[2]];
      const width=halfWidthM*(1-.24*smooth((distance-length+1.1)/1.1));
      const seatFoot=(v:number):WorldPoint=>{
        const q=offset(position,section,0,v),h=ground(q[0],q[2]);
        const weathered=q[1]+Math.max(0,h+.009-q[1])*smooth(distance/.60);
        const feather=toe?0:smooth((distance-length+landingFeatherM)/landingFeatherM);
        return [q[0],weathered*(1-feather)+(h+.024)*feather,q[2]];
      };
      // Approaches at a platform's western nose travel reversed. Flip the
      // cross-frame as well, keeping the same positive-up triangle winding.
      const L=seatFoot(-width),R=seatFoot(width),before=stripsAccess.at(-1);
      maxLocalCrossSlope=Math.max(maxLocalCrossSlope,Math.abs(R[1]-L[1])/(2*width));
      if(before)for(const [a,b] of [[before.left,L],[before.right,R]] as const){
        const len=Math.hypot(b[0]-a[0],b[2]-a[2]);
        if(len>1e-6)maxLocalWalkGrade=Math.max(maxLocalWalkGrade,Math.abs(b[1]-a[1])/len);
      }
      stripsAccess.push(row(L,R,'approach '+stop.id));
    }
    check(Math.max(maxLocalWalkGrade,maxLocalCrossSlope)<=policy.maxWalkGrade,
      'actual approach grade or crossfall exceeds budget '+stop.id+' ('+maxLocalWalkGrade.toFixed(3)+', '+maxLocalCrossSlope.toFixed(3)+')');
    stats.maxApproachGrade=Math.max(stats.maxApproachGrade,maxLocalWalkGrade);
    strips.push({id:stop.id+'.apron',stopId:stop.id,kind:'approach',rows:stripsAccess});
    approaches.push({stopId:stop.id,anchorId,laneDistanceM:float(stop.sM),lengthM:float(length),grade:float(grade),maxEdgeGrade:float(maxLocalWalkGrade),maxCrossSlope:float(maxLocalCrossSlope),
      platformNose:writePoint(join),landAt:writePoint([knots[last][0],endY,knots[last][2]]),...(toe?{toe}:{})});
  }
  stats.stripTriangles=strips.reduce((n,strip)=>n+assertStripWinding(strip.id,strip.rows),0);
  return {strips,benches,approaches,measurements:stats};
}
