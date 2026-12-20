import type * as T from "three";
import type {Physics} from "../physics";
import west from "../../studio/examples/m02/bluedepth-west-trunk.candidate.json";
import northwest from "../../studio/examples/m02/bluedepth-northwest-arc.candidate.json";
import {installUndergroundChain,type Batch} from "../../studio/forge/m02-underground-batch";

/**
 * Physical co-installation only. Neither construction port gets a service,
 * a boarding target, a player position, or a grant. The three accepted
 * traffic controllers and station registry continue to own the live host.
 */
export function mountRecoveredSealedForge(host:{scene:T.Scene;phys:Physics;canvas:HTMLCanvasElement}){
 if(import.meta.env.VITE_WS_RECOVERY_SEALED_FORGE!=="1"||import.meta.env.VITE_WS_M02_UNIFIED!=="1")
  throw Error("Sealed Forge commissioning build required");
 const {scene,phys,canvas}=host;
 const roster=canvas.dataset.m02Unified;
 if(!roster||JSON.parse(roster).owners.length!==3)throw Error("The three verified original rail services must already exist");
 const s=installUndergroundChain("m02.forge.recovered.closed-survey", [west as unknown as Batch,northwest as unknown as Batch],phys,scene);
 if(Math.abs(s.line.routes.main.lengthM-1040.450733282509)>1e-7||s.regions.length!==10||
   !s.buffers.every(h=>{const c=phys.world.getCollider(h);return c.isValid()&&c.isEnabled()&&!c.isSensor();})||
   canvas.dataset.m02Unified!==roster)
   throw Error("Sealed Forge is not in the pinned geometry state");
 canvas.dataset.m02RecoveredForge=JSON.stringify({metres:s.line.routes.main.lengthM,regions:s.regions.length,parts:s.partCount,
   endBuffers:s.buffers.length,routable:false,owners:3,scope:"PHYSICAL INSTALLATION ONLY"});
}
