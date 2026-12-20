import * as T from "three";
import type R from "@dimforge/rapier3d-compat";
import {buildShaftLeads} from "../../studio/forge/m02-shaft-leads";
import {fitShaftAdit,type ShaftAditCut} from "../../studio/forge/m02-shaft-civil.mjs";
import recipe from "../../studio/examples/m02/ridge-tide-link.recipe.json";
import tide from "../../studio/examples/m02/tide-ledge.route.json";
import upper from "../../studio/examples/m02/silver-ridge.route.json";
import {hash} from "../core/protocol";
import {mountTideShaftTerrain} from "../land";
import type {RailRegionSpec} from "./rail-region";
import type {EarthStrip} from "./m02-earthwork-mount";
import type {ReturnMesh} from "./m02-return-shared-mesh";
import type {RailVec} from "./rail-line";

export const shaftPin=import.meta.env.VITE_WS_M02_SHAFT_PIN;
export type ShaftWebSite={
 strips:EarthStrip[];footing:{center:RailVec;size:RailVec};galleryPatch:ShaftAditCut[];
 meshes:ReturnMesh[];ground:[number,number,number,number][];halves:[number,number,0|1][];
 counts:{sourceFacesCut:number;wallRemainderFaces:number;terrainHalvesCut:number;appliedGradeNodes:number;mouthX:number;maxCutM:number};
};
type NativeSource={id:string;originalTriangles:number;originalVertices:number;sourceKey:string;portalTriangles:number};
let staged:ShaftWebSite|null=null,native:NativeSource|null=null,shell:R.Collider|null=null;
export async function prepareWebShaft(){
 if(!shaftPin||!HEX.test(shaftPin)||staged)throw Error("M02 isolated shaft site already mounted, or unpinned");
 const response=await fetch("./v01f/ridge-tide-site.json",{redirect:"error",mode:"same-origin"});
 if(!response.ok)throw Error("Missing sealed shaft site");
 const b=new Uint8Array(await response.arrayBuffer());
 if(b.length<50_000||b.length>1_200_000||await hash(b)!==shaftPin)throw Error("M02 shaft site digest mismatch");
 const raw=JSON.parse(new TextDecoder().decode(b)) as {schema:string;terrain:string;recipe:string;inherited:string;native:NativeSource;site:ShaftWebSite};
 const site=raw.site;
 if(raw.schema!=="windstars.forge.m02-shaft-web/1"||
   raw.terrain!=="5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4"||!HEX.test(raw.inherited)||
   raw.native?.id!=="windstars-underground-review"||!HEX.test(raw.native.sourceKey)||
   !Number.isSafeInteger(raw.native.originalTriangles)||!Number.isSafeInteger(raw.native.originalVertices)||
   raw.native.originalTriangles<15000||raw.native.originalVertices<30000||
   raw.native.portalTriangles!==site.galleryPatch.length||
   site.strips.length!==2||site.meshes.length!==3||site.galleryPatch.length!==10||site.halves.length!==84||
   site.counts.sourceFacesCut!==10||site.counts.wallRemainderFaces!==6||
   site.ground.length!==137||site.counts.maxCutM>.90||site.counts.maxCutM<.85)throw Error("Uncommissioned M02 shaft geometry");
 mountTideShaftTerrain(site.ground,site.halves);
 staged=site;native=raw.native;
}
const HEX=/^[a-f0-9]{64}$/;
export function patchMineRock(original:T.Mesh){
 if(!staged||!native||shell)throw Error("M02 shaft adit not prepared exactly once");
 if(original.geometry.index?.count!==native.originalTriangles*3||
    original.geometry.attributes.position.count!==native.originalVertices)
   throw Error("M02 production gallery source topology has changed");
 const p=fitShaftAdit(T,original,staged.galleryPatch);
 if(p.removed!==staged.counts.sourceFacesCut||p.appended!==staged.counts.wallRemainderFaces||p.retainedTriangles!==native.originalTriangles-staged.counts.sourceFacesCut)
   throw Error("M02 native gallery is not the surveyed donor");
 return {positions:Array.from(original.geometry.attributes.position.array,Number),
   indices:Array.from(original.geometry.index!.array,Number)};
}
export function recordMineRock(c:R.Collider){if(!staged||shell||!c.isValid()||c.isSensor())throw Error("Missing M02 shaft physical owner");shell=c;}
export function mineField(){
 if(!staged||!shell?.isEnabled()||!shell.isValid()||shell.isSensor())throw Error("M02 site not bound to old physical gallery");
 const t=tide.map as unknown as RailRegionSpec,r=upper.map as unknown as RailRegionSpec;
 return {site:staged,shell,t,r,pair:buildShaftLeads(t.runs[0],r.runs[0],recipe as Parameters<typeof buildShaftLeads>[2])};
}
