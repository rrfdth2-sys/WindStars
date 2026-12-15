// A sealed private branch extends a real registered world run without
// replacing its frozen revision, routes, current stop IDs or original save.
import raw from "../../studio/examples/m02/village-south-extension.route.json";
import earth from "../../studio/examples/m02/village-south-extension.earthwork.json";
import {mountWorldRail,type WorldRailPlatform} from "./m02-world-ride";
import {mountM02Earthwork,type EarthStrip} from "./m02-earthwork-mount";
import {firstWorldRailInput, mountM02Landscape} from "./m02-world-entry";
import {bindM02Map} from "./m02-atlas-mount";
import {composeRailServiceAtlas,railServicePlan} from "./rail-service-atlas";
import {compileM02ThroughService} from "./m02-through-service";
import type {RailRegionSpec} from "./rail-region";
import type {RailVec} from "./rail-line";

// The approved addition has fitted structures and no new terrain benches.
// Old map clipping, road, scenery, apps and river retain the original path.
export {mountM02Landscape};
type Host=Omit<Parameters<typeof mountWorldRail>[0],"spec"|"infrastructure"|"through">;
export async function openM02WorldRail(host:Host, bind=true){
  const old=firstWorldRailInput(), more=raw.map as unknown as RailRegionSpec;
  const stop=raw.construction.stop;
  if(import.meta.env.VITE_WS_M02_THROUGH!=="1"||
    earth.fixtureSha256!=="38688031419c1266e03eb84ab7a70798e562a23efe082bebdae180f27cfdde1e"||
    earth.benches.length!==0||earth.strips.length!==3||more.stops.length!==1||
    more.links.length!==1||more.links[0].from.regionId!==old.spec.id||
    more.links[0].from.revision!==old.spec.revision)
    throw Error("M02 SouthField has no matching accepted additive survey");

  const service=await compileM02ThroughService([old.spec,more]);
  const q=service.berths.find(s=>s.id===stop.id);
  if(!q||Math.abs(q.localM-stop.sM)>1e-7||service.seams.length!==1)
    throw Error("M02 SouthField stop and linked running surface diverge");
  const dock:WorldRailPlatform={id:stop.id,title:stop.title,sM:q.sM,
    side:stop.platform.side as -1|1,center:stop.platform.center as unknown as RailVec};
  const strips=[...old.strips,...earth.strips as unknown as EarthStrip[]];
  const infrastructure=mountM02Earthwork(host.scene,host.phys,strips,[...old.floors,dock]);
  const chart=composeRailServiceAtlas(service.index,service.order);
  const runtime=await mountWorldRail({...host,spec:old.spec,infrastructure,through:{service,atlas:chart.atlas,
    selected:(a,b,gate)=>railServicePlan(chart,a,b,gate)}});
  if(bind)bindM02Map(runtime);
  return runtime;
}
