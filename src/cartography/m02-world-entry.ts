import raw from "../../studio/examples/m02/creekwind-south.route.json";
import construction from "../../studio/examples/m02/creekwind-south.earthwork.json";
import {mountWorldRail} from "./m02-world-ride";
import {mountM02Earthwork,type EarthStrip} from "./m02-earthwork-mount";
import {bindM02Map} from "./m02-atlas-mount";
import type {RailRegionSpec} from "./rail-region";
import type {RailVec} from "./rail-line";

import {mountLocalGroundCandidate} from "../land";
import {applyBenchHeight,type Bench,type GroundProbe} from "../../studio/forge/m02-earthwork";

export type CandidateGroundBake=(base:GroundProbe)=>GroundProbe;
export function mountM02Landscape(extra:readonly Bench[]=[],isolatedBake?:CandidateGroundBake){
  const benches=construction.benches as unknown as readonly Bench[];
  if(benches.length!==1||benches.some(b=>!b.center.every(Number.isFinite)||
    !(b.maxCutM>0&&b.maxCutM<=.16)||b.stopId!=="m02.east-meadow"||b.center[0]+b.halfLengthM+b.bevelM>=248))
    throw Error("M02 has no authorized local platform footprint");
  if(isolatedBake&&import.meta.env.VITE_WS_M02_UNIFIED!=="1")throw Error("Additional candidate ground requires the unified host");
  mountLocalGroundCandidate(base=>{const retained=applyBenchHeight(base,[...benches,...extra]);return isolatedBake?isolatedBake(retained):retained;});
}

type Host=Omit<Parameters<typeof mountWorldRail>[0],"spec"|"infrastructure">;
export function firstWorldRailInput(){
  const m=raw.map;
  const spec={...m,runs:m.runs.map(r=>({...r,direction:"both" as const})),lines:[{id:m.runs[0].id,title:"东草甸—溪风村",runs:[m.runs[0].id]}],devices:[],resources:[]} as unknown as RailRegionSpec;
  const floors=raw.construction.stops.map(s=>({id:s.id,title:s.title,sM:s.sM,side:s.platform.side as 1|-1,
    center:s.platform.center as unknown as RailVec}));
  if(!Array.isArray(construction.strips)||construction.strips.length<3)throw Error("M02 verified earthwork missing");
  return {spec,floors,strips:construction.strips as unknown as readonly EarthStrip[]};
}

export async function openM02WorldRail(host:Host){
  const {spec,strips,floors}=firstWorldRailInput();
  const infrastructure=mountM02Earthwork(host.scene,host.phys,strips,floors);
  const service=await mountWorldRail({...host,spec,infrastructure});
  bindM02Map(service);
  return service;
}
