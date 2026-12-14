// DEV: qualified, incremental household furniture from the V01-B floor and
// wall contract. Never alter existing dwellings, floor height, or openings.
import * as T from "three";
import {check} from "../../src/core/protocol";
import {type XYZ,type Model,cabinetProfile,checkShelves} from "./rural-frame";
type Row={tag:string;min:XYZ;max:XYZ};
export type Shell={
  asset_id:string;template:string;floor_y:number;
  door_anchors:{opening_bounds_min:XYZ;opening_bounds_max:XYZ}[];
  walkable_zones:{level:string;min_xyz:XYZ;max_xyz:XYZ}[];
  collision_boxes:Row[];
};
export type Plot={id:string;model:string;x:number;anchorY:number;z:number;yaw:number};
export type Case=Model & {params:{width:number;height:number;length:number}};
const fixed=(x:number)=>Math.round(x*1e6)/1e6;
const up=new T.Vector3(0,1,0);

export function planCabinet(district:string,plot:Plot,shell:Shell,model:Case){
  check(!model.approved&&model.local.asset_type==="cupboard"&&(model.adaptation==="front-clear.2"||model.adaptation===cabinetProfile)
    &&plot.model===shell.template&&shell.door_anchors.length===1,"unreviewed room or model");
  const zones=shell.walkable_zones.filter(z=>z.level==="ground"),floor=shell.floor_y;
  check(zones.length===1&&zones[0].min_xyz[1]===floor,"ambiguous floor");
  const {min_xyz:lo,max_xyz:hi}=zones[0],h=model.params.height,w=model.params.width,
     d=model.params.length;
  const portal=shell.door_anchors[0],lane=(portal.opening_bounds_min[0]+portal.opening_bounds_max[0])/2;
  const handle=model.local.interaction_anchors[0],hinge=model.local.mechanical_pivots[0];
  check(w>0&&d>0&&h>0&&h+floor<=hi[1]-.025&&hinge?.metadata.swing_angle_deg===-90
    &&handle?.id==="open_cupboard"&&(model.adaptation===cabinetProfile?
      checkShelves(model)===7:model.local.collision_boxes.length===1),"bad cabinet dimensions");
  const walls=shell.collision_boxes.filter(b=>b.tag==="wall_back"&&b.min[1]<=floor&&
    b.max[1]>=floor+h&&Math.abs(b.max[2]-lo[2])<=.15);
  const block=shell.collision_boxes.filter(b=>b.min[1]<floor+Math.max(h,1.8)&&b.max[1]>floor+.001);
  const z=lo[2]+d/2+.02; // keep case twenty millimetres inside the indoor zone
  // Player acts from the handle side, outside the full hinge sweep.
  const side=handle.pos[0]+.275,front=handle.pos[2]+.505;
  const stand=z+front;
  check(Math.hypot(.275,.505)<handle.radius&&Math.hypot(side-hinge.pos[0],front-hinge.pos[2])>
        Math.hypot(w-.10,.05)+.33,"unsafe opening reach");
  const clear=(l:number,r:number,a:number,b:number,pad:number)=>
    l>=lo[0]+pad&&r<=hi[0]-pad&&a>=lo[2]&&b<=hi[2]&&
      block.every(o=>l>=o.max[0]+pad||r<=o.min[0]-pad||a>=o.max[2]+pad||b<=o.min[2]-pad);
  const sites:{x:number;offset:number}[]=[];
  for(let n=Math.ceil((lo[0]+w/2)*100);n<=Math.floor((hi[0]-w/2)*100);n++){
    const x=n/100,l=x-w/2,r=x+w/2;
    if(!walls.some(b=>l>=b.min[0]+.05&&r<=b.max[0]-.05))continue;
    if(!clear(l,r,z-d/2,z+d/2+w,.06))continue;
    // Keep the shell's front approach, door swing, bed and original furniture.
    if(!clear(Math.min(lane,x+side),Math.max(lane,x+side),stand,stand,.32))continue;
    if(!clear(lane,lane,stand,hi[2]-1.3,.32))continue;
    sites.push({x,offset:Math.abs(x+side-lane)});
  }
  sites.sort((a,b)=>a.offset-b.offset||a.x-b.x);
  check(sites.length>0,"no unobstructed back-wall seat");
  const x=sites[0].x;
  const point=new T.Vector3(x,floor,z).applyAxisAngle(up,plot.yaw*Math.PI/180)
     .add(new T.Vector3(plot.x,plot.anchorY,plot.z));
  check([...point.toArray(),plot.yaw].every(Number.isFinite),"bad lot frame");
  return {shell:shell.asset_id,plot:plot.id,local:[x,floor,z] as XYZ,
    stand:[fixed(x+side),floor,fixed(stand)] as XYZ,alternatives:sites.length,
    placement:{instanceId:district+"/"+plot.id+"-pantry",position:point.toArray().map(fixed) as XYZ,
      yawDeg:plot.yaw,params:{asset_type:"cupboard"}}};
}
