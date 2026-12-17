// A single existing train, unchanged original station IDs and no grant to any
// other operating district. Disable WS_M02_RIDGE_WEST for exact donor topology.
import donor from "../../studio/examples/m02/silver-ridge.route.json";
import works from "../../studio/examples/m02/silver-ridge.earthwork.json";
import west from "../../studio/examples/m02/ridge-west.candidate.json";
import {openSurveyedBranch,type BranchHost} from "./m02-regional-branch";
import {compileM02ThroughService} from "./m02-through-service";
import {composeRailServiceAtlas,railServicePlan} from "./rail-service-atlas";
import {surveyM02TerrainWaterRoad,serializeProtectedFootprint as wire} from "./m02-template-protected";
import {mountMeasuredRunningHeads} from "./m02-measured-heads";
import {height,path} from "../land";
import {waters} from "./water/map";
import {hash} from "../core/protocol";
import type {RailRegionSpec} from "./rail-region";
import type {EarthStrip} from "./m02-earthwork-mount";
import type {WorldRailPlatform} from "./m02-world-ride";

export async function openM02WorldRail(host:BranchHost,bind=false){
 if(bind||!host.combined||import.meta.env.VITE_WS_M02_RIDGE_WEST!=="1"||
    import.meta.env.VITE_WS_M02_DUAL_END_POCKETS!=="1"||import.meta.env.VITE_WS_U01_G!=="1"||
    west.terrain!==works.terrain||west.oldRoute!==works.fixtureSha256||
    await hash(wire(west))!=="c37a5d8a552a4389e7986ac29990d388fbb280036b11d6b79397a1533cd049fb"||
    west.externalPort.authorized||west.strips.length!==3||west.benches.length||
    wire(west.strips[0].rows[0])!==wire(works.strips[0].rows.at(-1)))
   throw Error("Ridge extension requires its exact private donor and guarded seam");
 const check=surveyM02TerrainWaterRoad(west.guard.grid,west.guard.hour,height,path,(x,z,h)=>waters.surface(x,z,h));
 if(check.totalSamples!==west.guard.samples||await hash(check.canonical)!==west.guard.sha256)
   throw Error("M02 ridge world terrain, water or old road changed");
 const base=donor.map as unknown as RailRegionSpec,next=west.map as unknown as RailRegionSpec;
 const service=await compileM02ThroughService([base,next]);
 const seam=service.seams[0],stop=west.stop;
 if(next.id!=="m02.ridge-west"||service.berths.length!==3||service.berths[2].id!==stop.id||
   service.seams.length!==1||Math.abs(seam.railM-west.oldM)>1e-7||Math.abs(service.line.routes.main.lengthM-west.fullM)>1e-7||
   seam.link.id!=="m02.ridge-west.join"||seam.link.gapM>.001||seam.link.tangentDot<.99985)
   throw Error("M02 ridge donor port mismatch");
 const atlas=composeRailServiceAtlas(service.index,service.order);
 const platform={id:stop.id,title:stop.title,sM:stop.sM+seam.railM,side:stop.platform.side,center:stop.platform.center} as unknown as WorldRailPlatform;
 const result=await openSurveyedBranch({...host,measuredHeads:mountMeasuredRunningHeads},donor,works,base.id,west.oldRoute,false,{
   platform,strips:west.strips as unknown as EarthStrip[],
   through:{service,atlas:atlas.atlas,selected:(from,to,gate)=>railServicePlan(atlas,from,to,gate)}
 });
 host.canvas.dataset.m02RidgeWest=JSON.stringify({newM:west.additionM,seam:seam.railM,newStop:platform.id,
   terrainSeal:west.guard.sha256,externalClosed:west.externalPort.id});
 return result;
}

