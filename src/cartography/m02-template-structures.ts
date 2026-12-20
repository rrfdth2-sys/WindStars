// Mount the actual Forge floor faces. A wet beam never becomes a soil wall.
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import type {Physics} from "../physics";
import type {RailVec} from "./rail-line";
import type {WorldRailPlatform,WorldRailInfrastructure} from "./m02-world-ride";
import {mountM02Earthwork,type EarthRow,type EarthStrip} from "./m02-earthwork-mount";
import type {Stair} from "../../studio/forge/m02-terrain-docks";
import type {WorldPoint} from "../../studio/forge/m02-earthwork";

type Foot={id:string;sM:number;field:readonly {deck:WorldPoint;foot:WorldPoint}[]};
type Shore={rows:readonly EarthRow[];span:readonly [number,number];beamDepthM:number;abutments:readonly Foot[];submergedPiers:boolean};
const spanMeshes=new Set<string>();
export const mountedTemplateBridges=()=>spanMeshes.size;

function sharedMesh(scene:T.Scene|T.Group,phys:Physics,id:string,v:number[],f:number[],color:number){
 if(!v.length||!f.length)throw Error("M02 missing visible and physical structure "+id);
 const geometry=new T.BufferGeometry();geometry.setAttribute("position",new T.Float32BufferAttribute(v,3));geometry.setIndex(f);geometry.computeVertexNormals();
 const m=new T.Mesh(geometry,new T.MeshLambertMaterial({color,side:T.DoubleSide}));m.name=id;scene.add(m);
 return phys.world.createCollider(R.ColliderDesc.trimesh(new Float32Array(v),new Uint32Array(f),R.TriMeshFlags.FIX_INTERNAL_EDGES));
}

function slice(rows:readonly EarthRow[],length:number,start:number,end:number){
 const u=(i:number)=>(rows.length-1)*i/length;
 const section=(s:number)=>{
  const q=u(s),i=Math.min(rows.length-2,Math.floor(q)),t=q-i,a=rows[i],b=rows[i+1],g=(x:number,y:number)=>x+t*(y-x);
  const interpolate=(a:RailVec,b:RailVec)=>[g(a[0],b[0]),g(a[1],b[1]),g(a[2],b[2])] as const;
  return {left:interpolate(a.left,b.left),right:interpolate(a.right,b.right),leftGroundY:g(a.leftGroundY,b.leftGroundY),rightGroundY:g(a.rightGroundY,b.rightGroundY)};
 };
 const a=Math.floor(u(start))+1,b=Math.ceil(u(end));
 return [section(start),...rows.slice(a,b),section(end)];
}

export function mountClosedBeam(scene:T.Scene|T.Group,phys:Physics,id:string,rows:readonly EarthRow[],depth:number){
 const vertices:number[]=[],faces:number[]=[];
 if(!Number.isFinite(depth)||depth<.18||depth>.75)throw Error("M02 invalid supported beam depth");
 for(const [i,{left,right}] of rows.entries()){
  vertices.push(...left,...right,left[0],left[1]-depth,left[2],right[0],right[1]-depth,right[2]);
  if(i){
   const a=4*(i-1),b=4*i;
   faces.push(a,a+1,b,a+1,b+1,b, a+2,b+2,a+3,a+3,b+2,b+3,
     a,b,a+2,a+2,b,b+2,a+1,a+3,b+1,a+3,b+3,b+1);
  }
 }
 const j=4*(rows.length-1);
 faces.push(0,2,1,1,2,3,j,j+1,j+2,j+1,j+3,j+2);
 return sharedMesh(scene,phys,id,vertices,faces,0x665f56);
}

function mountStairs(scene:T.Scene,phys:Physics,stair:Stair){
 if(stair.steps.length<1||stair.steps.length>40)throw Error("M02 invalid dry-stair footprint "+stair.id);
 const v:number[]=[],f:number[]=[];
 for(let i=0;i<stair.steps.length;i++){
  const [A,B]=stair.steps[i],n=v.length/3;
  if(i&&Math.abs(A.left[1]-stair.steps[i-1][1].left[1])>.176)throw Error("M02 too-tall stair "+stair.id);
  const low=(p:RailVec,y:number)=>[p[0],Math.min(p[1]-.034,y-.024),p[2]];
  v.push(...A.left,...A.right,...B.left,...B.right,
    ...low(A.left,A.leftGroundY),...low(A.right,A.rightGroundY),...low(B.left,B.leftGroundY),...low(B.right,B.rightGroundY));
  f.push(n,n+1,n+2,n+1,n+3,n+2, n,n+2,n+4,n+2,n+6,n+4, n+1,n+5,n+3,n+3,n+5,n+7);
  if(i>0){
    // One wall per rise only, no overlapping interior collision partitions.
    const prev=n-8;
    if(A.left[1]>stair.steps[i-1][1].left[1])f.push(prev+2,n,n+1,prev+2,n+1,prev+3);
    else f.push(n,prev+2,prev+3,n,prev+3,n+1);
  }else f.push(n,n+4,n+1,n+1,n+4,n+5);
  if(i===stair.steps.length-1)f.push(n+2,n+3,n+6,n+3,n+7,n+6);
 }
 return sharedMesh(scene,phys,stair.id,v,f,0x7b7363);
}

export function mountEngineeringStructures(scene:T.Scene,phys:Physics,
 o:{strips:readonly EarthStrip[];docks:readonly WorldRailPlatform[];stairs:readonly Stair[];
  hillsideRows?:readonly EarthRow[];shore?:Shore;lengthM:number;seamsM:readonly number[]}):WorldRailInfrastructure {
 const {docks,stairs,shore,lengthM}=o;
 const strips:EarthStrip[]=[...o.strips],sealed=new Set<R.Collider>();
 if(shore){
  const {span:[a,b],rows,beamDepthM,abutments,submergedPiers}=shore;
  if(submergedPiers!==false||abutments.length!==2||
    Math.abs(abutments[0].sM-a)>1e-7||Math.abs(abutments[1].sM-b)>1e-7||!(0<a&&a<b&&b<lengthM))
   throw Error("M02 double dry-end footing or exposed span missing");
  strips.push({id:"m02.template.dry-south-bank",kind:"formation",rows:slice(rows,lengthM,0,a)},
    {id:"m02.template.dry-north-bank",kind:"formation",rows:slice(rows,lengthM,b,lengthM)});
  for(const foot of abutments){
   if(foot.field.length!==9)throw Error("M02 unsupported abutment "+foot.id);
   const rows:EarthRow[]=[0,3,6].map(j=>({
    left:foot.field[j].deck,right:foot.field[j+2].deck,leftGroundY:foot.field[j].foot[1],rightGroundY:foot.field[j+2].foot[1]}));
   strips.push({id:foot.id,kind:"formation",rows});
  }
  const id="m02.template.open-span";
  sealed.add(mountClosedBeam(scene,phys,id,slice(rows,lengthM,a,b),beamDepthM));spanMeshes.add(id);
 }else{
  if(!o.hillsideRows?.length)throw Error("M02 surveyed retaining foundation missing");
  strips.push({id:"m02.template.hillside-retaining",kind:"formation",rows:o.hillsideRows});
 }
 const i=mountM02Earthwork(scene,phys,strips,docks);
 for(const c of i.supports??[])sealed.add(c);
 for(const s of stairs)sealed.add(mountStairs(scene,phys,s));
 phys.world.updateSceneQueries();
 return {...i,supports:sealed,templateRailSeams:o.seamsM};
}
