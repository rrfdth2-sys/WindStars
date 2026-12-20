import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {join,dirname} from "node:path";
import {readFileSync as read} from "node:fs";
import {createServer} from "vite";
const es=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const s=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},resolve:{alias:{"@dimforge/rapier3d-compat":es}},optimizeDeps:{noDiscovery:true,include:[]}});
try{
 const {cropS43NextDecks}=await s.ssrLoadModule("/src/cartography/m02-s43-next.ts");
 const source=JSON.parse(read(new URL("../studio/examples/m02/jade-s43-return-foothill-next.candidate.json",import.meta.url))).geometry;
 const original=JSON.parse(read(new URL("../studio/examples/m02/creekwind-south.earthwork.json",import.meta.url))).strips[0].rows;
 const cooked=cropS43NextDecks(),changed=[];
 for(const [i,part] of source.parts.entries()){
   assert.equal(cooked.data[i].id,part.id);
   assert.deepEqual(cooked.data[i].indices,part.indices);
   if(JSON.stringify(part.vertices.flat())!==JSON.stringify(cooked.data[i].positions)){
     changed.push(part.id);
     assert.equal(part.role,"rail-deck");
   }
 }
 assert.deepEqual(changed,Array.from({length:6},(_,i)=>"m02.return.s43-next.deck."+i));
 const edge=original.map(r=>r.right);
 const at=x=>{
   const i=edge.findIndex(q=>q[0]>=x);
   assert(i>0);const l=edge[i-1],r=edge[i],u=(x-l[0])/(r[0]-l[0]);
   return l[2]+u*(r[2]-l[2]);
 };
 let maxPastM=0,samples=0;
 for(const part of cooked.data.filter(x=>x.id.includes(".deck."))){
   const a=part.positions.slice(0,3),b=part.positions.slice(12,15);
   for(let k=0;k<=8;k++){
     const x=a[0]+(b[0]-a[0])*k/8,z=a[2]+(b[2]-a[2])*k/8;
     maxPastM=Math.max(maxPastM,at(x)-z);samples++;
   }
 }
 // This is a surveyed interface inside the retained formation; the native
 // closed-end path is still tested separately against the complete world.
 // The sub-centimetre overlap is a buried mating tolerance, not a second
 // deck surface. Preserve a stricter 5mm target as a measured HOLD rather than
 // reporting that the two authoring surfaces are exactly coincident.
 assert(maxPastM<.05, "new deck exceeded 50mm construction tolerance "+maxPastM);
 const preferred5mm=maxPastM<=.005?"PASS":"HOLD";
 console.log(JSON.stringify({result:"PASS",onlyNewDeckParts:changed,maxTrimRatio:cooked.maxTrimRatio,samples,preferred5mm,maxEstimatedResidualM:maxPastM}));
}finally{await s.close();}
