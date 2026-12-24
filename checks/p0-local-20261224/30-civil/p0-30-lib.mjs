// Standalone audit of the actual fixed tracks. The rail emitter visits every
// edge once. Recover chainage from its measured beam and sleeper sequence.
import * as T from "three";
import assert from "node:assert/strict";
import {createServer} from "vite";
import {readFileSync,writeFileSync,realpathSync} from "node:fs";
import {resolve} from "node:path";
import {createHash} from "node:crypto";
export const sha=x=>createHash("sha256").update(x).digest("hex");
export const data=f=>JSON.parse(readFileSync("studio/examples/m02/"+f+".json"));
export const sealed=[data("bluedepth-west-trunk.candidate"),data("bluedepth-northwest-arc.candidate")];
export const id="m02.forge.recovered.closed-survey",V=T.Vector3;
export const put=(p,obj)=>writeFileSync("checks/p0/"+p+".json",JSON.stringify(obj,null,2)+"\n",{flag:"wx"});
export async function open(trial=false){
 const es=realpathSync("../../../../../node_modules/@dimforge/rapier3d-compat/rapier.es.js").replaceAll("\\","/");
 const district=resolve("../../../../../../../inputs/field-habitat-v1/districts.json").replaceAll("\\","/");
 const v=await createServer({configFile:false,mode:"production",logLevel:"error",
  cacheDir:resolve("checks/p0/work/forge30"+(+trial)),resolve:{alias:{"@dimforge/rapier3d-compat":es}},
  optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,hmr:false,watch:null},
  define:{__WS_PRIVATE_CREEK__:"true",__WS_PRIVATE_FACADES__:"true",
   ...Object.fromEntries(["M02_UNIFIED","RECOVERY_SEALED_FORGE","PRIVATE_FORGE_VISUAL_TILES","PRIVATE_P0_FINE_SEALED","PRIVATE_P0_SEALED_CELLS","PRIVATE_P0_LOCAL_INDEX","PRIVATE_P0_SOLVER_REGIONS","PRIVATE_P0_DOCK_SWEEP","PRIVATE_P0_DOCK_LEAVES","PRIVATE_P0_LOCAL_RAYS",...(trial?["PRIVATE_P0_FORGE_ORDINARY","PRIVATE_P0_FORGE_CIVIL"]:["PRIVATE_P0_FORGE_ORDINARY"])].map(f=>["import.meta.env.VITE_WS_"+f,'"1"']))},
  plugins:[{name:"pinned-district",enforce:"pre",resolveId(i,src){return i==="./districts.json"&&src?.endsWith("/cartography/active.ts")?district:null}}]});
 const load=f=>v.ssrLoadModule("/src/cartography/"+f+".ts");
 const R=(await v.ssrLoadModule("/@fs/"+es)).default;await R.init();assert.equal(R.version(),"0.17.3");
 const src=await v.ssrLoadModule("/studio/forge/m02-underground-batch.ts");
 const chain=src.compileUndergroundChain(id,sealed);
 const {mountRailTrack}=await load("rail-fixed-track"),{railFrame}=await load("rail-volume");
 function track(line){
  const parts=[];mountRailTrack(line,[],()=>false,true,null,p=>{if(p.kind!=="support")parts.push(p)},new T.Group());
  const list=[];
  function add(e,s,k){
   const p=parts[list.length];assert.equal(p.id,e.id);assert.equal(p.kind,k);
   const role=k==="steel"?({0xc1d4d3:"head",0x718992:"web",0x516b74:"base"})[p.color]:
     k==="bed"?"trackBed":p.color===0x948b70?"bolt":p.color===0x3e5155?"plate":"sleeper";
   assert(role);list.push({...p,s:e.s0+s,role});
  }
  for(const e of line.routes.main.edges){
   const n=Math.ceil(e.lengthM/.37);
   for(let i=0;i<n;i++)for(let j=0;j<8;j++)add(e,(i+.5)*e.lengthM/n,j<6?"steel":"bed");
   for(let s=.22;s<e.lengthM;s+=.62)for(let j=0;j<7;j++)add(e,s,"tie");
  }
  assert.equal(list.length,parts.length);return list;
 }
 return {load,v,R,src,chain,track,railFrame};
}
export function counts(rows){
 const d={head:0,web:0,base:0,sleeper:0,plate:0,bolt:0,trackBed:0,footing:0,roadbed:0,cap:0,wall:0,roof:0,stop:0,mine:0,decor:0};
 for(const q of rows){assert(q.role in d);d[q.role]++}
 return {total:rows.length,...d};
}
export function bounds(line,a,b){
 const l=line.routes.main;
 return {line:line.id,range:[a,b],length:b-a,from:l.at(a).position,to:l.at(b).position,edges:l.edges.filter(e=>e.s1>a&&e.s0<b).map(e=>e.id)};
}
