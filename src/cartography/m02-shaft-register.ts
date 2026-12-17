/**
 * Optional U01 receiver. No side effects on import: the private field provides
 * three already measured surface districts, one lower gallery, and a shaft.
 * It owns its registry, not a save slot, default graph or traffic authority.
 */
import {railRegistry,registerRailRegion,railPortPin,surveyRailRegion,railBoundarySuccessors,
 type RailRegionSpec,type RegionalRailIndex} from "./rail-region";
import {compileM02ThroughService} from "./m02-through-service";
import {composeRailServiceAtlas} from "./rail-service-atlas";
import {compileRailAtlas,type RailAtlas} from "./rail-atlas";
import type {ShaftPair} from "../../studio/forge/m02-shaft-leads";
import type {S43Side} from "./m02-s43-scoped-route";

type Feed={pair:ShaftPair;tide:RailRegionSpec;upland:readonly RailRegionSpec[]};
type Joint=RegionalRailIndex["links"][number];

export async function registerShaftCorridor({pair,tide,upland}:Feed){
 const high=await compileM02ThroughService(upland);
 const ridge=high.index.regions[0],mouth=pair.map;
 const prior=await registerRailRegion(high.index,tide,high.index.fingerprint);
 const lower=prior.regions.at(-1)!;
 if(tide.runs.length!==1||tide.links.length||tide.devices.length||tide.runs[0].direction!=="both"||
    mouth.runs.length!==2||mouth.links.length||mouth.stops.length||mouth.devices.length!==2||
    mouth.devices[0].kind!=="turnout"||mouth.devices[1].kind!=="lift"||
    mouth.devices[0].runId!==pair.bottom.run.id||mouth.devices[1].runId!==pair.bottom.run.id||
    mouth.devices[0].sM!==0||mouth.devices[1].sM!==pair.bottom.lane.lengthM||
    lower.runs[0].layer!==pair.bottom.run.layer||lower.runs[0].layer===pair.surface.run.layer||
    lower.runs[0].gaugeM!==1.06||ridge.runs[0].gaugeM!==1.06||
    pair.g.low.gaugeM!==1.06||pair.g.high.gaugeM!==1.06||
    JSON.stringify(mouth.runs)!==JSON.stringify([pair.bottom.run,pair.surface.run]))
   throw Error("M02 shaft: wrong or duplicate layer, gauge, donor or device");
 const mouthSurvey=await surveyRailRegion(mouth,"world");
 const outlet=mouthSurvey.ports.find(p=>p.runId===pair.surface.run.id&&p.end==="end");
 const inlet=ridge.ports.find(p=>p.end==="start");
 if(!inlet||!outlet)throw Error("M02 shaft: missing upper port");
 const oldArm=lower.runs[0],toe=oldArm.at(pair.takeoffM);
 const incoming=mouthSurvey.runs[0].at(0),anchor=lower.stopAnchors.at(-1)!;
 const lowerHomeM=oldArm.lengthM-anchor.sM;
 const switchM=oldArm.lengthM-pair.takeoffM;
 if(!(Math.hypot(...toe.position.map((x,i)=>x-incoming.position[i]))<.001&&
      toe.tangent.reduce((s,x,i)=>s+x*incoming.tangent[i],0)<=-.99985&&
      anchor.sM>pair.takeoffM+1.7&&lowerHomeM>=1.7&&pair.takeoffM>=6.7&&
      high.line.routes.main.at(0).edgeId===pair.upperSource.at(0).edgeId))
   throw Error("M02 shaft: actual reverse receiver or braking window moved");
 // One real port-to-port link. There is NO static lower-to-upper rail or
 // endpoint-to-middle link: both movements need live machinery instead.
 const registration=railRegistry(prior);
 const id=mouth.id+".ridge-join";
 const index=await registration.register({...mouth,links:[{id,from:railPortPin(outlet),to:railPortPin(inlet)}]},prior.fingerprint);
 const join=index.links.at(-1)!;
 const surface=composeRailServiceAtlas(index,[{regionId:mouth.id,runId:pair.surface.run.id},...high.order]);
 const upperStartM=switchM+pair.bottom.lane.lengthM+pair.c.deckLengthM;
 const fixed=surface.joins.map(j=>({sM:upperStartM+j.sM,link:j.link}));
 const stations=[...lower.stopAnchors,...index.regions.slice(0,upland.length).flatMap(r=>r.stopAnchors)];
 const marker=[...lower.atlas.stops,...surface.atlas.stops];
 if(new Set(stations.map(s=>s.id)).size!==stations.length||join.id!==id||
    stations.length!==marker.length||new Set(marker.map(s=>s.id)).size!==marker.length||
    surface.joins.length!==high.seams.length+1||fixed[0].link!==join)
    throw Error("M02 shaft: altered stable station or fixed seam");
 // The two chart variants share all fixed steel; only the 5 m carrier
 // changes owner. Never paint both paths during an unlock or lost proof.
 const charts=new Map<S43Side|"open",RailAtlas>();
 for(const state of ["main","west","open"] as const){
    const cut=pair.takeoffM,span=5;
    const ranges=state==="main"?[[0,oldArm.lengthM]]:[[0,cut-span],[cut,oldArm.lengthM]];
    const mapped=compileRailAtlas({id:mouth.id,revision:index.fingerprint+"."+state,scope:"world",
     stops:[],runs:[{...oldArm,direction:"both",spans:ranges.map(([fromM,toM],k)=>({
         id:oldArm.id+".slot."+k,layer:oldArm.layer,fromM,toM}))},
       {...mouthSurvey.runs[0],direction:"both",spans:[{id:pair.bottom.run.id+".receiver",
        fromM:state==="west"?0:span,toM:pair.bottom.lane.lengthM,layer:pair.bottom.run.layer}]}]});
    const runs=Object.freeze([...mapped.runs,...surface.atlas.runs]);
    if(new Set(runs.map(r=>r.id)).size!==runs.length)throw Error("M02 shaft: repeated registered track");
    charts.set(state,Object.freeze({...mapped,runs,stops:Object.freeze(marker)}));
 }
 function admitted(link:Joint,physical:()=>boolean){
   if(registration.read()!==index)return false;
   return railBoundarySuccessors(index,link.from.regionId,link.from.runId,{
      indexFingerprint:index.fingerprint,indexGeneration:index.generation,
      regionReady:id=>index.regions.some(r=>r.id===id),
      permitsBoundary:b=>b===link&&physical()===true
   }).includes(link);
 }
 const rollback=async()=>{
   const restored=await registration.remove(mouth.id,index.fingerprint);
   if(restored.fingerprint!==prior.fingerprint||restored.regions.some((p,i)=>p!==prior.regions[i])||
      restored.links.some((p,i)=>p!==prior.links[i]))throw Error("M02 stale interlayer rollback");
   return restored;
 };
 return {prior,index,high,join,surface,stations,upperStartM,lowerHomeM,switchM,fixed,
   chart:(state:S43Side|"open")=>charts.get(state)!,live:()=>registration.read()===index,
   admitted,rollback};
}
export type ShaftCorridor=Awaited<ReturnType<typeof registerShaftCorridor>>;
