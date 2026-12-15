import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import type {RailBranch,RailLine,RailVec} from "./rail-line";
import {railFrame} from "./rail-volume";

const V=T.Vector3,UP=new V(0,1,0),I=new T.Quaternion();
export const serviceWalkOffset=2.02,serviceWalkY=.5;
export type Landing={at:T.Vector3;side:1|-1;s:number;branch:RailBranch};
type Builder=(color:number,size:RailVec,p:T.Vector3,q?:T.Quaternion)=>void;
export function createServiceWalkway(line:RailLine,scene:T.Group,world:R.World,add:Builder,
  solid:(x:R.Collider)=>boolean) {
  const surfaces=new Set<R.Collider>(), painted=new Set<string>();
  const floor=new T.MeshLambertMaterial({color:0x695343,side:T.DoubleSide});
  const sole=new R.Capsule(.53,.27);
  const clearance=new R.Capsule(.43,.27);
  const down=new V(0,-1,0), base=line.routes.main.at(0).position[1]-.39;
  const sideOf=(t:RailVec)=>new V(...t).cross(UP).normalize();
  const point=(state:{position:RailVec;tangent:RailVec},offset:number)=>
    new V(...state.position).addScaledVector(sideOf(state.tangent),offset).addScaledVector(UP,serviceWalkY);
  for(const r of Object.values(line.routes))for(const e of r.edges){
    if(painted.has(e.id))continue;painted.add(e.id);
    const n=Math.ceil(e.lengthM/.34);
    for(const side of [-1,1]){
      const vertices:number[]=[],indices:number[]=[];
      for(let i=0;i<=n;i++){
        const p=e.at(e.lengthM*i/n);
        for(const o of [-.63,.63])vertices.push(...point(p,side*serviceWalkOffset+o).toArray());
        if(i){const k=(i-1)*2;indices.push(k,k+1,k+2,k+1,k+3,k+2);}
        if(i%7===0){
          const column=point(p,side*serviceWalkOffset),height=column.y-base-.006;
          if(height>0)add(0x394c55,[.30,height,.31],column.setY(base+height*.5));
        }
      }
      const verts=new Float32Array(vertices);
      const shape=new T.BufferGeometry();
      shape.setAttribute("position",new T.BufferAttribute(verts,3));
      shape.setIndex(indices);shape.computeVertexNormals();
      scene.add(new T.Mesh(shape,floor));
      surfaces.add(world.createCollider(R.ColliderDesc.trimesh(verts,new Uint32Array(indices),R.TriMeshFlags.FIX_INTERNAL_EDGES)));
    }
  }
  function target(branch:RailBranch,s:number,side:1|-1){return point(line.routes[branch].at(s),side*serviceWalkOffset);}
  function landing(branch:RailBranch,s:number,side:1|-1):Landing|null {
    const at=target(branch,s,side);
    let lo=Infinity,hi=-Infinity,y=0;
    for(const [x,z] of [[0,0],[-.19,0],[.19,0],[0,-.19],[0,.19]]){
      const top=at.clone().add(new V(x,.31,z));
      const h=world.castRay(new R.Ray(top,down),.58,true,undefined,undefined,undefined,undefined,
        c=>surfaces.has(c));
      if(!h||!Number.isFinite(h.timeOfImpact))return null;
      const foot=top.y-h.timeOfImpact;
      if(!x&&!z)y=foot;lo=Math.min(lo,foot);hi=Math.max(hi,foot);
    }
    if(hi-lo>.19)return null;
    at.y=y+.012;
    if(world.intersectionWithShape(at.clone().addScaledVector(UP,.885),I,sole,undefined,undefined,undefined,undefined,solid))return null;
    return {at,s,side,branch};
  }
  function clearPath(l:Landing) {
    const track=railFrame(line.routes[l.branch].at(l.s));
    const from=new V(-.18,1.39,0).applyQuaternion(track.q).add(track.p);
    const to=l.at.clone().addScaledVector(UP,.89);
    return !world.castShape(from,I,to.sub(from),clearance,.02,1,true,undefined,undefined,
      undefined,undefined,solid);
  }
  return {target,landing,clearPath,surfaces};
}
