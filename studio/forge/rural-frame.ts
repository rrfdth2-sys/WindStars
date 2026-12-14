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

// The same footprint sampler seats a candidate offline and checks it against
// live geometry. Positive depth is soil covering the bottom, not hovering.
export function groundContact(model:Model,instance:Instance,height:(x:number,z:number)=>number,fit=false,
    bearing:"soil"|"floor"="soil"){
  check(bearing==="soil"||bearing==="floor"&&model.local.asset_type==="cupboard"&&!fit,"bad bearing");
  const q=fieldFrame(instance,model.local.asset_type);
  const origin=new T.Vector3(...instance.position);
  let min=Infinity,max=-Infinity,n=0;
  const supports=model.local.collision_boxes.filter(b=>model.local.asset_type==="farm_plot"?
    b.tag==="farm_soil_base":b.min[1]===0);
  check(supports.length>0,"no ground contact");
  for(const b of supports) {
    const nx=Math.ceil((b.max[0]-b.min[0])/.125),nz=Math.ceil((b.max[2]-b.min[2])/.125);
    check(nx>0 && nz>0 && nx<=100 && nz<=100 && b.max[1]>b.min[1],"bad foundation extent");
    for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
      const p=new T.Vector3(T.MathUtils.lerp(b.min[0],b.max[0],i/nx),b.min[1],
        T.MathUtils.lerp(b.min[2],b.max[2],j/nz)).applyQuaternion(q).add(origin);
      const embed=height(p.x,p.z)-p.y;
      const seated=bearing==="floor"?Math.abs(embed)<=.0005:
        embed>=.020-1e-6 && embed<=.15 && embed<=b.max[1]-b.min[1]-.01;
      check(Number.isFinite(embed) && (fit || seated),"unsupported/buried");
      n++;min=Math.min(min,embed);max=Math.max(max,embed);
    }
  }
  return {supports:supports.length,n,min,max};
}

// Both profiles keep their qualified instance ID and upstream hinge. Verify
// the clear cavity from the actual contact contract, not from a render flag.
export const cabinetProfile="shelves.3";
export function checkShelves(model:Model & {params:{width:number;height:number;length:number}}){
  const {width,height:h,length}=model.params, w=width/2,d=length/2;
  const panels=model.local.collision_boxes;
  check(model.local.asset_type==="cupboard" && model.adaptation===cabinetProfile &&
    w>=.32&&h>=.65&&d>=.16&&panels.length===7,"incomplete shelving");
  const r=.08,f=d-.04,b=-d+.025,i=w-.06;
  let index=0;
  const test=(tag:string,lo:XYZ,hi:XYZ)=>{
    const part=panels[index++];
    check(part.tag===tag&&[...lo,...hi].every((v,n)=>
      Math.abs(v-(n<3?part.min[n]:part.max[n-3]))<=.000051),"shelf or frame gap");
  };
  test("plinth",[-w,0,-d],[w,r,f]);
  test("cap",[-w,h-r,-d],[w,h,f]);
  test("left-stile",[-w,r,-d],[-i,h-r,f]);
  test("right-stile",[i,r,-d],[w,h-r,f]);
  test("back",[-i,r,-d],[i,h-r,b]);
  for(const level of [1,2]){
    const y=r+level*(h-2*r)/3;
    test("shelf-"+level,[-i,y-.0125,b],[i,y+.0125,f-.018]);
  }
  return panels.length;
}
