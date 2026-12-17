// Native four-stop service: a new prefix interval and the two unchanged
// Mirror Lake runs. Only the new spec owns the second physical boundary.
import shore from "../../studio/examples/m02/mirror-lake.route.json";
import north from "../../studio/examples/m02/north-ring.route.json";
import nEarth from "../../studio/examples/m02/north-ring.earthwork.json";
import foot from "../../studio/examples/m02/silver-foothills.route.json";
import fEarth from "../../studio/examples/m02/silver-foothills.earthwork.json";
import {mountM02Landscape,openM02WorldRail as openShore} from "./m02-mirror-lake-entry";
import {compileM02ThroughService} from "./m02-through-service";
import {composeRailServiceAtlas,railServicePlan} from "./rail-service-atlas";
import {serializeProtectedFootprint as wire} from "./m02-template-protected";
import {hash} from "../core/protocol";
import type {RailVec} from "./rail-line";
import type {RailRegionSpec} from "./rail-region";
import type {EarthStrip} from "./m02-earthwork-mount";
import type {WorldRailPlatform} from "./m02-world-ride";
export {mountM02Landscape};

export async function openM02WorldRail(host:Parameters<typeof openShore>[0],bind=true){
 const spec=foot.map as unknown as RailRegionSpec,a=north.map as unknown as RailRegionSpec,b=shore.map as unknown as RailRegionSpec;
 if(import.meta.env.VITE_WS_M02_WORLD!=="1"||spec.id!=="m02.silver-foothills"||
    spec.links.length!==1||spec.links[0].to.regionId!==a.id||spec.stops.length!==1||
    nEarth.fixtureSha256!==await hash(wire(north))||fEarth.fixtureSha256!==await hash(wire(foot))||
    nEarth.strips.length!==3||fEarth.strips.length!==3||nEarth.benches.length||fEarth.benches.length)
   throw Error("Missing surveyed foothill extension");
 const service=await compileM02ThroughService([b,a,spec],[spec.id,a.id,b.id]);
 const n=fEarth.measuredLengthM;
 if(Math.abs(service.seams[0].railM-n)>1e-7||Math.abs(service.seams[1].railM-n-nEarth.measuredLengthM)>1e-7||
    service.berths[0].id!==foot.construction.stop.id||service.berths[1].id!==north.construction.stop.id||service.berths.length!==4)
   throw Error("Through network, port positions and authored berth coordinates disagree");
 const advertised:WorldRailPlatform[]=[foot.construction.stop,north.construction.stop].map((z,i)=>({
   id:z.id,title:z.title,sM:z.sM+(i?n:0),side:z.platform.side as 1|-1,center:z.platform.center as unknown as RailVec
 }));
 const atlas=composeRailServiceAtlas(service.index,service.order);
 // Extend the existing service without introducing a second vehicle on either old run.
 const trunk=import.meta.env.VITE_WS_M02_MIRROR_TRUNK_POCKET==="1"?
   (await import("./m02-mirror-trunk-pocket")).mountMirrorTrunkPocket:null;
 if(trunk&&(bind||!host.combined||import.meta.env.VITE_WS_U01_G!=="1"||
   import.meta.env.VITE_WS_U01_G_MANUAL_LIFT==="1"||import.meta.env.VITE_WS_U01_RETURN_AUTOMATIC==="1"))
   throw Error("Mirror trunk engineering pocket requires isolated G, without first-lap authorizations");
 const silver=import.meta.env.VITE_WS_M02_SILVER_WEST_POCKET==="1"?
   (await import("./m02-silver-west-pocket")).mountSilverWestPocket:null;
 if(silver&&(trunk&&import.meta.env.VITE_WS_M02_DUAL_END_POCKETS!=="1"||bind||!host.combined||import.meta.env.VITE_WS_U01_G!=="1"||import.meta.env.VITE_WS_U01_G_MANUAL_LIFT==="1"))
   throw Error("Silver West is an independent G engineering candidate");
 const shoreExpansion=trunk&&import.meta.env.VITE_WS_M02_MIRROR_TRUNK_SHORE==="1"?
   (await import("./m02-mirror-trunk-shore")).mountMirrorTrunkShore:undefined;
 const runtime=await openShore({...host,...(!bind?{vehicleId:a.id+".cart"}:{}),
   ...(silver?{installSilverWest:(old,parts)=>silver(host.scene,host.phys.world,old,parts)}:{}),
   ...(trunk?{installMirrorTrunk:(old,parts)=>trunk(host.scene,host.phys.world,old,parts,shoreExpansion)}:{})},bind,{spec,floors:advertised,
   strips:[...fEarth.strips,...nEarth.strips] as unknown as EarthStrip[],
   protections:[fEarth.protectedOld,nEarth.protectedOld],
   through:{service,atlas:atlas.atlas,selected:(a,b,g)=>railServicePlan(atlas,a,b,g)}});
 host.canvas.dataset.m02NorthProtected=nEarth.protectedOld.terrainWaterRoadSha256;
 host.canvas.dataset.m02NorthLink=service.seams[1].link.id;
 host.canvas.dataset.m02FoothillsLink=service.seams[0].link.id;
 host.canvas.dataset.m02FoothillsProtected=fEarth.protectedOld.terrainWaterRoadSha256;
 return runtime;
}
