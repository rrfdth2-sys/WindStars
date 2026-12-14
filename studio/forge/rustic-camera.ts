// Isolated lot trial only. Preserve the host boom, shoulder, head visibility,
// foliage checks and native ray. Cap the returned distance at a real leaf sweep.
import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import { check } from "../../src/core/protocol";

type Clearance = (origin:T.Vector3, back:T.Vector3, limit:number)=>number;
export type Arm = {
  lod: {clearance:Clearance};
  player: T.Vector3;
};
type Dwelling = {
  inside:(p:T.Vector3)=>boolean;
  leafCollider:R.Collider;
};

export function guardDoorViews(arm:Arm, homes:readonly Dwelling[],radiusM:number) {
  check(import.meta.env.DEV && homes.length && Number.isFinite(radiusM) && radiusM > 0, 'invalid DEV door guard');
  const {lod,player} = arm;
  const previous = lod.clearance;
  const ball = new R.Ball(radiusM), rest = new T.Vector3(), rotation = new T.Quaternion();
  const limit:Clearance = (origin,back,distance)=>{
    const d=previous.call(lod,origin,back,distance);
    const house=homes.find(h=>h.inside(player));
    if(!house || d<=0) return d;
    const hit=house.leafCollider.castShape(rest,ball,origin,rotation,back,0,d,false);
    return hit ? Math.min(d,Math.max(0,hit.time_of_impact)) : d;
  };
  lod.clearance=limit;
  return ()=>{if(lod.clearance===limit)lod.clearance=previous;};
}
