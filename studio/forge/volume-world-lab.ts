// Imported only by the exact development trial flag in main.ts.
import * as T from "three";
import type { Physics } from "../../src/physics";
import type { WorldCore } from "../../src/world/world";
import { mesh } from "../../src/art";
import {volumeColumnMesh} from "./volume-columns";
import {approveVolumeWorldTrial,volumeAuthoringKey,volumeStoragePrefix} from "./volume-authoring";

export async function prepareVolumeWorldLab(source:Storage){
  const raw=source.getItem(volumeAuthoringKey);
  const {contract,regions,stamp}=await approveVolumeWorldTrial(raw);
  function unchanged(){
    if(source.getItem(volumeAuthoringKey)!==raw)throw Error("P3_AUTHORED_MUTATED");
  }
  unchanged();
  const prefix=volumeStoragePrefix+stamp+":";
  const keys=()=>Array.from({length:source.length},(_,i)=>source.key(i))
    .filter((k):k is string=>!!k&&k.startsWith(prefix));
  const storage:Storage={
    get length(){return keys().length;},
    key(i){return keys()[i]?.slice(prefix.length)??null;},
    getItem(k){unchanged();return source.getItem(prefix+k);},
    setItem(k,v){unchanged();source.setItem(prefix+k,v);},
    removeItem(k){source.removeItem(prefix+k);},
    clear(){for(const k of keys())source.removeItem(k);},
  };
  const {vertices,indices}=volumeColumnMesh(contract.faces);
  return {storage,install(scene:T.Scene,phys:Physics,world:WorldCore){
    unchanged();
    world.registerVolumeWorldLab(regions,p=>{
      const c=contract.lookup(p.x,p.y,p.z)??contract.lookup(p.x,p.y+.001,p.z);
      return c?regions.find(r=>r.id===c.id&&r.layer===c.layer)??null:null;
    });
    const geometry=new T.BufferGeometry();
    geometry.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
    geometry.setIndex(indices);geometry.computeVertexNormals();
    const root=new T.Group();
    root.name="trial/p3-closed-column-world";
    root.userData.dynamic=true;
    scene.add(root);
    mesh(root,geometry,0x6f6865).name="trial/p3-closed-column-shell";
    phys.shell(vertices,indices,0);
    phys.world.updateSceneQueries();
  }};
}
