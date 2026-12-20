// DEV | Read a staged *open* channel, not a source, solver or game force.
// C's downstream station measures horizontal run; +Y up, +Z south; SI.
import * as T from "three";
import { check } from "../../src/core/protocol";
import { fieldFrame, type Instance, type Model } from "./rural-frame";

type XYZ = [number,number,number];
type Binding = { kind:string; at:XYZ; axis:XYZ; hydrologyRefWorld?:XYZ };
type Run = Instance & { anchors:Record<string,Binding> };
const vec=(p:XYZ)=>new T.Vector3(...p);
const finite=(v:XYZ)=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const close=(a:number,b:number)=>Math.abs(a-b)<1e-6;

export function ruralSection(model:Model,run:Run) {
  const id=run.instanceId;
  check(!model.approved && model.local.asset_type==="irrigation_trough" &&
        model.adaptation==="open-section.1" && run.modelId===model.id &&
        /^[a-z][a-z0-9_-]{0,47}\/[a-z][a-z0-9_-]{0,47}$/.test(id),"invalid rural channel identity");
  const q=fieldFrame(run,model.local.asset_type);
  const position=(p:XYZ)=>vec(p).applyQuaternion(q).add(vec(run.position));
  const boxes=model.local.collision_boxes;
  check(boxes.length===7,"bad channel member count");
  const get=(tag:string)=>{
    const b=boxes.find(c=>c.tag===tag);
    check(b && finite(b.min) && finite(b.max) && b.max.every((v,i)=>v>b.min[i]),"bad channel member "+tag);
    return b;
  };
  const floor=get("bed"),l=get("wall-left"),r=get("wall-right");
  const [x0,under,z0]=floor.min,[x1,bed,z1]=floor.max;
  check(under>0 && z0<0 && z1>0 && close(x0,l.min[0]) && close(x1,r.max[0]) &&
      close(l.max[1],r.max[1]) && [l,r].every(w=>close(w.min[1],bed) &&
      close(w.min[2],z0) && close(w.max[2],z1)),"open floor or side seam");
  const width=r.min[0]-l.max[0], centre=(l.max[0]+r.min[0])*.5;
  check(width>0,"blocked throat");
  for(const key of ["nw","ne","sw","se"]){
    const {min:a,max:b}=get("foot-"+key);
    check(close(a[1],0) && close(b[1],under) &&
      a[0]>=x0 && b[0]<=x1 && a[2]>=z0 && b[2]<=z1 &&
      (key[0]==="n"?b[2]<0:a[2]>0) && (key[1]==="w"?b[0]<centre:a[0]>centre),
      "floating or misplaced support");
  }

  // Inlet/outlet marks are *instrument* locations 60mm above the bed locally.
  // A placement's optional hydrologyRefWorld names a target, never the invert.
  const axes=model.local.interaction_anchors;
  check(axes.length===2 && Object.keys(run.anchors).length===2,"wrong port count");
  function port(kind:string,z:number,sign:number){
    const key=id+"/"+kind;
    const mark=run.anchors[key],socket=axes.find(s=>s.id===kind);
    check(socket && finite(socket.pos) && mark?.kind===kind && finite(mark.at) && finite(mark.axis) &&
      close(socket.pos[0],centre) && Math.abs(socket.pos[2]-z)<=.000501 &&
      close(socket.pos[1],bed+.06) && socket.pos[1]<l.max[1] &&
      vec(mark.at).distanceTo(position(socket.pos))<=1e-6 &&
      vec(mark.axis).distanceTo(new T.Vector3(0,0,sign).applyQuaternion(q))<=1e-6,"port mismatch "+kind);
    return {id:key,invert_m:position([centre,bed,z]).toArray(),sensor_m:[...mark.at] as XYZ};
  }
  const inlet=port("hydrology_inlet",z0,-1),outlet=port("hydrology_outlet",z1,1);
  const [x,y,z]=inlet.invert_m,[u,v,w]=outlet.invert_m;
  const length_m=Math.hypot(u-x,w-z),drop_m=y-v;
  const grade=drop_m/length_m;
  check(Number.isFinite(grade) && close(100*grade,run.fallPct??0),"bad channel grade");
  // At fixed horizontal station, parallel faces are separated vertically by
  // normal clear height / cos(pitch). No skew or rescale of the mesh itself.
  const section={bottomWidth_m:width,sideSlope:0,bankfullDepth_m:(l.max[1]-bed)*Math.hypot(1,grade)};
  return {schema:"forge-rural-section/1",id:id+"/reach",section,inlet,outlet,
    length_m,drop_m,grade,status:drop_m>0?"SHADOW_ONLY":"HOLD_FLAT",supports:4};
}

// Upstream/downstream bindings remain the caller's job. Refuse to invent a
// water source, lift or outlet. W11 validates all links & node assignments.
export function ruralW11Channel(run:ReturnType<typeof ruralSection>,manningN:number,cells:number){
  check(run.status==="SHADOW_ONLY" && run.drop_m>0 && run.length_m>0,"no positive bed slope");
  check(Number.isFinite(manningN) && manningN>=.01 && manningN<=.15 &&
    Number.isInteger(cells) && cells>=1 && cells<=64,"out of candidate W11 bounds");
  const key=run.id+"/xs";
  return {
    crossSections:{[key]:{...run.section,manningN}},
    channel:{id:run.id,from:run.inlet.id,to:run.outlet.id,section:key,cells,
      length_m:run.length_m,bedUp_m:run.inlet.invert_m[1],bedDown_m:run.outlet.invert_m[1]}
  };
}
