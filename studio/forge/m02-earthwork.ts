// Geometry only: all XYZ and arc lengths are metres in the existing L0 world.
// The runtime owns the shared mesh/collider and must consume the same rows.
// No edit is applied to the production terrain or save system by importing this.
export type WorldPoint = readonly [number, number, number];
type Pose = {readonly position: WorldPoint; readonly tangent: WorldPoint};
export type RailSurveyLane = {readonly lengthM: number; at(sM: number): Pose};
type PlatformSpec = { id: string; sM: number; platform: {
  side: number; centerOffsetM: number; widthM: number; lengthM: number; datumOffsetM: number;
} };
export type GroundProbe = (x:number,z:number)=>number;
export type TerrainGuard = (x:number,z:number)=>boolean;
export type Waypoint = readonly [number,number];
export type FootpathSpec = { stopId:string; nose:'west'|'east'; waypoints:readonly Waypoint[];
  /** Stable published old-region anchor, not a teleport or entrance radius. */
  anchorId:string; };
const stationStrip='PLATFORM';
const bevelM=.28, lowerM=.024, maxWestBenchCutM=.16;
const float=(n:number)=>Number(n.toFixed(4));
const offset=(p:WorldPoint,t:WorldPoint,u:number,v:number,y=p[1]):WorldPoint=>{
  const n=Math.hypot(t[0],t[2]);
  if(!Number.isFinite(n)||n<1e-9) throw Error('M02: invalid horizontal frame');
  const x=t[0]/n,z=t[2]/n;
  return [p[0]+x*u-z*v,y,p[2]+z*u+x*v];
};
const check=(ok:unknown,msg:string)=>{if(!ok)throw Error('M02: '+msg)};
const smooth=(x:number)=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
type Row = {left:WorldPoint; right:WorldPoint; leftGroundY:number; rightGroundY:number};
type Strip = {id:string;stopId?:string;kind:'formation'|'platform'|'approach';rows:Row[]};
export type Bench = {stopId:string;center:WorldPoint;tangent:WorldPoint;halfLengthM:number;halfWidthM:number;bevelM:number;floorYM:number;maxCutM:number};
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
      const limit=h-Math.min(b.maxCutM, Math.max(0,h-b.floorYM))*(1-smooth(excess/b.bevelM));
      lower=Math.min(lower,limit);
    }
    return lower;
  };
}

export function buildM02Earthwork(lane:RailSurveyLane, stops:readonly PlatformSpec[], paths:readonly FootpathSpec[],
  base:GroundProbe, protectedAt:TerrainGuard, policy:{maxWalkGrade:number;maxRiseM:number;terrainMarginM?:number}) {
  check(Number.isFinite(lane.lengthM)&&lane.lengthM>=8,'incomplete lane');
  check(stops.length===paths.length&&stops.length===2&&new Set(stops.map(s=>s.id)).size===stops.length,'expected distinct paired stops and approach specifications');
  const strips:Strip[]=[], benches:Bench[]=[];
  const stats={gridStepM:.20,supportCheckCount:0,slopeCheckCount:0,benchProbeCount:0,maxBenchCutM:0,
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
  const contact=(p:WorldPoint,role:string)=>{
    const h=ground(p[0],p[2]),gap=p[1]-h;
    check(Number.isFinite(h)&&!protectedAt(p[0],p[2]),role+' crosses protected ground');
    check(gap>=-(policy.terrainMarginM??.012)&&gap<=policy.maxRiseM, role+' lacks surface clearance or support budget ('+gap.toFixed(3)+'m)');
    stats.supportCheckCount++;stats.maxSupportRiseM=Math.max(stats.maxSupportRiseM,gap);
    return h;
  };
  const row=(left:WorldPoint,right:WorldPoint,role:string):Row=>{
    const u=contact(left,role), v=contact(right,role), middle:WorldPoint=left.map((x,i)=>(x+right[i])/2) as unknown as WorldPoint;
    const m=contact(middle,role);
    if(role==='formation')for(const [p,h] of [[left,u],[right,v],[middle,m]] as const){
      stats.minFormationGapM=Math.min(stats.minFormationGapM,p[1]-h);stats.maxFormationGapM=Math.max(stats.maxFormationGapM,p[1]-h);
    }
    return {left:writePoint(left),right:writePoint(right),leftGroundY:float(u),rightGroundY:float(v)};
  };
  const rows:Row[]=[], sc=Math.ceil(lane.lengthM/stats.gridStepM);
  for(let i=0;i<=sc;i++){
    const s=lane.lengthM*i/sc, {position:p,tangent:t}=lane.at(s);
    const tapered=smooth((s-10.5)/1.2)*smooth((18-s)/1.2);
    const left=1.38-(1.38-1.24)*tapered;
    rows.push(row(offset(p,t,0,-left,p[1]-.04),offset(p,t,0,1.38,p[1]-.04),'formation'));
  }
  strips.push({id:'m02.east-meadow.creekwind-sw.formation',kind:'formation',rows});
  const approaches=[];
  for(const site of planned){
    const {stop,center,tangent,halfLengthM,halfWidthM}=site;
    const detail=paths.find(a=>a.stopId===stop.id);
    check(detail&&detail!.waypoints.length>=2,'missing local access '+stop.id);
    const {nose,waypoints,anchorId}=detail!, sign=nose==='west'?-1:1;
    const deck:Row[]=[], n=Math.ceil(2*halfLengthM/stats.gridStepM);
    for(let i=0;i<=n;i++){
      const u=halfLengthM*(2*i/n-1);
      deck.push(row(offset(center,tangent,u,-halfWidthM),offset(center,tangent,u,halfWidthM),stationStrip+' '+stop.id));
    }
    strips.push({id:stop.id+'.deck',stopId:stop.id,kind:'platform',rows:deck});
    const join=offset(center,tangent,sign*halfLengthM,0);
    const direction:WorldPoint=[tangent[0]*sign,0,tangent[2]*sign];
    const knots=[join, offset(join,direction,.45,0),...waypoints.map(([x,z])=>[x,0,z] as WorldPoint)];
    const radius:number[]=[0];
    for(let i=1;i<knots.length;i++)radius.push(radius[i-1]+Math.hypot(knots[i][0]-knots[i-1][0],knots[i][2]-knots[i-1][2]));
    const last=knots.length-1, endY=base(knots[last][0],knots[last][2])+.03;
    const grade=(endY-join[1])/radius[last];stats.slopeCheckCount++;
    check(Math.abs(grade)<=policy.maxWalkGrade,'approach grade to real dry ground '+stop.id);
    stats.maxApproachGrade=Math.max(stats.maxApproachGrade,Math.abs(grade));
    const stripsAccess:Row[]=[];
    let maxLocalWalkGrade=0, maxLocalCrossSlope=0;
    for(let i=1;i<=last;i++){
      const a=knots[i-1],b=knots[i],len=radius[i]-radius[i-1], n=Math.ceil(len/stats.gridStepM);
      for(let j=+(i!==1);j<=n;j++){
        const f=j/n,s=radius[i-1]+f*len,p:WorldPoint=[a[0]+f*(b[0]-a[0]),join[1]+s*grade,a[2]+f*(b[2]-a[2])];
        // Match the platform face exactly. At the last row a 3-cm raised cap
        // bridges the tessellation tolerance; the original terrain continues.
        const section=i===1?direction:[b[0]-a[0],0,b[2]-a[2]] as WorldPoint;
        const width=halfWidthM*(1-.24*smooth((s-radius[last]+1.1)/1.1));
        const seatFoot=(v:number):WorldPoint=>{
          const q=offset(p,section,0,v),h=ground(q[0],q[2]);
          const weathered=q[1]+Math.max(0,h+.009-q[1])*smooth(s/.52);
          const feather=smooth((s-radius[last]+.60)/.60);
          return [q[0],weathered*(1-feather)+(h+.024)*feather,q[2]];
        };
        const L=seatFoot(-width),R=seatFoot(width),before=stripsAccess.at(-1);
        maxLocalCrossSlope=Math.max(maxLocalCrossSlope,Math.abs(R[1]-L[1])/(2*width));
        if(before)for(const [a,b] of [[before.left,L],[before.right,R]] as const){
          const len=Math.hypot(b[0]-a[0],b[2]-a[2]);
          if(len>1e-6)maxLocalWalkGrade=Math.max(maxLocalWalkGrade,Math.abs(b[1]-a[1])/len);
        }
        stripsAccess.push(row(L,R,'approach '+stop.id));
      }
    }
    check(Math.max(maxLocalWalkGrade,maxLocalCrossSlope)<=policy.maxWalkGrade,
      'actual approach grade or crossfall exceeds budget '+stop.id+' ('+maxLocalWalkGrade.toFixed(3)+', '+maxLocalCrossSlope.toFixed(3)+')');
    stats.maxApproachGrade=Math.max(stats.maxApproachGrade,maxLocalWalkGrade);
    strips.push({id:stop.id+'.apron',stopId:stop.id,kind:'approach',rows:stripsAccess});
    approaches.push({stopId:stop.id,anchorId,laneDistanceM:float(stop.sM),lengthM:float(radius[last]),grade:float(grade),maxEdgeGrade:float(maxLocalWalkGrade),maxCrossSlope:float(maxLocalCrossSlope),
      platformNose:writePoint(join),landAt:writePoint([knots[last][0],endY,knots[last][2]])});
  }
  return {strips,benches,approaches,measurements:stats};
}
