// Optional private Four sidecar. The offline compiler already built every shell.
// The normal caller supplies no bytes. Reject a stale bake before any registration.
import type {ReturnMesh} from "./m02-return-shared-mesh";
type Part=ReturnMesh & {role:string};
type Target={id:string;root:string;partGroups:readonly (readonly Part[])[]};
type Blob128={id:string;parts:string[];role:string;vertices:number[];indices:number[];origin:[number,number,number]};
type Baked={id:string;vertices:Float32Array;indices:Uint32Array;origin:[number,number,number]};
export type StaticBore128=ReadonlyMap<string,Baked|null>;
const digest="83845db35ba53f1f2a84b6fb1586c8b085ac32d381c2ca75b13f24043cced4a9";
export async function readBore128(bytes:ArrayBuffer,section:Target|undefined,
  refs:ReadonlyMap<string,unknown>,caps:readonly string[]):Promise<StaticBore128|undefined>{
  if(!section||section.id!=="north-real-cw-main-tunnel"||
    section.root!=="67bce9df85788f83d8b9683dc9ccfe59c17e25ef262c529c6c387c96fcd55795"||
    bytes.byteLength!==20535||section.partGroups[0]?.length!==400)return;
  const owned=bytes.slice(0);
  const sha=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",owned)),x=>x.toString(16).padStart(2,"0")).join("");
  if(sha!==digest)return;
  const rows=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(owned)) as Blob128[];
  if(rows.length!==8)return;
  const raw=new Map(section.partGroups[0].map(p=>[p.id,p]));
  const plan=new Map<string,Baked|null>();
  for(const row of rows){
    if(raw.has(row.id)||!["sill-supported-sealed-wall","supported-closed-crown-under-old-road"].includes(row.role))return;
    for(const [i,id]of row.parts.entries()){
      const p=raw.get(id);
      if(plan.has(id)||refs.has(id)||caps.includes(id)||!p||p.color!==0x686157||p.role!==row.role||
        p.indices.length!==36||p.positions.length!==24)return;
      plan.set(id,i===0?{id:row.id,vertices:new Float32Array(row.vertices),indices:new Uint32Array(row.indices),origin:row.origin}:null);
    }
  }
  if(plan.size===55)return plan;
}
