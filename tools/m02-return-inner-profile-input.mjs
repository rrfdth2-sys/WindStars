/** Construct only the exact new isolated cold input, preserving the old HOLD. */
import assert from "node:assert/strict";
import {readFileSync as read,writeFileSync as write} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
const sha=x=>createHash("sha256").update(x).digest("hex");
const [oldPath,forgePath,out]=process.argv.slice(2),old=read(oldPath),patch=read(forgePath);
assert.equal(sha(old),"ece9a83632874055b21f231c16c3babc636973ab26e451ef5a2c4ce927c5c70c");
assert.equal(sha(patch),"9ef43d0c647a043beec5403c04afa7cd696ada00bffcf49d37ac841fe1fed88a");
const data=JSON.parse(old),updated=JSON.parse(patch).geometry,section=data.sections.find(x=>x.id==="east-inner-turn");
assert(section&&data.routeGrant===false&&data.linkIds.length===0);
const local=new Map(updated.parts.map(q=>[q.id,q]));
assert.equal(local.size,section.partGroups.flat().length);
assert.equal(section.edges.length,updated.edges.length);
const edges=updated.edges.slice().reverse().map(q=>({...q,points:q.points.slice().reverse()}));
assert.deepEqual(edges.map(q=>q.id),section.edges.map(q=>q.id));
assert.deepEqual(edges[0].points[0],section.edges[0].points[0]);
assert.deepEqual(edges.at(-1).points.at(-1),section.edges.at(-1).points.at(-1));
for(const [i,group] of section.partGroups.entries()){
 section.partGroups[i]=group.map(q=>{
   const p=local.get(q.id);assert(p&&p.role===q.role);
   return {...q,positions:p.vertices.flat(),indices:p.indices.flat()};
 });
}
section.edges=edges;
section.root=sha(patch);
data.eastProfileSharedOrigin={origin:[299,21,132],partIds:[
 "m02.return.s43-next.head.11.-0.53","m02.return.s43-next.head.11.0.53",
 "m02.return.s43.outer.head-0.-0.53","m02.return.s43.outer.head-0.0.53"]};
for(const id of data.eastProfileSharedOrigin.partIds)assert(data.sections.some(q=>q.partGroups.flat().some(p=>p.id===id)));
const vite=await createServer({configFile:false,logLevel:"error",server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const {compileFixedRailLane}=await vite.ssrLoadModule("/src/cartography/rail-line.ts");
 data.geoLengthM=compileFixedRailLane("main",data.sections.flatMap(q=>q.edges),.16,6,0).lengthM;
 assert(Math.abs(data.geoLengthM-482.17938632932186)<.005);
 const bytes=JSON.stringify(data);write(out,bytes,{flag:"wx",mode:0o600});
 console.log(JSON.stringify({isolated:true,geometrySha256:sha(bytes),forgeSha256:sha(patch),metres:data.geoLengthM,parts:local.size,operational:false}));
}finally{await vite.close();}
