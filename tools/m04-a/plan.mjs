import assert from "node:assert/strict";
import {field,hostMesh} from "./survey.mjs";
import {wind} from "./sites.mjs";
import {itinerary} from "./walk.mjs";

export function measured(base,zone) {
  const {scene,T,nature}=base;
  const {height,wet,ground,free}=field(base);
  const rocks=zone.anchors.slice(0,2).map(anchor=>hostMesh(scene,...anchor)[0].item);
  const cast=new T.Raycaster(),origin=new T.Vector3(),down=new T.Vector3(0,-1,0);
  const confirm=(x,z,stem)=>{
    const r=Math.min(.29,stem);
    for(const [u,v] of [[x,z],[x+r,z],[x-r,z],[x,z+r],[x,z-r]]){
      const y=height(u,v);
      cast.set(origin.set(u,y+8,v),down);
      if(cast.intersectObjects(rocks,false).some(hit=>hit.point.y>=y-.008))return "realStoneFace";
    }
    const {p,normalY,err}=ground(x,z);
    if(normalY<.875||err>.00004)return "support";
    if(!base.phys.canStand(p)||!free(p))return "capsule";
  };
  const neighbours=[];
  const roots=zone.anchors.map(([kind,index,name])=>hostMesh(scene,kind,index,name)[0].root);
  const [x0,z0,x1,z1]=zone.bounds;
  const mat=new T.Matrix4(),p=new T.Vector3(),s=new T.Vector3();
  scene.traverse(o=>{
    if(!o.isInstancedMesh||(!/^cc0\/(Bush_Common_Flowers|Fern_1|Flower_3_Group)\//.test(o.name)&&o.name!=="wildflowers"))return;
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,mat);mat.premultiply(o.matrixWorld);p.setFromMatrixPosition(mat);
      if(p.x<x0-2||p.z<z0-2||p.x>x1+2||p.z>z1+2||Math.abs(p.y-height(p.x,p.z))>1)continue;
      const r=s.setFromMatrixScale(mat).x*(o.name==="wildflowers"?.31:o.name.includes("Fern_1")?1.11:.86);
      neighbours.push([p.x,p.z,r]);
    }
  });
  const blockers=nature.blockers.filter(([x,z,r])=>x+r>x0-3&&z+r>z0-3&&x-r<x1+3&&z-r<z1+3);
  assert(blockers.length>=3&&neighbours.length,"Use mounted R8 plots");
  return {site:zone.id,bounds:zone.bounds,roots,blockers,neighbours,cameras:zone.views.map(v=>v.eye),
    path:itinerary(true),height,wet,confirm};
}
export async function prototype(base){
  const {meadowProof}=await base.studio("m04-a-habitat");
  const site=measured(base,wind),record=meadowProof(site);
  assert.deepEqual(meadowProof(site),record);
  base.phys.stream(base.game.p);
  return record;
}
