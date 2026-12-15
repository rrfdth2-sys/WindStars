import raw from "../../studio/examples/m02/creekwind-south.route.json";
import construction from "../../studio/examples/m02/creekwind-south.earthwork.json";
import {mountWorldRail} from "./m02-world-ride";
import {mountM02Earthwork,type EarthStrip} from "./m02-earthwork-mount";
import {drawRailAtlas,projectRailAtlas,railAtlasStops,type RailAtlasView} from "./rail-atlas";
import type {RailRegionSpec} from "./rail-region";
import type {RailVec} from "./rail-line";
import {mountRailWorldPainter} from "../map";
import {mountLocalGroundCandidate} from "../land";
import {applyBenchHeight,type Bench} from "../../studio/forge/m02-earthwork";

export function mountM02Landscape(){
  const benches=construction.benches as unknown as readonly Bench[];
  if(benches.length!==1||benches.some(b=>!b.center.every(Number.isFinite)||
    !(b.maxCutM>0&&b.maxCutM<=.16)||b.stopId!=="m02.east-meadow"||b.center[0]+b.halfLengthM+b.bevelM>=248))
    throw Error("M02 has no authorized local platform footprint");
  mountLocalGroundCandidate(base=>applyBenchHeight(base,benches));
}

type Host=Omit<Parameters<typeof mountWorldRail>[0],"spec"|"infrastructure">;
export async function openM02WorldRail(host:Host){
  const m=raw.map;
  const spec={...m,runs:m.runs.map(r=>({...r,direction:"both" as const})),lines:[{id:m.runs[0].id,title:"东草甸—溪风村",runs:[m.runs[0].id]}],devices:[],resources:[]} as unknown as RailRegionSpec;
  const floors=raw.construction.stops.map(s=>({id:s.id,title:s.title,sM:s.sM,side:s.platform.side as 1|-1,
    center:s.platform.center as unknown as RailVec}));
  if(!Array.isArray(construction.strips)||construction.strips.length<3)throw Error("M02 verified earthwork missing");
  const infrastructure=mountM02Earthwork(host.scene,host.phys,construction.strips as unknown as readonly EarthStrip[],floors);
  const service=await mountWorldRail({...host,spec,infrastructure});
  mountRailWorldPainter((context,layer,w,h,project,full)=>{
    const q=service.map(),view:RailAtlasView={scope:"world",layer,w,h,project,circle:!full};
    const p=projectRailAtlas(q.atlas,view,q.dynamic);
    drawRailAtlas(context,p,view,false);
    if(full&&context.canvas instanceof HTMLCanvasElement)context.canvas.dataset.m02Rail=[p.stops.length,p.network.length,p.vehicles.length].join("/");
  },railAtlasStops(service.map().atlas,"world"));
  return service;
}
