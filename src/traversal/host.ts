import {clamp, type Vec3} from "./math";
import type {Mode,TraversalInput} from "./traversal";
import type {Water} from "./swim";

/** S1 renders a water plane at y=0 over terrain. This is a limited legacy
 * adapter, not a general underground-water detector. Future layers must
 * supply explicit WaterVolumes from WorldCore instead. */
export function legacyWater(p:Vec3, terrainY:number):Water|null {
  return Number.isFinite(terrainY) && terrainY < -0.85 && p.y >= terrainY-0.15 && p.y <= 0.1 ? {surfaceY:0} : null;
}
export function traversalInput(dir:Vec3,cameraYaw:number,velocity:Vec3,up:boolean,run:boolean,mode:Mode):TraversalInput {
  // Host direction is already world-space; invert its camera yaw convention.
  const yaw=-cameraYaw;
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const moveX=clamp(dir.x*c-dir.z*s,-1,1);
  const moveY=clamp(-dir.x*s-dir.z*c,-1,1);
  const heading=Math.hypot(velocity.x,velocity.z)>0.5 ? Math.atan2(-velocity.x,-velocity.z):yaw;
  const target=Math.hypot(dir.x,dir.z)>0.05 ? Math.atan2(-dir.x,-dir.z):heading;
  const error=Math.atan2(Math.sin(target-heading),Math.cos(target-heading));
  return {moveX,moveY,ascend:mode==="swim"&&up&&run?0:up?1:run?-1:0,pitch:up?0.65:run?-0.8:0,turn:clamp(-error/0.8,-1,1),yaw,boost:false,wantsFly:mode==="fly",wantsGlide:mode==="glide"};
}
