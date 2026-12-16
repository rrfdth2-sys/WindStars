import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import type {Physics} from "../physics";
import type {RailVec} from "./rail-line";
import type {WorldRailInfrastructure,WorldRailPlatform} from "./m02-world-ride";
export type EarthRow={left:RailVec;right:RailVec;leftGroundY:number;rightGroundY:number};
export type EarthStrip={id:string;stopId?:string;kind:"formation"|"platform"|"approach";rows:readonly EarthRow[]};
const palette={formation:0x655e51,platform:0x775e45,approach:0x8a775b};
const V=T.Vector3;
export function mountM02Earthwork(scene:T.Scene,phys:Physics,strips:readonly EarthStrip[],
 platforms:readonly WorldRailPlatform[],closedApproachOnly=false):WorldRailInfrastructure{
 if(!strips.some(s=>s.kind==="formation")||!strips.length||strips.length>18||(closedApproachOnly?platforms.length!==0||strips.some(s=>s.kind!=="formation"):platforms.length<2||platforms.length>12))
   throw Error("M02 requires actually surveyed formation and both platforms");
 const root=new T.Group();root.name="m02.workshop.surveyed-earthwork";
 const floors=new Map<string,Set<R.Collider>>(),all=new Set<R.Collider>(),seen=new Set<string>();
 const sold=(name:string,pos:number[],idx:number[],color:number)=>{
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setIndex(idx);
  g.computeVertexNormals();
  const m=new T.Mesh(g,new T.MeshLambertMaterial({color,side:T.DoubleSide}));m.name=name;root.add(m);
  const c=phys.world.createCollider(R.ColliderDesc.trimesh(new Float32Array(pos),new Uint32Array(idx),R.TriMeshFlags.FIX_INTERNAL_EDGES));
  all.add(c);return c;
 };
 for(const s of strips){
  if(seen.has(s.id)||!(s.kind in palette)||s.rows.length<2||s.rows.length>900||
    s.kind==="platform"&&!platforms.some(p=>p.id===s.stopId))throw Error("M02 malformed construction strip");
  seen.add(s.id);
  const top:number[]=[],faces:number[]=[],side:number[]=[],walls:number[]=[];
  for(const [i,r] of s.rows.entries()){
   const valid=(p:RailVec,y:number)=>p.length===3&&p.every(Number.isFinite)&&Number.isFinite(y)&&p[1]-y>=-.2&&p[1]-y<6.8;
   if(!valid(r.left,r.leftGroundY)||!valid(r.right,r.rightGroundY)||new V(...r.left).distanceTo(new V(...r.right))<.5)
    throw Error("M02 unsupported or invalid ground survey "+s.id);
   top.push(...r.left,...r.right);
   side.push(...r.left,...r.right,r.left[0],Math.min(r.left[1]-.06,r.leftGroundY-.024),r.left[2],
     r.right[0],Math.min(r.right[1]-.06,r.rightGroundY-.024),r.right[2]);
   if(i){
    const j=2*(i-1),k=4*(i-1);
    const w=(a:number,b:number,c:number)=>
      (top[3*b+2]-top[3*a+2])*(top[3*c]-top[3*a])-(top[3*b]-top[3*a])*(top[3*c+2]-top[3*a+2]);
    if(w(j,j+1,j+2)<1e-5||w(j+1,j+3,j+2)<1e-5)
      throw Error("M02 footprint has a folded or degenerate walk surface: "+s.id+" row "+i);
    faces.push(j,j+1,j+2,j+1,j+3,j+2);
    walls.push(k,k+4,k+2,k+2,k+4,k+6,k+1,k+3,k+5,k+3,k+7,k+5);
   }
  }
  const end=4*(s.rows.length-1);
  walls.push(0,2,1,1,2,3,end,end+1,end+2,end+1,end+3,end+2);
  const f=sold(s.id+".top",top,faces,palette[s.kind]);
  sold(s.id+".founded",side,walls,s.kind==="formation"?0x675f55:0x696050);
  if(s.kind==="platform"&&s.stopId){
    const set=floors.get(s.stopId)??new Set<R.Collider>();set.add(f);floors.set(s.stopId,set);
  }
 }
 for(const p of platforms)if(!floors.get(p.id)?.size)throw Error("M02 platform mesh missing for "+p.id);
 scene.add(root);phys.world.updateSceneQueries();
 return {platforms,floors,supports:all};
}
