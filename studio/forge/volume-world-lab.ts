// Imported only by the exact development trial flag in main.ts.
import * as T from "three";
import type { Physics } from "../../src/physics";
import type { WorldCore } from "../../src/world/world";
import { mesh } from "../../src/art";
import fixture from "../examples/mountain-volume-columns-lab.json";
import {compileVolumeColumns,volumeColumnMesh,type VolumeContract} from "./volume-columns";

const prefix = "windstars.trial.p3-closed-columns.v1:";
export function volumeLabStorage(base: Storage): Storage {
  const keys=()=>Array.from({length:base.length},(_,i)=>base.key(i))
    .filter((k):k is string=>!!k&&k.startsWith(prefix));
  return {
    get length(){return keys().length;},
    key(i){return keys()[i]?.slice(prefix.length)??null;},
    getItem(k){return base.getItem(prefix+k);},
    setItem(k,v){base.setItem(prefix+k,v);},
    removeItem(k){base.removeItem(prefix+k);},
    clear(){for(const k of keys())base.removeItem(k);},
  };
}
export function installVolumeWorldLab(scene:T.Scene,phys:Physics,world:WorldCore){
  const compiled=compileVolumeColumns(fixture as VolumeContract);
  const {vertices,indices}=volumeColumnMesh(compiled.faces);
  const regions=[{id:"p3-generated-upper",title:"封闭叠洞 · 上层",layer:"L-1" as const},
    {id:"p3-generated-lower",title:"封闭叠洞 · 下层",layer:"L-2" as const}];
  if(compiled.columns.some(c=>c.intervals.some(row=>!regions.some(r=>r.id===row.id&&r.layer===row.layer))))
    throw Error("隔离叠洞区域定义不一致");
  world.registerVolumeWorldLab(regions,p=>{
    const c=compiled.lookup(p.x,p.y,p.z)??compiled.lookup(p.x,p.y+.001,p.z);
    return c?regions.find(r=>r.id===c.id&&r.layer===c.layer)??null:null;
  });
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  // The development trial needs a stable identifiable draw. Keep only this
  // isolated subtree out of the static world batching pass.
  const root=new T.Group();
  root.name="trial/p3-closed-column-world";
  root.userData.dynamic=true;
  scene.add(root);
  const shell=mesh(root,geometry,0x6f6865);
  shell.name="trial/p3-closed-column-shell";
  phys.shell(vertices,indices,0);
  phys.world.updateSceneQueries();
}
