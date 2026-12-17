import link from "../../studio/examples/m02/ridge-link.candidate.json";
import {spreadBearing} from "./m02-spread-bearing";
import {readSpreadSupport,mountOuterLimit,mountSpreadReturns} from "./m02-spread-install";
import {surveyM02TerrainWaterRoad,serializeProtectedFootprint as wire} from "./m02-template-protected";
import {height,path} from "../land";
import {waters} from "./water/map";
import {hash} from "../core/protocol";
import type {RailRegionSpec} from "./rail-region";
import type {EarthStrip} from "./m02-earthwork-mount";
import type {WorldRailPlatform} from "./m02-world-ride";
import type {BranchHost} from "./m02-regional-branch";
import type {M02ThroughService} from "./m02-through-service";
import type R from "@dimforge/rapier3d-compat";

export async function receiveRidgeLink(host:BranchHost,west:typeof import("../../studio/examples/m02/ridge-west.candidate.json")){
 const stop=link.stop;
 if(import.meta.env.VITE_WS_M02_RIDGE_LINK!=="1"||link.terrain!==west.terrain||link.oldM!==west.fullM||
    link.oldWest!=="7a7890c0215b305e7341af301377f332f3f8955702f3e585cfb0a2bef82b92d1"||
    await hash(wire(link))!=="a2df9844f49601c5a00a6c2cc58b1afacae643763917659b9fdcc63bad541926"||
    link.externalPort.authorized||link.strips.length!==5||link.benches.length||
    wire(link.strips[0].rows[0])!==wire(west.strips[0].rows.at(-1)))
   throw Error("M02 ridge-link changed after inspection");
 const survey=surveyM02TerrainWaterRoad(link.guard.grid,link.guard.hour,height,path,(x,z,h)=>waters.surface(x,z,h));
 if(survey.totalSamples!==link.guard.samples||await hash(survey.canonical)!==link.guard.sha256)
   throw Error("M02 south saddle road, water or terrain witness changed");
 let strips=link.strips as unknown as EarthStrip[];
 if(import.meta.env.VITE_WS_M02_RIDGE_SADDLE_TRIAL==="1"){
   const {fitSaddleApron}=await import("./m02-ridge-saddle-trial");
   strips=fitSaddleApron(strips);
 }
 const platform={id:stop.id,title:stop.title,sM:stop.sM+link.oldM,side:stop.platform.side,center:stop.platform.center} as unknown as WorldRailPlatform;
 return {map:link.map as unknown as RailRegionSpec,fullM:link.fullM,platform,strips,seat:spreadBearing(strips),
   verify:(service:M02ThroughService,all:EarthStrip[],supports:ReadonlySet<R.Collider>)=>{
     const seam=service.seams[1],world=host.phys.world;
     if(!seam||seam.link.id!=="m02.ridge-link.join"||Math.abs(seam.railM-link.oldM)>1e-7||
       seam.link.gapM>.001||seam.link.tangentDot<.99985||service.berths[3].id!==stop.id||
       service.index.links.some(l=>l.from.portId===link.externalPort.id||l.to.portId===link.externalPort.id))
       throw Error("M02 saddle port or destination mismatch");
     const bearing=readSpreadSupport(world,all,supports);
     if(bearing.length!==2)throw Error("M02 missing spread foundations");
     const closure=mountSpreadReturns(host.scene,world,all).evidence;
     const limit=mountOuterLimit(host.scene,world,service.line,link.externalPort.cap);
     host.canvas.dataset.m02RidgeLink=JSON.stringify({newM:link.additionM,seam:seam.railM,newStop:stop.id,
       terrainSeal:link.guard.sha256,bearing,closure,stop:limit.evidence,externalClosed:link.externalPort.id});
   }
 };
}
