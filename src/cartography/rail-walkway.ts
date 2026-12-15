import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import type {RailBranch,RailLine,RailVec} from "./rail-line";
import {railFrame,type FrameSample} from "./rail-volume";

const V=T.Vector3,UP=new V(0,1,0),I=new T.Quaternion();
export const serviceWalkOffset=2.02,serviceWalkY=.5;
export type Landing={at:T.Vector3;side:1|-1;s:number;branch:RailBranch;track?:FrameSample};
type Builder=(color:number,size:RailVec,p:T.Vector3,q?:T.Quaternion)=>void;
export function createServiceWalkway(line:RailLine,scene:T.Group,world:R.World,add:Builder,
  solid:(x:R.Collider)=>boolean, protectOtherTrack=false, sweptShell=false, omitEdge:(id:string)=>boolean=()=>false,extras:RailLine["routes"]["main"][]=[],
  keep:(id:string,side:number,state:FrameSample)=>boolean=()=>true) {
  const routes=[...Object.values(line.routes),...extras];
  const surfaces=new Set<R.Collider>(), painted=new Set<string>();
  const floor=new T.MeshLambertMaterial({color:0x695343,side:T.DoubleSide});
  const sole=new R.Capsule(.53,.27);
  const clearance=new R.Capsule(.43,.27);
  const down=new V(0,-1,0), base=line.routes.main.at(0).position[1]-.39;
  const sideOf=(t:RailVec)=>new V(...t).cross(UP).normalize();
  const point=(state:{position:RailVec;tangent:RailVec},offset:number)=>
    new V(...state.position).addScaledVector(sideOf(state.tangent),offset).addScaledVector(UP,serviceWalkY);
  const refs:{id:string;p:RailVec}[]=[];
  if(protectOtherTrack){
    const seen=new Set<string>();
    for(const r of routes)for(const e of r.edges){
      if(seen.has(e.id))continue;seen.add(e.id);
      for(let s=0;s<e.lengthM;s+=.25)refs.push({id:e.id,p:e.at(s).position});
      refs.push({id:e.id,p:e.at(e.lengthM).position});
    }
  }
  // Trim actual panels, not only their center point. The carriage is 2.40m
  // long and changes yaw on the diverging curve. A neighboring edge that
  // looks clear by its center can still run into the wagon end/corner.
  const sweeps:{x:number;y:number;z:number;fx:number;fz:number;xMin:number;xMax:number;zMin:number;zMax:number}[]=[];
  if(sweptShell){
    const seen=new Set<string>();
    for(const r of routes)for(const e of r.edges){
      if(seen.has(e.id))continue;seen.add(e.id);
      const n=Math.ceil(e.lengthM/.18);
      for(let i=0;i<=n;i++){
        const sample=e.at(e.lengthM*i/n),[x,y,z]=sample.position;
        const [fx,,fz]=sample.tangent,k=1/Math.hypot(fx,fz),nx=fx*k,nz=fz*k;
        const hx=Math.abs(nx)*1.37+Math.abs(nz)*.89,hz=Math.abs(nz)*1.37+Math.abs(nx)*.89;
        sweeps.push({x,y,z,fx:nx,fz:nz,xMin:x-hx,xMax:x+hx,zMin:z-hz,zMax:z+hz});
      }
    }
  }
  function separatedPanel(panel:T.Vector3[]){
    const xs=panel.map(p=>p.x),zs=panel.map(p=>p.z);
    const xmin=Math.min(...xs),xmax=Math.max(...xs),zmin=Math.min(...zs),zmax=Math.max(...zs);
    const ymin=Math.min(...panel.map(p=>p.y))-.10,ymax=Math.max(...panel.map(p=>p.y));
    const limits=(vs:number[],half:number)=>Math.min(...vs)>half||Math.max(...vs)<-half;
    const sides=panel.map((p,i)=>{
      const q=panel[(i+1)%panel.length],dx=q.x-p.x,dz=q.z-p.z,n=Math.hypot(dx,dz);
      return n>1e-7?[-dz/n,dx/n,p.x*(-dz/n)+p.z*(dx/n)]:[0,0,0];
    });
    return !sweeps.some(r=>{
      if(r.xMin>xmax||r.xMax<xmin||r.zMin>zmax||r.zMax<zmin||r.y+1.51<ymin||r.y+.13>ymax)return false;
      if(limits(panel.map(p=>(p.x-r.x)*r.fx+(p.z-r.z)*r.fz),1.37)||
        limits(panel.map(p=>(p.z-r.z)*r.fx-(p.x-r.x)*r.fz),.89))return false;
      for(const [nx,nz,pmin] of sides){
        const cap=Math.abs(nx*r.fx+nz*r.fz)*1.37+Math.abs(nz*r.fx-nx*r.fz)*.89;
        const d=r.x*nx+r.z*nz-pmin;
        const hi=Math.max(...panel.map(p=>p.x*nx+p.z*nz-pmin));
        const lo=Math.min(...panel.map(p=>p.x*nx+p.z*nz-pmin));
        if(d-cap>hi||d+cap<lo)return false;
      }
      return true;
    });
  }
  let skippedCrossings=0;
  const panelClear=(previous:{position:RailVec;tangent:RailVec},current:{position:RailVec;tangent:RailVec},off:number)=>
    separatedPanel([point(previous,off-.63),point(previous,off+.63),point(current,off+.63),point(current,off-.63)]);
  const clearTrack=(id:string,p:T.Vector3)=>!refs.some(r=>r.id!==id&&Math.abs(p.y-r.p[1])<.63&&
    (p.x-r.p[0])**2+(p.z-r.p[2])**2<1.19**2);
  for(const r of routes)for(const e of r.edges){
    if(painted.has(e.id)||omitEdge(e.id))continue;painted.add(e.id);
    const n=Math.ceil(e.lengthM/.34);
    for(const side of [-1,1]){
      const vertices:number[]=[],indices:number[]=[];
      for(let i=0;i<=n;i++){
        const p=e.at(e.lengthM*i/n);
        const a=point(p,side*serviceWalkOffset-.63),b=point(p,side*serviceWalkOffset+.63);
        if(protectOtherTrack)vertices.push(...a.toArray(),...b.toArray(),...a.clone().addScaledVector(UP,-.10).toArray(),
          ...b.clone().addScaledVector(UP,-.10).toArray());
        else vertices.push(...a.toArray(),...b.toArray());
        const mid=e.at(e.lengthM*(i-.5)/n),center=point(mid,side*serviceWalkOffset);
        const safe=keep(e.id,side,mid)&&(sweptShell?i>0&&panelClear(e.at(e.lengthM*(i-1)/n),p,side*serviceWalkOffset)
          :clearTrack(e.id,center));
        if(i&&safe){
          if(protectOtherTrack){
            const k=(i-1)*4;indices.push(k,k+1,k+4,k+1,k+5,k+4,k,k+4,k+2,k+2,k+4,k+6,
              k+1,k+3,k+5,k+3,k+7,k+5,k+2,k+6,k+3,k+3,k+6,k+7);
          }else{const k=(i-1)*2;indices.push(k,k+1,k+2,k+1,k+3,k+2);}
        }else if(i)skippedCrossings++;
        if(i%7===0&&safe){
          const column=point(p,side*serviceWalkOffset),height=column.y-base-(protectOtherTrack?.10:.006);
          const hitsRunningClearance=sweptShell&&protectOtherTrack&&sweeps.some(r=>r.y>=base-.12&&r.y+.16<column.y&&
            r.xMin<column.x+.17&&r.xMax>column.x-.17&&r.zMin<column.z+.17&&r.zMax>column.z-.17&&
            Math.abs((column.x-r.x)*r.fx+(column.z-r.z)*r.fz)<1.53&&
            Math.abs((column.z-r.z)*r.fx-(column.x-r.x)*r.fz)<1.06);
          if(height>0&&!hitsRunningClearance)add(0x394c55,[.30,height,.31],column.setY(base+height*.5));
        }
      }
      if(!indices.length)continue;
      const verts=new Float32Array(vertices);
      const shape=new T.BufferGeometry();
      shape.setAttribute("position",new T.BufferAttribute(verts,3));
      shape.setIndex(indices);shape.computeVertexNormals();
      scene.add(new T.Mesh(shape,floor));
      surfaces.add(world.createCollider(R.ColliderDesc.trimesh(verts,new Uint32Array(indices),R.TriMeshFlags.FIX_INTERNAL_EDGES)));
    }
  }
  function target(branch:RailBranch,s:number,side:1|-1){return point(line.routes[branch].at(s),side*serviceWalkOffset);}
  function landing(branch:RailBranch,s:number,side:1|-1,track?:FrameSample):Landing|null {
    const at=track?point(track,side*serviceWalkOffset):target(branch,s,side);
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
    return {at,s,side,branch,track};
  }
  function clearPath(l:Landing) {
    const track=railFrame(l.track??line.routes[l.branch].at(l.s));
    const from=new V(-.18,1.39,0).applyQuaternion(track.q).add(track.p);
    const to=l.at.clone().addScaledVector(UP,.89);
    return !world.castShape(from,I,to.sub(from),clearance,.02,1,true,undefined,undefined,
      undefined,undefined,solid);
  }
  return {target,landing,clearPath,surfaces,skippedCrossings};
}
