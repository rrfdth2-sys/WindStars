import * as T from "three";
import type {RailLine,RailVec} from "./rail-line";
const V=T.Vector3,UP=new V(0,1,0);
export type FrameSample={position:RailVec;tangent:RailVec;bankRad?:number};

// Rotate the cross-section about the sampled tangent, never about world Y.
// The two rail heads, sleepers, car and seated actor share this exact frame.
export function railFrame({position,tangent,bankRad=0}:FrameSample){
  const p=new V(...position),f=new V(...tangent);
  const r=f.clone().cross(UP).normalize().applyAxisAngle(f,bankRad);
  const u=r.clone().cross(f);
  const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(f,u,r));
  return {p,f,u,right:r,q,bankRad};
}
export const railSteels=Object.freeze([
  {y:.121,width:.105,height:.024,color:0x516b74},
  {y:.154,width:.038,height:.062,color:0x718992},
  {y:.19,width:.077,height:.032,color:0xc1d4d3},
]);

export const wheelRadiusM=.16,railHeadTopM=.206,wheelCenterM=railHeadTopM+wheelRadiusM;
export const bogieOffsets=[-.78,.78] as const;
export type CameraMesh={vertices:Float32Array;indices:Uint32Array};

export function mountRailCut(line:RailLine,view:T.Group,withCollision=false, extras:RailLine["routes"]["main"][]=[]):CameraMesh[]{
  const meshes:CameraMesh[]=[];
  const marks:RailVec[]=[];
  const unique=new Set<string>();
  for(const route of [...Object.values(line.routes),...extras])for(const e of route.edges){
    if(unique.has(e.id))continue;
    unique.add(e.id);
    for(let s=0;s<e.lengthM;s+=1)marks.push(e.at(s).position);
    marks.push(e.at(e.lengthM).position);
  }
  const near=(x:number,z:number)=>Math.sqrt(marks.reduce((d,p)=>Math.min(d,(x-p[0])**2+(z-p[2])**2),Infinity));
  const base=line.routes.main.at(0).position[1]-.39;
  const yardY=(x:number,z:number)=>{
    const edge=T.MathUtils.smoothstep(near(x,z),5.8,13);
    const ridge=Math.sin(.19*x+.11*z)*Math.cos(.15*z-.08*x);
    return base+edge*(.70+1.45*ridge+1.05*Math.sin(z*.11)*Math.sin(x*.12));
  };
  const x0=extras.length?Math.min(-18,Math.floor(Math.min(...marks.map(a=>a[0]))-8)):-18;
  const pos:number[]=[],colors:number[]=[],idx:number[]=[],nx=Math.max(47,extras.length?Math.ceil((Math.max(...marks.map(a=>a[0]))+13-x0)/2):47),nz=36,color=new T.Color();
  for(let ix=0;ix<=nx;ix++)for(let iz=0;iz<=nz;iz++){
    const x=x0+ix*2,z=-22+iz*2,y=yardY(x,z);
    pos.push(x,y,z);
    const gravel=.5+.5*Math.sin(x*.81+z*.38)*Math.cos(z*.57-x*.46);
    color.set(0x414e53).lerp(new T.Color(0x626760),gravel*.47+Math.min(.25,Math.max(0,y-base)/12));
    colors.push(color.r,color.g,color.b);
    if(ix<nx&&iz<nz){
      const k=ix*(nz+1)+iz;idx.push(k,k+1,k+nz+1,k+nz+1,k+1,k+nz+2);
    }
  }
  const terrain=new T.BufferGeometry();
  terrain.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  terrain.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  terrain.setIndex(idx);terrain.computeVertexNormals();
  view.add(new T.Mesh(terrain,new T.MeshLambertMaterial({vertexColors:true,flatShading:true})));
  if(withCollision)meshes.push({vertices:new Float32Array(pos),indices:new Uint32Array(idx)});
  const outcrops:{p:T.Vector3;scale:T.Vector3;angle:number}[]=[];
  for(let i=0;i<90;i++){
    const x=-12+(i*29.86)%82,z=-18+(i*17.63)%63;
    const d=near(x,z);
    if(d<8.2||d>24)continue;
    const w=.58+(i*7.37)%2.4,h=.38+(i*2.37)%1.62;
    outcrops.push({p:new V(x,yardY(x,z)+h*.24,z),scale:new V(w,h,w*.70),angle:(i*5.79)%6.28});
  }
  const rock=new T.DodecahedronGeometry(1,0);
  const rocks=new T.InstancedMesh(rock,new T.MeshLambertMaterial({color:0x657479,flatShading:true}),outcrops.length);
  const mx=new T.Matrix4();
  for(const [i,v] of outcrops.entries()){
    const q=new T.Quaternion().setFromAxisAngle(UP,v.angle);
    rocks.setMatrixAt(i,mx.compose(v.p,q,v.scale));
    if(withCollision){
      const attr=rock.getAttribute("position"),verts=[],indices:number[]=[];
      const v=new V();
      for(let k=0;k<attr.count;k++){
        verts.push(...v.fromBufferAttribute(attr,k).applyMatrix4(mx).toArray());indices.push(k);
      }
      meshes.push({vertices:new Float32Array(verts),indices:new Uint32Array(indices)});
    }
  }
  rocks.computeBoundingSphere();view.add(rocks);
  return meshes;
}
