import {compileFixedRailLane,type RailLine} from "./rail-line";
import {emptyRailRegions,railRegistry,type RailRegionSpec,type RegionalRailIndex} from "./rail-region";

export type M02ServiceLeg=Readonly<{regionId:string;runId:string;s0:number;s1:number}>;
export type M02NamedBerth=Readonly<{id:string;title:string;sM:number;runId:string;localM:number}>;
type RegisteredBoundary=RegionalRailIndex["links"][number];
export type M02ServiceSeam=Readonly<{railM:number;link:RegisteredBoundary}>;
export type M02ThroughService=Readonly<{index:RegionalRailIndex;line:RailLine;order:readonly M02ServiceLeg[];
  berths:readonly M02NamedBerth[];seams:readonly M02ServiceSeam[]}>;

/**
 * Compile only the declared through alignment. Each immutable segment is
 * independently registered: no copying a changed graph into the original
 * revision, automatic splicing, zero-geometry links or third turnout.
 * Geometry admission is not runtime movement authority.
 */
export async function compileM02ThroughService(input:readonly RailRegionSpec[],travelOrder?:readonly string[]):Promise<M02ThroughService>{
 const check=(v:unknown,note:string)=>{if(!v)throw Error("M02 through service: "+note);};
 check(input.length>=2&&input.length<=8,"bounded chronological regions required");
 const registry=railRegistry(await emptyRailRegions("world")),seenEdges=new Set<string>(),
   seenStops=new Set<string>(),seenRuns=new Set<string>();
 let specs=structuredClone(input);
 for(const spec of specs){
  check(spec.runs.length===1&&spec.devices.length===0,"one fixed measured run per stage");
  check(spec.lines.length===1&&spec.lines[0].runs.length===1&&spec.lines[0].runs[0]===spec.runs[0].id,"no alternate route accepted by this fixed service");
  check(spec.runs[0].direction==="both","actual local reverse must be explicitly authored");
  check(!seenRuns.has(spec.runs[0].id),"duplicate run identity");seenRuns.add(spec.runs[0].id);
  for(const e of spec.runs[0].edges){check(!seenEdges.has(e.id),"duplicate surveyed steel identity");seenEdges.add(e.id);}
  for(const s of spec.stops){check(!seenStops.has(s.id),"duplicate station identity");seenStops.add(s.id);}
  await registry.register(spec,registry.read().fingerprint);
 }
 // Keep registration chronological. A new extension may terminate at an
 // existing *start* port. Only the physical traversal may be ordered
 // differently; the exact admitted boundaries are still required below.
 if(travelOrder!==undefined){
   const physical=new Map(specs.map(s=>[s.id,s]));
   check(travelOrder.length===specs.length&&new Set(travelOrder).size===specs.length&&
     travelOrder.every(id=>physical.has(id)),"travel order must be a permutation of registered regions");
   specs=travelOrder.map(id=>physical.get(id)!);
 }
 const index=registry.read(), legs:M02ServiceLeg[]=[], berths:M02NamedBerth[]=[], seams:M02ServiceSeam[]=[];
 let s0=0;
 check(index.links.length===specs.length-1,"missing or nonservice cross-region link");
 for(const [k,spec] of specs.entries()){
  const run=index.regions.find(r=>r.id===spec.id)?.runs.find(r=>r.id===spec.runs[0].id);
  if(!run)throw Error("M02 missing canonical compiled run");
  const s1=s0+run.lengthM;
  if(k){
    const previous=legs[k-1], l=index.links.filter(x=>x.from.regionId===previous.regionId&&x.from.runId===previous.runId&&
      x.to.regionId===spec.id&&x.to.runId===run.id);
    if(l.length!==1)throw Error("M02 through service has no unique admitted adjacent region port");
    seams.push(Object.freeze({railM:s0,link:l[0]}));
  }
  for(const s of spec.stops)berths.push(Object.freeze({id:s.id,title:s.title,runId:run.id,sM:s0+s.sM,localM:s.sM}));
  legs.push(Object.freeze({regionId:spec.id,runId:run.id,s0,s1}));s0=s1;
 }
 berths.sort((a,b)=>a.sM-b.sM);
 check(berths.length>=3&&berths.length<=12&&berths.every((x,i)=>!i||x.sM-berths[i-1].sM>=4),
  "at least three independently identified, adequately spaced berths required");
 const home=berths[0].sM,end=berths[berths.length-1].sM;
 check(home>=1.7&&s0-end>=1.7,"terminal stock must be contained on actual steel");
 const runs=specs.map(r=>r.runs[0]),edges=runs.flatMap(r=>r.edges);
 const slopeLimit=Math.max(...runs.map(r=>r.maxGrade)),bankLimit=Math.max(...runs.map(r=>r.maxBankDeg??9.8));
 // Individual stage grade/radius/bank budgets were enforced above; the
 // unified sampler is not allowed to manufacture a different centreline.
 const lane=compileFixedRailLane("main",edges,slopeLimit,Math.min(...runs.map(r=>r.minRadiusM)),s0-end,bankLimit);
 check(Math.abs(lane.lengthM-s0)<=1e-7&&Math.abs(lane.berthM-end)<=1e-7,"the branchless sampler changed measured arc length");
 const line:RailLine={schema:"windstars.rail.gameplay.v1",id:runs[0].id,gaugeM:runs[0].gaugeM,maxGrade:slopeLimit,
  routes:{main:lane,siding:lane},switchM:lane.lengthM,homeM:home};
 return Object.freeze({index,line,order:Object.freeze(legs),berths:Object.freeze(berths),seams:Object.freeze(seams)});
}

export type NamedStop=Readonly<{id:string;title:string;sM:number}>;
export type StopMode="AUTO"|"MANUAL";
type SignedDirection=1|-1;
type StopRequest<T extends NamedStop>=Readonly<{station:T;mode:StopMode;phase:"settle"|"armed";direction:SignedDirection}>;
type CartState=Readonly<{s:number;v:number}>;

/** Commands one established integrator, never edits arc length, gear, pose,
 * or a save. Requested changes while moving firm-brake under the previous
 * physical authority, then recompute direction from the actual rest state. */
export function createM02NamedStopControl<T extends NamedStop>(source:readonly T[],tolerance=.04,closedManualSample=false,sampleBounds?:readonly [number,number]){
 const stops=[...source].sort((a,b)=>a.sM-b.sM);
 if(stops.length<(closedManualSample?1:2)||new Set(stops.map(x=>x.id)).size!==stops.length||
   stops.some((p,i)=>!Number.isFinite(p.sM)||i>0&&p.sM-stops[i-1].sM<=2*tolerance))
  throw Error("M02 station stop contract invalid");
 let request:StopRequest<T>|null=null, held:StopRequest<T>|null=null;
 const arrived=(a:CartState,b:T)=>a.v===0&&Math.abs(a.s-b.sM)<=tolerance;
 const direction=(a:CartState,b:T):SignedDirection=>b.sM>a.s?1:-1;
 const local=(a:CartState)=>Number.isFinite(a.s)&&Number.isFinite(a.v)&&
   a.s>=(sampleBounds?.[0]??stops[0].sM)-tolerance&&a.s<=(sampleBounds?.[1]??stops[stops.length-1].sM)+tolerance;
 const bounds=()=>{const q=request?.phase==="armed"?request:held;return q?{upper:q.direction===1?q.station.sM:null,lower:q.direction===-1?q.station.sM:null}:{upper:null,lower:null};};
 return {
  view:()=>request,
  bounds,
  choose(id:string,mode:StopMode,cart:CartState):"SELECTED"|"HERE"|"REJECTED"{
   const s=stops.find(p=>p.id===id);
   if(!s||!local(cart)||(mode!=="AUTO"&&mode!=="MANUAL"))return "REJECTED";
   if(arrived(cart,s)){request=held=null;return "HERE";}
   if(cart.v!==0&&request?.phase==="armed")held=request;
   if(cart.v===0)held=null;
   request={station:s,mode,phase:cart.v===0?"armed":"settle",direction:direction(cart,s)};
   return "SELECTED";
  },
  cancel(){request=held=null;},
  /** A deliberate incompatible direction is manual takeover. Compatible
   * traction keeps a MANUAL stop reservation in force; releasing coasts. */
  hand(sign:SignedDirection){
   if(request&&(request.mode==="AUTO"||request.direction!==sign))request=held=null;
  },
  desired(cart:CartState,contact:0|SignedDirection):0|SignedDirection{
   if(!request)return contact;
   if(!local(cart)){request=held=null;return 0;}
   if(request.phase==="settle"){
     if(cart.v!==0)return 0;
     held=null;request={...request,phase:"armed",direction:direction(cart,request.station)};
   }
   if(arrived(cart,request.station))return 0;
   return request.mode==="AUTO"?request.direction:contact===request.direction?contact:0;
  },
  atRest(cart:CartState):T|null{
   if(!request||!arrived(cart,request.station))return null;
   const stop=request.station;request=held=null;return stop;
  },
  /** Useful on the original two stops only: do not hard-code geography. */
  suggested(cart:CartState){
   const q=stops.filter(s=>!arrived(cart,s));return q.length===1?q[0]:q.find(s=>s.sM>cart.s)??q.at(-1)??null;
  },
 };
}
