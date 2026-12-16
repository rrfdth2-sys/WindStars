/** Read-only release gate for one lap. Not an itinerary solver, integrator or
 * mechanical driver. In normal G no caller instantiates this trial gate. */
export type LapDir=1|-1;
type Point=readonly [number,number,number];
type Pin=Readonly<{id:string;xyz:Point}>;
export type LapEdge=Readonly<{
 id:string;physicalId:string;geometry:string;kind:"rail"|"lift";returns:boolean;
 start:Pin;end:Pin;distanceM:number;direction:LapDir;mechanism:string|null;
}>;
export type LapProof=Readonly<{
 assignment:string;vehicle:string;edge:string;geometry:string;direction:LapDir;
 stage:"PIECE_ONLY"|"HOLD"|"REAL_HOST_APPROACH"|"REAL_HOST_CONTINUOUS";
 inPort:string;outPort:string;locks:boolean;sameVehicle:boolean;automatic:boolean;
}>;
type Boundary=Readonly<{from:string;to:string;assignment:string;before:string;after:string;fromMemento:string;toMemento:string;geometry:string;stage:"HOLD"|"REAL_HOST_CONTINUOUS";lockVerified:boolean}>;
type LapManifest=Readonly<{scope:"M02_ISOLATED";revision:string;vehicle:string;start:Pin;
 edges:readonly LapEdge[];proofs:readonly LapProof[];boundaries:readonly Boundary[]}>;
const id=(x:string)=>typeof x==="string"&&/^[a-z0-9][a-z0-9_.-]{2,95}$/.test(x);
const hash=(x:string)=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const xyz=(p:Point)=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const near=(p:Point,q:Point,eps=.001)=>xyz(p)&&xyz(q)&&Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])<=eps;
const token=(a:LapEdge)=>a.id+"@"+a.direction;
const start=(a:LapEdge)=>a.direction===1?a.start:a.end,end=(a:LapEdge)=>a.direction===1?a.end:a.start;
type Shape=Readonly<{status:"HOLD"|"READY_FOR_NATIVE_OBSERVATION";reasons:readonly string[];edges:readonly string[];metres:number;installed:false}>;
type Observation=Readonly<{revision:string;vehicle:string;tick:number;edge:string;direction:LapDir;
 port:string;pose:Point;odometerM:number;mechanism:string|null;portReady:boolean;locked:boolean;clear:boolean;
 occupant:string|null;custody:"rail"|"lift";speed:number}>;
export function auditM02ReturnLap(m:LapManifest):Shape{
 const reasons:string[]=[],edges:string[]=[];
 const stop=(s:string)=>{if(!reasons.includes(s))reasons.push(s);};
 let metres=0;
 if(m.scope!=="M02_ISOLATED"||!hash(m.revision)||!id(m.vehicle)||!id(m.start.id)||!xyz(m.start.xyz))stop("BAD_ISOLATED_REVISION_OR_SITE");
 if(m.edges.length<3||m.edges.length>2048)stop("NOT_A_NONZERO_LAP");
 if(!m.edges.some(x=>x.returns&&x.kind==="rail"))stop("NO_RETURN_LINE");
 if(!m.edges.some(x=>x.kind==="lift"))stop("NO_ACTUAL_CROSS_LAYER_DEVICE");
 const physical=new Set<string>(),legIds=new Set<string>(),joins=new Map<string,Boundary>();
 for(const link of m.boundaries){
   const key=link.from+">"+link.to;
   if(joins.has(key)||!id(link.from)||!id(link.to)||!hash(link.geometry))stop("BAD_NATIVE_LINK:"+key);
   joins.set(key,link);
 }
 const byProof=new Map<string,LapProof>();
 for(const p of m.proofs){
   const key=p.edge+"@"+p.direction;if(byProof.has(key))stop("DUPLICATED_PROOF:"+key);
   byProof.set(key,p);
 }
 for(let i=0;i<m.edges.length;i++){
   const e=m.edges[i],name=token(e),from=start(e),to=end(e);
   edges.push(name);
   if(legIds.has(e.id)||physical.has(e.physicalId))stop("REPEATED_PHYSICAL_TRACK:"+name);
   legIds.add(e.id);physical.add(e.physicalId);
   if(!id(e.id)||!id(e.physicalId)||!hash(e.geometry)||(e.direction!==1&&e.direction!==-1)||
      !id(from.id)||!id(to.id)||from.id===to.id||!xyz(from.xyz)||!xyz(to.xyz)||near(from.xyz,to.xyz)||
      !Number.isFinite(e.distanceM)||e.distanceM<=.01||
      (e.kind!=="rail"&&e.kind!=="lift")||e.mechanism!==null&&!id(e.mechanism)||
      e.kind==="lift"&&(e.mechanism===null||Math.abs(from.xyz[1]-to.xyz[1])<1))
     stop("BAD_PHYSICAL_EDGE:"+name);
   else metres+=e.distanceM;
   if(i===0&&(from.id!==m.start.id||!near(from.xyz,m.start.xyz)))stop("WRONG_DEPARTURE");
   const n=m.edges[(i+1)%m.edges.length],next=start(n),key=to.id+">"+next.id,link=joins.get(key);
   if(!near(to.xyz,next.xyz)||!link||link.assignment!==m.revision||link.before!==name||link.after!==token(n)||
      link.fromMemento!==e.geometry||link.toMemento!==n.geometry||link.stage!=="REAL_HOST_CONTINUOUS"||link.lockVerified!==true)
      stop("NATIVE_BOUNDARY_UNVERIFIED:"+key);
   const p=byProof.get(name);
   if(!p||p.assignment!==m.revision||p.edge!==e.id||p.geometry!==e.geometry||p.vehicle!==m.vehicle||
      p.direction!==e.direction||p.stage!=="REAL_HOST_CONTINUOUS"||p.inPort!==from.id||p.outPort!==to.id||
      p.sameVehicle!==true||p.locks!==true||p.automatic!==true)stop("TRAVERSE_UNVERIFIED:"+name);
 }
 if(m.edges.length&& !near(end(m.edges.at(-1)!).xyz,m.start.xyz))stop("DID_NOT_RETURN_TO_SAME_PHYSICAL_POINT");
 return {status:reasons.length?"HOLD":"READY_FOR_NATIVE_OBSERVATION",reasons,edges,metres,installed:false};
}
/** A reconciler may copy facts from authoritative scene readbacks. Tick must
 * come from that host each call. No inherited route ownership or force write. */
export function createM02LapObservationGuard(input:LapManifest){
 const m=structuredClone(input),a=auditM02ReturnLap(m);
 let sequence=0,lastTick=-1,entered:Observation|null=null,finished=false,revoked=false;
 const hold=()=>{revoked=true;entered=null;return false;};
 function check(q:Observation,tick:number,e:LapEdge,pin:Pin,wantsIn:boolean){
   return !revoked&&!finished&&a.status==="READY_FOR_NATIVE_OBSERVATION"&&Number.isSafeInteger(tick)&&tick>lastTick&&
    q.tick===tick&&q.revision===m.revision&&q.vehicle===m.vehicle&&q.edge===e.id&&q.direction===e.direction&&
    q.port===pin.id&&near(q.pose,pin.xyz)&&q.mechanism===e.mechanism&&q.portReady===true&&q.locked===true&&q.clear===true&&
    (q.occupant===null||q.occupant===m.vehicle)&&Number.isFinite(q.odometerM)&&q.odometerM>=0&&Number.isFinite(q.speed)&&
    (e.kind==="lift"?q.custody==="lift"&&q.occupant===m.vehicle&&q.speed===0:q.custody==="rail")&&
    (!wantsIn||sequence!==0||q.speed===0);
 }
 return {
  audit:a,
  observeIn(q:Observation,tick:number){
    const e=m.edges[sequence];if(!e||entered||!check(q,tick,e,start(e),true))return hold();
    entered=structuredClone(q);lastTick=tick;return true;
  },
  observeOut(q:Observation,tick:number){
    const e=m.edges[sequence];
    if(!e||!entered||!check(q,tick,e,end(e),false)||q.odometerM-entered.odometerM<e.distanceM-Math.min(.05,e.distanceM*.01)||
       sequence===m.edges.length-1&&q.speed!==0)return hold();
    lastTick=tick;entered=null;sequence++;if(sequence===m.edges.length)finished=true;return true;
  },
  revoke:hold,
  read:()=>({checked:sequence,finished,revoked,tractionAllowed:false as const})
 };
}
