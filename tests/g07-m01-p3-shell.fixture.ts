import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import { initPhysics, Physics } from "../src/physics";
import { compileContinuousTrialColumns } from "../studio/forge/volume-continuous";

export async function replay(columnRaw:string, cornerRaw:string){
  await initPhysics();
  const q=await compileContinuousTrialColumns(columnRaw,cornerRaw);
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(q.positions,3));
  g.setIndex(q.indices);
  g.computeVertexNormals();
  const stone=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));
  const phys=new Physics();
  const old=new Set<number>();
  phys.world.forEachCollider(c=>old.add(c.handle));
  phys.shell(q.positions,q.indices,0);
  const handles:number[]=[];
  phys.world.forEachCollider(c=>{if(!old.has(c.handle))handles.push(c.handle);});
  phys.world.updateSceneQueries();
  const cast=(x:number,y:number,z:number,n:number)=>{
    const d={x:0,y:n,z:0};
    const hit=phys.world.castRay(new R.Ray({x,y,z},d),12,true,undefined,undefined,undefined,undefined,c=>handles.includes(c.handle));
    const vis=new T.Raycaster(new T.Vector3(x,y,z),new T.Vector3(0,n,0),0,12).intersectObject(stone)[0];
    return {physics:hit?y+n*hit.timeOfImpact:null,mesh:vis?.point.y??null};
  };
  const rayGaps=[];
  // The stepped spacing includes near-edge samples on all four sides; exact
  // minimum across linear planes is independently derived from all shared corners.
  for(const x of [112.002,112.5,113.5,114.5,115.5,116.5,117.5,117.998])
    for(const z of [153.002,153.5,154.5,155.5,156.5,156.998]){
      const upper=cast(x,-4,z,-1), lower=cast(x,-15,z,1);
      rayGaps.push({x,z,upper,lower});
    }
  const walks=[];
  for(const opt of [{x:115,z:153.65,d:[0,2.1],key:"upper", goal:156.34},{x:112.65,z:155,d:[2.1,0],key:"lower",goal:117.34}]){
    const y=opt.key==="upper"?-4:-15;
    const row=q.lookup(opt.x,y,opt.z)!;
    const p=new T.Vector3(opt.x,row.floor+.02,opt.z);
    phys.warp(p);
    let ticks=0,lostSupport=0,escaped=0;
    for(;ticks<180&&(opt.key==="upper"?p.z:p.x)<opt.goal;ticks++){
       phys.move(p,new T.Vector3(opt.d[0],-.2,opt.d[1]),ticks/60);
       if(!phys.grounded)lostSupport++;
       if(q.lookup(p.x,p.y,p.z)?.id!==row.id)escaped++;
    }
    walks.push({key:opt.key,ticks,lostSupport,escaped,final:p.toArray(),ground:phys.grounded});
  }
  return {rayGaps,walks,shellColliderCount:handles.length,triangles:q.indices.length/3};
}
