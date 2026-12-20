// Optional upstream input. The original lake data is never reauthored;
// the through host registers the old shore first, and travels in reverse
// registration order through a separately pinned physical link.
import north from "../../studio/examples/m02/north-ring.route.json";
import works from "../../studio/examples/m02/north-ring.earthwork.json";
import shore from "../../studio/examples/m02/mirror-lake.route.json";
import {mountM02Landscape,openM02WorldRail as openShore} from "./m02-mirror-lake-entry";
import {compileM02ThroughService} from "./m02-through-service";
import {composeRailServiceAtlas,railServicePlan} from "./rail-service-atlas";
import {serializeProtectedFootprint as wire} from "./m02-template-protected";
import {hash} from "../core/protocol";
import type {RailRegionSpec} from "./rail-region";
import type {EarthStrip} from "./m02-earthwork-mount";
import type {RailVec} from "./rail-line";
export {mountM02Landscape};
export async function openM02WorldRail(host:Parameters<typeof openShore>[0],bind=true){
 const old=shore.map as unknown as RailRegionSpec,spec=north.map as unknown as RailRegionSpec;
 if(import.meta.env.VITE_WS_M02_WORLD!=="1"||spec.id!=="m02.north-ring"||
    works.fixtureSha256!==await hash(wire(north))||works.strips.length!==3||works.benches.length||
    spec.links.length!==1||spec.links[0].to.regionId!==old.id||spec.stops.length!==1)
   throw Error("Missing verified north-ring extension");
 const service=await compileM02ThroughService([old,spec],[spec.id,old.id]);
 const stop=north.construction.stop;
 if(service.berths[0].id!==stop.id||Math.abs(service.berths[0].sM-stop.sM)>1e-7||
    Math.abs(service.seams[0].railM-works.measuredLengthM)>1e-7||
    Math.abs(service.berths[2].sM-shore.construction.stops[1].sM-works.measuredLengthM)>1e-7)
   throw Error("Invalid station or registered seam");
 const chart=composeRailServiceAtlas(service.index,service.order);
 const runtime=await openShore(host,bind,{spec,
   strips:works.strips as unknown as EarthStrip[],protections:[works.protectedOld],
   floors:[{id:stop.id,title:stop.title,sM:stop.sM,side:stop.platform.side as -1|1,center:stop.platform.center as unknown as RailVec}],
   through:{service,atlas:chart.atlas,selected:(a,b,gate)=>railServicePlan(chart,a,b,gate)}});
 host.canvas.dataset.m02NorthLink=service.seams[0].link.id;
 host.canvas.dataset.m02NorthProtected=works.protectedOld.terrainWaterRoadSha256;
 return runtime;
}
