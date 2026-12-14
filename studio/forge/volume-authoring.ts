import {compileVolumeColumns,type VolumeContract} from "./volume-columns";
import {hash} from "../../src/core/protocol";

export const volumeAuthoringKey="windstars.trial.p3-closed-columns.v1:contract";
export const volumeStoragePrefix="windstars.trial.p3-closed-columns.v1:";
const maxBytes=14_000;
function shape(value:unknown,keys:string[]):value is Record<string,unknown>{
  return !!value&&typeof value==="object"&&!Array.isArray(value)&&
    Object.keys(value).sort().join(",")===keys.slice().sort().join(",");
}
const number=(x:unknown):x is number=>typeof x==="number"&&Number.isFinite(x);
export async function approveVolumeWorldTrial(raw:string|null){
  if(raw===null)throw Error("P3_AUTHORED_MISSING");
  if(raw.length>maxBytes||new TextEncoder().encode(raw).length>maxBytes)throw Error("P3_AUTHORED_SIZE");
  let v:unknown;
  try{v=JSON.parse(raw);}catch{throw Error("P3_AUTHORED_JSON");}
  if(!shape(v,["schema","purpose","cells"])||v.schema!=="windstars.lab.cave-columns.1"||v.purpose!=="isolated-dry-lab"||
     !Array.isArray(v.cells)||v.cells.length<2||v.cells.length>56)throw Error("P3_AUTHORED_CONTRACT");
  const ids=new Map<string,"L-1"|"L-2">();
  for(const c of v.cells){
    if(!shape(c,["x","z","intervals"])||!number(c.x)||!number(c.z)||
       !Number.isInteger(c.x)||!Number.isInteger(c.z)||c.x<112||c.x>=119||c.z<151||c.z>=159||
       !Array.isArray(c.intervals)||c.intervals.length<1||c.intervals.length>4)
      throw Error("P3_AUTHORED_WORLD_BOX");
    for(const r of c.intervals){
      if(!shape(r,["id","layer","floor","ceiling"])||typeof r.id!=="string"||
         (r.layer!=="L-1"&&r.layer!=="L-2")||!number(r.floor)||!number(r.ceiling)||
         !/^p3-generated-(?:[a-z][a-z0-9]{1,11}-)?(?:upper|lower)$/.test(r.id)||
         !r.id.endsWith(r.layer==="L-1"?"-upper":"-lower"))throw Error("P3_AUTHORED_REGION");
      if(r.layer==="L-1"?r.floor< -8||r.ceiling>1:r.floor< -24||r.ceiling> -11)
        throw Error("P3_AUTHORED_HEIGHT");
      if(ids.has(r.id)&&ids.get(r.id)!==r.layer)throw Error("P3_AUTHORED_ID_CONFLICT");
      ids.set(r.id,r.layer);
    }
  }
  const upper=[...ids].filter(([,layer])=>layer==="L-1"),lower=[...ids].filter(([,layer])=>layer==="L-2");
  if(upper.length!==1||lower.length!==1||upper[0][0].slice(0,-5)!==lower[0][0].slice(0,-5))throw Error("P3_AUTHORED_ID_PAIR");
  const contract=compileVolumeColumns(v as unknown as VolumeContract);
  if(!contract.columns.some(c=>c.intervals.length===2&&c.intervals[0].id===lower[0][0]&&c.intervals[1].id===upper[0][0]))
    throw Error("P3_AUTHORED_MISSING_STACK");
  // Derive archive isolation from the normalized occupied volume, not JSON byte order.
  // The caller mounts only geometry from this privately captured validated value.
  const stamp=await hash(JSON.stringify(contract.columns));
  const regions=[
    {id:upper[0][0],layer:"L-1" as const,title:"封闭叠洞 · 上层"},
    {id:lower[0][0],layer:"L-2" as const,title:"封闭叠洞 · 下层"},
  ];
  return {contract,regions,stamp};
}
