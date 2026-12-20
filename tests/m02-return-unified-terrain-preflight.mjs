/** Unlike a visually plausible cut-out, these remainders must match the exact
 * old height and upward-facing source triangles. No mount/permission edits. */
import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import {createServer} from "vite";
import {createRequire} from "node:module";
import {dirname,join} from "node:path";
const rapier=join(dirname(createRequire(import.meta.url).resolve("@dimforge/rapier3d-compat")),"rapier.es.js");
const field=read(process.argv[2]),input=read(process.argv[3]),matches=(b,sha)=>assert.equal(createHash("sha256").update(b).digest("hex"),sha);
matches(field,"5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4");
matches(input,"e7e627f3ce5fb4e03b1b7c2c0cbdf4c68d89217b6413a06ad82375a6d8612f1d");
const g=JSON.parse(input).geometry, districts=JSON.parse(field);
assert.equal(g.terrainDiff.length,199);
globalThis.location={search:"?studio=2"};
globalThis.sessionStorage={getItem:()=>JSON.stringify({districts,id:"creekwind",start:districts.find(p=>p.id==="creekwind").start})};
const vite=await createServer({configFile:false,resolve:{alias:{"@dimforge/rapier3d-compat":rapier}},logLevel:"error",server:{middlewareMode:true,hmr:false,watch:null},
 optimizeDeps:{noDiscovery:true,include:[]},define:{__WS_PRIVATE_CREEK__:"false",__WS_PRIVATE_FACADES__:"false"}});
try{
 const {height}=await vite.ssrLoadModule("/src/land.ts");
 const {prepareReturnTerrainParts}=await vite.ssrLoadModule("/src/cartography/m02-return-cut-contract.ts");
 const pin={owner:g.id,cuts:g.terrainDiff},proof=prepareReturnTerrainParts([pin],height);
 assert.equal(proof.cells,199);assert.equal(proof.groups[0].mesh.length,1);
 const alter=(f,reason)=>{
  const q=structuredClone(pin),t=q.cuts.find(c=>c.replaceWith.length).replaceWith[0];f(t,q);
  assert.throws(()=>prepareReturnTerrainParts([q],height),reason);
 };
 alter(t=>t.reverse(),/reversed/);alter(t=>{t[0][1]+=.006;},/no longer matches/);
 assert.throws(()=>prepareReturnTerrainParts([pin,{owner:"duplicate",cuts:pin.cuts}],height),/two construction owners/);
 console.log(JSON.stringify({result:"PASS pinned 199 half-cells bind to actual host terrain",cells:proof.cells,
  maximumVertexM:proof.maxY,triangles:proof.replacementTriangles,sourceUnaffected:true,terrainApplied:false,publicGrant:false},null,2));
}finally{await vite.close();}
