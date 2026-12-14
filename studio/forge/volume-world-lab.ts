// Imported only by the exact development trial flag in main.ts.
import * as T from "three";
import type { Physics } from "../../src/physics";
import type { WorldCore } from "../../src/world/world";
import { mesh } from "../../src/art";
import {hash} from "../../src/core/protocol";
import {compileContinuousTrialColumns} from "./volume-continuous";
import {volumeColumnMesh} from "./volume-columns";
import {approveVolumeWorldTrial,volumeAuthoringKey,volumeStoragePrefix} from "./volume-authoring";

export async function approveVolumeWorldGeometry(raw:string|null){
  let data:unknown;
  if(raw!==null){
    if(raw.length>34_000||new TextEncoder().encode(raw).length>34_000)throw Error("P3_AUTHORED_SIZE");
    try{data=JSON.parse(raw);}catch{throw Error("P3_AUTHORED_JSON");}
  }
  if(data&&typeof data==="object"&&"schema" in data&&data.schema==="windstars.lab.cave-world-planar.1"){
    if(Object.keys(data).sort().join(",")!=="columns,profile,purpose,schema"||
       !("purpose" in data)||data.purpose!=="isolated-dry-lab"||
       !("columns" in data)||!("profile" in data))throw Error("P3_PLANAR_ENVELOPE");
    const q=await compileContinuousTrialColumns(JSON.stringify(data.columns),JSON.stringify(data.profile));
    return {regions:q.regions,lookup:q.lookup,vertices:q.positions,indices:q.indices,
      stamp:"planar-"+await hash(JSON.stringify([q.flatStamp,q.positions,q.indices]))};
  }
  const {contract,regions,stamp}=await approveVolumeWorldTrial(raw);
  return {regions,stamp,lookup:contract.lookup,...volumeColumnMesh(contract.faces)};
}

export async function prepareVolumeWorldLab(source:Storage){
  const raw=source.getItem(volumeAuthoringKey);
  const {lookup,regions,stamp,vertices,indices}=await approveVolumeWorldGeometry(raw);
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
    removeItem(k){unchanged();source.removeItem(prefix+k);},
    clear(){unchanged();for(const k of keys())source.removeItem(k);},
  };
  return {storage,install(scene:T.Scene,phys:Physics,world:WorldCore){
    unchanged();
    world.registerVolumeWorldLab(regions,p=>{
      const c=lookup(p.x,p.y,p.z)??lookup(p.x,p.y+.001,p.z);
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
