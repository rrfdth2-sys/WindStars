import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import { initPhysics, Physics } from "../src/physics";
import { excavation } from "../src/cartography/excavation";
import { cellAt, underground } from "../src/cartography/cells";
import { layout, validate } from "../src/cartography/layout";

// The real production layout parser, metre occupancy, triangulator,
// and Physics.shell implementation all run in an empty dev-only origin.
// No player controller, travel/save logic or formal map is touched here.
export async function probe(precise: unknown) {
  await initPhysics();
  let rejected="";
  try { validate(precise); } catch(e) { rejected=(e as Error).message; }
  const scene = new T.Scene();
  const phys = new Physics();
  const before=new Set<number>();
  phys.world.forEachCollider(c=>before.add(c.handle));
  excavation(scene,phys);
  const shell:number[]=[];
  phys.world.forEachCollider(c=>{if(!before.has(c.handle))shell.push(c.handle);});
  phys.world.updateSceneQueries();
  const rock=scene.getObjectByName("network/rock") as T.Mesh<T.BufferGeometry,T.Material>;
  rock.material.side=T.DoubleSide;
  const cast=(x:number,y:number,z:number,n:number)=>{
    const d={x:0,y:n,z:0}, o={x,y,z};
    const ray=new R.Ray(o,d);
    const phy=phys.world.castRay(ray,24,true,undefined,undefined,undefined,undefined,c=>shell.includes(c.handle));
    const rdr=new T.Raycaster(new T.Vector3(x,y,z),new T.Vector3(0,n,0),0,24);
    const vis=rdr.intersectObject(rock,false)[0];
    return {physics:phy?y+n*phy.timeOfImpact:null,visual:vis?vis.point.y:null};
  };
  const areas=[];
  const xs=Array.from({length:6},(_,i)=>-136.5+i);
  const zs=Array.from({length:4},(_,i)=>-17.5+i);
  for(const x of xs)for(const z of zs){
    const owner=cellAt(x,z)?.id??null;
    areas.push({x,z,owner,
      labels:{upper:underground({x,y:6.5,z})?.id??null,lower:underground({x,y:-6.5,z})?.id??null},
      hits:{upperFloor:cast(x,6.5,z,-1),upperCeiling:cast(x,6.5,z,1),
            lowerFloor:cast(x,-4.8,z,-1),lowerCeiling:cast(x,-4.8,z,1)}});
  }
  const boundaries=[];
  for(let z=-24;z<=-8;z++){
    const x=-133.5, eps=.002;
    const q=(zz:number)=>{
      const cell=cellAt(x,zz);
      return cell && {z:zz,owner:cell.id,...cast(x,cell.floor(x,zz)+1.25,zz,-1)};
    };
    boundaries.push({z,before:q(z-eps),after:q(z+eps)});
  }
  return {rejected,boundaries,inputIds:layout.features.map(f=>f.id),shellColliderCount:shell.length,
    shellTriangles:(rock.geometry.index?.count??0)/3,areas};
}
