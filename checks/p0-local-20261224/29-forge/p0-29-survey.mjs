// Only the sealed, fixed construction alignment. Original track generator and dimensions.
import {open,put} from "./p0-29-lib.mjs";
process.env.NODE_ENV="production";
const {v,chain,track}=await open();
try{
 const lane=chain.line.routes.main,rows=track(chain.line);
 const ends=[lane.edges[0].s1,lane.edges.at(-1).s0],edges=lane.edges.slice(1,-1);
 const groups=new Set(),roles={},per=[];
 for(const e of lane.edges){
  const selection=edges.includes(e);
  const part=rows.filter(r=>r.id===e.id);
  per.push({id:e.id,s0:e.s0,s1:e.s1,selected:selection,parts:part.length});
  if(!selection)continue;
  for(const p of part){
   roles[p.role]=(roles[p.role]||0)+1;
   if(["head","sleeper","bolt"].includes(p.role))continue;
   groups.add(p.id+"/"+p.position.toArray().map(n=>Math.floor(Math.fround(n)/6)).join(",")+"/"+Number(p.kind==="steel"));
  }
 }
 const out={ends,edges:edges.length,per,roles,meshes:groups.size,regions:chain.regions,joins:chain.joins};
 put("29-survey",out);console.log(JSON.stringify(out));
}finally{await v.close()}
