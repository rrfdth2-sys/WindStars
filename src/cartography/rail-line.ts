// Data contract shared by the existing Forge CLI and the fixed-step game host.
// Positions and arc length are metres; grade is rise / horizontal run.
export type RailVec = readonly [number, number, number];
export type RailBranch = "main" | "siding";
export type RailEdge = { id: string; bankDeg?: number; undulationM?:number; bankWindow?:readonly [number,number]; undulationWindow?:readonly [number,number]; points: readonly [RailVec, RailVec, RailVec, RailVec] };
export type RailSpec = {
  schema: "windstars.rail.gameplay.v1";
  id: string; gaugeM: number;
  maxGrade: number; minRadiusM: number;
  common: readonly RailEdge[];
  branches: Record<RailBranch, readonly RailEdge[]>;
  homeM: number; berthInsetM: number;
};
const minus = (a: RailVec, b: RailVec): RailVec => [a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const norm = (v: RailVec) => Math.hypot(...v);
const unit = (a: RailVec): RailVec => {
  const n=norm(a);
  if(n<1e-8) throw Error("rail: stationary tangent");
  return [a[0]/n,a[1]/n,a[2]/n];
};
const dot = (a: RailVec,b: RailVec) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sum = (a: RailVec,b: RailVec,f:number): RailVec => [
  a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f
];
function wave(t:number,w:readonly [number,number]){
  if(t<=w[0]||t>=w[1])return [0,0];
  const u=(t-w[0])/(w[1]-w[0]);
  return [Math.sin(Math.PI*u)**2,Math.PI*Math.sin(2*Math.PI*u)/(w[1]-w[0])];
}
const mix=(a:RailVec,b:RailVec,c:RailVec,d:RailVec,t:number,hump:number,window:readonly [number,number]) => {
  const p=sum(a,b,t),q=sum(b,c,t),r=sum(c,d,t);
  const u=sum(p,q,t),v=sum(q,r,t);
  const position=sum(u,v,t),tan=minus(v,u);
  const [h,slope]=wave(t,window);
  return {position:[position[0],position[1]+hump*h,position[2]] as RailVec,
    tangent:unit([tan[0],tan[1]+hump*slope/3,tan[2]])};
};
const N=192;
const radians=Math.PI/180;
function check(condition:unknown,msg:string): asserts condition {
  if(!condition) throw Error("rail: "+msg);
}
function validScalar(x:number,min:number,max:number) {return Number.isFinite(x)&&x>=min&&x<=max;}
const idPattern=/^[a-z][a-z0-9.-]{0,63}$/;
function compileEdge(raw: RailEdge, maxGrade:number,minRadiusM:number,maxBankDeg=9.8) {
  check(typeof raw?.id==="string"&&idPattern.test(raw.id),"edge ID");
  check(Array.isArray(raw.points)&&raw.points.length===4&&raw.points.every(p=>
    Array.isArray(p)&&p.length===3&&p.every(n=>typeof n==="number"&&validScalar(n,-10000,10000))),
  "non-finite or incomplete edge geometry: "+raw.id);
  check(raw.bankDeg===undefined||(typeof raw.bankDeg==="number"&&validScalar(raw.bankDeg,-maxBankDeg,maxBankDeg)), "bank angle out of preview bounds: "+raw.id);
  const bankDeg=raw.bankDeg??0,undulation=raw.undulationM??0;
  check(validScalar(undulation,0,maxBankDeg>9.8?.48:0),"rail vertical profile out of bounds: "+raw.id);
  const edge=raw.points.map(p=>[...p] as RailVec) as [RailVec,RailVec,RailVec,RailVec];
  const bankWindow=raw.bankWindow??[0,1],undulationWindow=raw.undulationWindow??[0,1];
  for(const w of [bankWindow,undulationWindow])check(w.length===2&&w.every(x=>validScalar(x,0,1))&&w[1]-w[0]>=.46,
    "invalid smooth bank/lift window: "+raw.id);
  const sample=(x:number)=>mix(...edge,x,undulation,undulationWindow);
  const lengths=new Float64Array(N+1);
  let last=sample(0), grade=0, radius=Infinity;
  for(let i=0;i<=N;i++){
    const p=sample(i/N);
    const g=Math.abs(p.tangent[1])/Math.hypot(p.tangent[0],p.tangent[2]);
    grade=Math.max(g,grade);
    if(i){
      const length=norm(minus(p.position,last.position));
      check(length>0.00001,"folded or degenerate edge: "+raw.id);
      lengths[i]=lengths[i-1]+length;
      const angle=Math.acos(Math.max(-1,Math.min(1,dot(last.tangent,p.tangent))));
      if(angle>1e-6)radius=Math.min(radius,length/angle);
    }
    last=p;
  }
  check(lengths[N]>=1&&grade<=maxGrade&&radius>=minRadiusM,"grade or curvature out of bounds: "+raw.id);
  return {
    id:raw.id,lengthM:lengths[N],grade,bankDeg,radius:Number.isFinite(radius)?radius:null,
    at(s:number){
      const pos=Math.min(lengths[N],Math.max(0,s));
      let lo=0,hi=N;
      while(hi-lo>1){const m=(lo+hi)>>1;if(pos<=lengths[m])hi=m;else lo=m;}
      const u=(lo+(pos-lengths[lo])/(lengths[hi]-lengths[lo]))/N;
      // Zero roll/roll-slope at ports makes opposite banks join without a jerk.
      const bankRad=bankDeg*radians*wave(pos/lengths[N],bankWindow)[0];
      return {...sample(u),bankRad};
    },
  };
}
export function compileRailLine(spec: RailSpec) {
  check(spec?.schema==="windstars.rail.gameplay.v1","unsupported line schema");
  check(typeof spec.id==="string"&&idPattern.test(spec.id),"line ID");
  check(validScalar(spec.gaugeM,.5,1.6)&&validScalar(spec.maxGrade,.02,.18)&&validScalar(spec.minRadiusM,2.5,60),"line geometry bounds");
  check(Array.isArray(spec.common)&&spec.common.length>0&&Array.isArray(spec.branches?.main)&&spec.branches.main.length>0&&Array.isArray(spec.branches?.siding)&&spec.branches.siding.length>0,"line branches");
  const ids=new Set<string>();
  const group=(r:readonly RailEdge[])=>r.map(c=>{
    check(!ids.has(c?.id),"duplicate edge ID"); ids.add(c?.id);
    return compileEdge(c,spec.maxGrade,spec.minRadiusM);
  });
  const trunk=group(spec.common);
  const switchM=trunk.reduce((s,e)=>s+e.lengthM,0);
  check(validScalar(spec.homeM,1.8,trunk[0].lengthM-1.8)&&validScalar(spec.berthInsetM,1.8,4),"invalid stopping berth");
  function itinerary(branch:RailBranch) {
    let len=0;
    const edges=[...trunk,...group(spec.branches[branch])].map((e,i,list)=>{
      if(i){
        const previous=list[i-1], a=previous.at(previous.lengthM), b=e.at(0);
        check(norm(minus(a.position,b.position))<0.001&&dot(a.tangent,b.tangent)>0.99985,
          "discontinuous port: "+previous.id+" -> "+e.id);
      }
      const s0=len;len+=e.lengthM;return {...e,s0,s1:len};
    });
    check(edges.at(-1)!.lengthM>=spec.berthInsetM+2.5,"short berth");
    return { branch, edges, lengthM:len, berthM:len-spec.berthInsetM,
      at(s:number){
        if(!Number.isFinite(s))throw Error("rail: non-finite route position");
        const e=edges.find(e=>e.s1>=s)??edges[edges.length-1];
        return {...e.at(s-e.s0),edgeId:e.id};
      }
    };
  }
  const routes={main:itinerary("main"),siding:itinerary("siding")};
  return {schema:spec.schema,id:spec.id,gaugeM:spec.gaugeM,maxGrade:spec.maxGrade,
    routes,switchM,homeM:spec.homeM};
}
export type RailLine=ReturnType<typeof compileRailLine>;
export function railLineReceipt(line:RailLine) {
  return {schema:line.schema,id:line.id,gaugeM:line.gaugeM,switchM:line.switchM,homeM:line.homeM,
    routes:Object.fromEntries(Object.entries(line.routes).map(([id,r])=>[id,{lengthM:r.lengthM,berthM:r.berthM,
      edges:r.edges.map(({id,lengthM,grade,radius,bankDeg})=>({id,lengthM,grade,radiusM:radius,bankDeg}))}]))};
}

/** Shared independent itinerary for a declared fixed lane. Uses exactly the
 * same edge validation, arc length sampling and stable port conditions. */
export function compileFixedRailLane(branch:RailBranch,raw:readonly RailEdge[],maxGrade:number,minRadiusM:number,berthInsetM:number,maxBankDeg=9.8){
  check(raw.length>0,"fixed lane has no edges");
  const seen=new Set<string>();
  let lengthM=0;
  const compiled=raw.map(c=>{
    check(!seen.has(c.id),"duplicate edge ID");seen.add(c.id);
    return compileEdge(c,maxGrade,minRadiusM,maxBankDeg);
  });
  const edges=compiled.map((e,i)=>{
    if(i){
      const last=compiled[i-1],a=last.at(last.lengthM),b=e.at(0);
      check(norm(minus(a.position,b.position))<.001&&dot(a.tangent,b.tangent)>.99985,"discontinuous fixed lane: "+e.id);
    }
    const s0=lengthM;lengthM+=e.lengthM;
    return {...e,s0,s1:lengthM};
  });
  check(berthInsetM>=0&&berthInsetM<lengthM-2,"invalid fixed lane berth");
  return {branch,edges,lengthM,berthM:lengthM-berthInsetM,
    at(s:number){
      if(!Number.isFinite(s))throw Error("rail: non-finite fixed lane position");
      const e=edges.find(e=>e.s1>=s)??edges[edges.length-1];
      return {...e.at(s-e.s0),edgeId:e.id};
    }};
}
