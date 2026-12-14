import R from "@dimforge/rapier3d-compat";
import * as THREE from 'three';
export const fixtureThree = THREE;
export const fixtureRay = (origin:THREE.Vector3,direction:THREE.Vector3)=>new R.Ray(origin,direction);
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
type Result={name:string; worldOccluded:number; samples:number; meshHit:number; exceeded:number; maxError:number; center:number[]; dimensions:number[]; tris:number};
const names=['bridge','ladder','pier','stairs','woodbridge'];
export async function inspectCandidates(name:string, origin:{x:number;y:number;z:number},yaw=0){
 if(!Number.isFinite(yaw))throw Error('unsupported fixture orientation');
 if(!names.includes(name)) throw Error('candidate not allowed');
 const d=(window as any).debug, {scene,phys}=d, {x,y,z}=origin;
 const source=await new GLTFLoader().loadAsync('/__e10b_bridging/bridging-'+name+'.glb');
 source.scene.position.set(x,y,z); source.scene.rotation.y=yaw; scene.add(source.scene); source.scene.updateMatrixWorld(true);
 const mesh=source.scene.getObjectByProperty('isMesh',true) as THREE.Mesh;
 if(!mesh?.geometry) throw Error('missing rendered mesh');
 const a=mesh.geometry.attributes.position, v:number[]=[], faces:number[]=[];
 for(let i=0;i<a.count;i++) v.push(...new THREE.Vector3().fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld).toArray());
 if(!mesh.geometry.index) throw Error('missing real indexed mesh');
 for(let i=0;i<mesh.geometry.index.count;i++) faces.push(mesh.geometry.index.getX(i));
 const lo=new THREE.Box3().setFromObject(mesh), size=lo.getSize(new THREE.Vector3());
 const material=mesh.material as THREE.MeshStandardMaterial;
 if(!material.map?.image) throw Error('expected decoded adapted color map');
 material.side=THREE.DoubleSide;
 let mounted:any;
 function compare(){
  const raycaster=new THREE.Raycaster(), dir=new THREE.Vector3(0,-1,0);
  const stats:Result={name,worldOccluded:0,samples:0,meshHit:0,exceeded:0,maxError:0,center:[],dimensions:size.toArray(),tris:faces.length/3};
  const before=new Set(); phys.world.forEachCollider((c:any)=>before.add(c.handle));
  const previous=phys.world.colliders.len(); phys.shell(v,faces,0); phys.world.updateSceneQueries();
  phys.world.forEachCollider((c:any)=>{if(!before.has(c.handle))mounted=c;}); if(!mounted) throw Error("fixed collider not tracked");
  if(phys.world.colliders.len()!==previous+1) throw Error('missing fixed candidate collider');
  for(let ix=1;ix<=11;ix++)for(let iz=1;iz<=15;iz++){
   const a=new THREE.Vector3(lo.min.x+size.x*ix/12,lo.max.y+1.5,lo.min.z+size.z*iz/16);
   raycaster.set(a,dir);
   const first=raycaster.intersectObject(mesh,false)[0];
   const hit=phys.world.castRay(new R.Ray(a,dir),6.4,true,undefined,undefined,undefined,undefined,(c:any)=>c.handle===mounted.handle)?.timeOfImpact ?? 6.4; if(phys.ray(a,dir,6.4)<hit-.003) stats.worldOccluded++;
   if(first){stats.meshHit++; const error=Math.abs(first.distance-hit);stats.maxError=Math.max(stats.maxError,error); if(error>.003)stats.exceeded++;}
   if(ix===6) stats.center.push(first?+(first.point.y-y).toFixed(4):null as any);
   stats.samples++;
  }
  return stats;
 }
 const result=compare();
 return {result,colliderHandle:mounted.handle,cleanup:()=>{scene.remove(source.scene);phys.world.removeCollider(mounted,true);phys.world.updateSceneQueries();}};
}
