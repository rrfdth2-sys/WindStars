// Geometry shared by offline Forge and the DEV contact probe. Never import Rapier for SSR.
import * as T from "three";
import {check} from "../../src/core/protocol";
export type XYZ = [number, number, number];
type Box = { min:XYZ; max:XYZ; tag:string };
export type Model = {
  id:string; approved:boolean; adaptation:string;
  local:{ asset_type:string; collision_boxes:Box[];
    mechanical_pivots:{pos:XYZ;axis:XYZ;metadata:Record<string,number>}[];
    interaction_anchors:{pos:XYZ;id:string;radius:number}[] };
  lods:Record<"lod0"|"col",{sha256:string;textures:string[]}>;
};
export type Instance = {instanceId:string; modelId:string; position:XYZ; yawDeg:number; fallPct?:number};

const up=new T.Vector3(0,1,0);
/** Local +Z runs downstream. Apply pitch before yaw to visual mesh, probes and colliders. */
export function fieldFrame(instance:Instance,kind:string){
  const yaw=instance.yawDeg*Math.PI/180;
  check(Number.isFinite(yaw) && Math.abs(instance.yawDeg)<=360 && instance.position.length===3 &&
        instance.position.every(Number.isFinite),"invalid rural transform");
  const base=new T.Quaternion().setFromAxisAngle(up,yaw);
  if(instance.fallPct===undefined)return base;
  check(kind==="irrigation_trough" && Number.isFinite(instance.fallPct) &&
        instance.fallPct>0 && instance.fallPct<=2,"invalid placement pitch");
  return base.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.atan(instance.fallPct/100)));
}
