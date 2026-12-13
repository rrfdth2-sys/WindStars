// Lab/QA only. Do not import this module from a runtime or any content pack.
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import type { Physics } from "../src/physics";

export function probe(
  root: T.Object3D,
  phys: Physics,
  id: string,
  at: [number, number, number],
  yawDegrees: number,
  options: { lift: number; offset?: number; side: number; reach?: number },
) {
  const yaw=T.MathUtils.degToRad(yawDegrees), axis=new T.Vector3(0,1,0),
    from=new T.Vector3(options.offset??0,options.lift,options.side*1.85).applyAxisAngle(axis,yaw).add(new T.Vector3(...at)),
    direction=new T.Vector3(0,0,-options.side).applyAxisAngle(axis,yaw),
    reach=options.reach??3.7;
  const wanted=T.InstancedMesh;
  const meshes: T.InstancedMesh[]=[];
  root.traverse(o=>{if(o instanceof wanted&&o.name.includes(id+"/"))meshes.push(o);});
  const r=new T.Raycaster(from,direction,0,reach);
  const visual=r.intersectObjects(meshes,false)[0]?.distance??reach;
  const physics=phys.ray(from,direction,reach);
  return { visual,physics,error:physics-visual,rayOrigin:from.toArray(), meshes:meshes.length };
}

export function realTrianglePilot(
  root:T.Object3D,phys:Physics,id:string,
) {
  const verts:number[]=[], indexes:number[]=[], m=new T.Matrix4(), p=new T.Vector3();
  const box=new T.Box3();
  root.updateMatrixWorld(true);
  let accepted=0;
  root.traverse(o=>{
    if(!(o instanceof T.InstancedMesh)||!o.name.includes(id+"/"))return;
    const pos=o.geometry.getAttribute("position"),ids=o.geometry.index;
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,m);
      m.premultiply(o.matrixWorld);
      const base=verts.length/3;
      for(let k=0;k<pos.count;k++){
        p.fromBufferAttribute(pos,k).applyMatrix4(m);
        verts.push(...p.toArray()); box.expandByPoint(p);
      }
      const amount=ids?.count??pos.count;
      for(let k=0;k<amount;k+=3){
        const [a,b,c]=[0,1,2].map(j=>base+(ids?ids.getX(k+j):k+j));
        const A=new T.Vector3().fromArray(verts,a*3),B=new T.Vector3().fromArray(verts,b*3),C=new T.Vector3().fromArray(verts,c*3);
        if(B.sub(A).cross(C.sub(A)).lengthSq()<=1e-15)continue;
        indexes.push(a,b,c);accepted++;
      }
    }
  });
  if(!accepted||accepted>2500)throw Error("prototype outside static triangle budget");
  const collider=phys.world.createCollider(R.ColliderDesc.trimesh(new Float32Array(verts),new Uint32Array(indexes)));
  phys.noAutoClimb.add(collider.handle);
  phys.world.updateSceneQueries();
  return {collider,triangles:accepted,box};
}
