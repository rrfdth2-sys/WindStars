// One opt-in engineering line at a time. The active layout uses the same
// normal world/cart/Map/SaveBook entry; this is not a network extension.
import * as T from "three";
import hillside from "../../studio/examples/m02/hillside.ride.json";
import shore from "../../studio/examples/m02/shore-span.ride.json";
import checked from "../../studio/examples/m02/terrain-reuse-results.json";
import type {CandidateDocks} from "../../studio/forge/m02-terrain-docks";
import {applyBenchHeight} from "../../studio/forge/m02-earthwork";
import {applySlopeCut,type SlopeCut} from "../../studio/forge/m02-terrain-reuse";
import {mountLocalGroundCandidate,height,riverPass} from "../land";
import {waters} from "./water/map";
import {districts} from "./active";
import {hash} from "../core/protocol";
import {compileFixedRailLane} from "./rail-line";
import {railFrame} from "./rail-volume";
import {mountWorldRail} from "./m02-world-ride";
import type {RailRegionSpec} from "./rail-region";
import type {EarthRow,EarthStrip} from "./m02-earthwork-mount";
import {mountEngineeringStructures,mountedTemplateBridges} from "./m02-template-structures";
import {bindM02Map} from "./m02-atlas-mount";
import {serializeProtectedFootprint as wire} from "./m02-template-protected";

type Host=Omit<Parameters<typeof mountWorldRail>[0],"spec"|"infrastructure">;
type Selected=CandidateDocks&{
 schema:"windstars.m02.template.ride.v1";case:"hillside"|"shore-span";map:RailRegionSpec;measuredLengthM:number;seamsM:number[];
 protectedOld:{bridge:string;stableTimberPolyline:string;hours:number;grid:readonly[number,number,number,number,number];wetSamples:number;totalSamples:number;waterAndBedSha256:string}
};
const mode=import.meta.env.VITE_WS_M02_TEMPLATE;
if(mode!=="hillside"&&mode!=="shore-span")throw Error("M02 templates require the explicit private preview build");
const fixture=(mode==="hillside"?hillside:shore) as unknown as Selected;
if(fixture.schema!=="windstars.m02.template.ride.v1"||fixture.case!==mode||fixture.map.links.length!==0)
  throw Error("M02 isolated template contract mismatch");

export function mountM02Landscape(){
  mountLocalGroundCandidate(base=>{
    if(mode==="shore-span"){return applyBenchHeight(base,fixture.benches);}
    const cut=checked.side.cut as unknown as SlopeCut, apply=applySlopeCut(cut,base), m=cut.halfWidthM+cut.featherM;
    const xs=cut.path.map(a=>a.p[0]),zs=cut.path.map(a=>a.p[2]),[x0,x1,z0,z1]=[Math.min(...xs)-m,Math.max(...xs)+m,Math.min(...zs)-m,Math.max(...zs)+m];
    const scoped:typeof base=(x,z)=>x<x0||x>x1||z<z0||z>z1?base(x,z):apply(x,z);
    return applyBenchHeight(scoped,fixture.benches);
  });
}
async function proveProtected(){
  const t=fixture.protectedOld, old=districts.find(x=>x.id==="creekwind")?.ways.find(x=>x.id==="cw-brook-span");
  if(!old||!riverPass)throw Error("M02 template has no old bridge reference");
  const actualBridge=await hash(wire(old)),actualDeck=await hash(wire(riverPass.deck.points));
  if(actualBridge!==t.bridge)throw Error("M02 old crossing source changed: "+actualBridge);
  if(actualDeck!==t.stableTimberPolyline)throw Error("M02 old timber approach profile changed: "+actualDeck);
  const [l,r,lo,hi,step]=t.grid,q=[],h=t.hours;
  let wet=0;
  for(let x=l;x<=r;x+=step)for(let z=lo;z<=hi;z+=step){
    const w=waters.surface(x,z,h);wet+=+!!w;
    q.push([height(x,z),w?[w.body?.id,w.surfaceY,w.bedY,w.depth]:null]);
  }
  if(wet!==t.wetSamples||q.length!==t.totalSamples||await hash(wire(q))!==t.waterAndBedSha256)
    throw Error("M02 template changed the old brook or protected ground");
  return q.length+"/"+wet;
}

export async function openM02WorldRail(host:Host){
  const protectedWater=await proveProtected();
  const input=fixture.map.runs[0];
  const spec={...fixture.map,runs:[{...input,direction:"both" as const}]};
  const lane=compileFixedRailLane("main",input.edges,input.maxGrade,input.minRadiusM,0);
  if(Math.abs(lane.lengthM-fixture.measuredLengthM)>1e-7||
    fixture.seamsM.some(s=>!(s>0&&s<lane.lengthM))||
    fixture.seamsM.length!==(mode==="hillside"?1:2))throw Error("M02 actual connector arc length does not match its survey");
  const r=mountEngineeringStructures(host.scene,host.phys,{
   strips:fixture.strips as unknown as readonly EarthStrip[],
   docks:fixture.construction.stops.map(p=>({id:p.id,title:p.title,sM:p.sM,side:p.platform.side,center:p.platform.center})),
   stairs:fixture.stairways,
   lengthM:lane.lengthM,seamsM:fixture.seamsM,
   hillsideRows:mode==="hillside"?checked.side.rows as unknown as readonly EarthRow[]:undefined,
   shore:mode==="shore-span"?checked.span as unknown as Parameters<typeof mountEngineeringStructures>[2]["shore"]:undefined,
  });
  if(import.meta.env.VITE_WS_M02_TEMPLATE_OBSTRUCTION==="1"){
    // Deliberate negative candidate: actual visible locked construction bar
    // at a surveyed seam, not a hidden force, overlay or movement command.
    const frame=railFrame(lane.at(fixture.seamsM[0]));
    const a=new T.Mesh(new T.BoxGeometry(.33,1.25,1.8),new T.MeshLambertMaterial({color:0xa44d37}));
    a.name="m02.real-locked-obstruction";
    a.position.copy(frame.p).add(new T.Vector3(0,.70,0));
    const angle=Math.atan2(-frame.f.z,frame.f.x);a.rotation.y=angle;host.scene.add(a);
    host.phys.box(a.position.x,a.position.y,a.position.z,.33,1.25,1.8,angle);
  }
  host.canvas.dataset.m02ProtectedWater=protectedWater;
  host.canvas.dataset.m02WaterBridge=String(mountedTemplateBridges());
  const service=await mountWorldRail({...host,spec,infrastructure:r});
  bindM02Map(service);return service;
}
