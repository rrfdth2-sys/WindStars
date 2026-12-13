import assert from "node:assert/strict";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { NodeIO } from "@gltf-transform/core";
import { requireApproved, catalog, productionCatalog } from "../src/resources/registry.ts";
import { auditCore, buildPack } from "../tools/e09-pack.mjs";
import { loadForge } from "../tools/forge-loader.mjs";

const [, , stage, packPath, dist="dist"]=process.argv;
assert(stage&&packPath,"node tests/e10b-runtime.mjs stage output-new-pack [dist]");
const {rows}=JSON.parse(readFileSync(join(stage,"index.json"),"utf8"));
assert(rows.every(a=>!a.runtimeApproved&&a.artReview==="pending"));
const approved=catalog.filter(a=>a.approved);
assert.equal(approved.length,15);
const known=new Set(approved.map(x=>x.id));
const formal = new Set(productionCatalog.filter(a=>a.approved&&a.art).map(a=>a.id));
for(const a of rows){
 if(known.has(a.id))assert.equal(requireApproved(a.id).name,a.name);
 else if(formal.has(a.id))assert.equal(requireApproved(a.id).art.id,a.id);
 else assert.throws(()=>requireApproved(a.id));
}
assert.equal(rows.length-known.size-formal.size,516-formal.size);
const original=JSON.parse(readFileSync("studio/examples/jade-valley.json","utf8"));
const {compiler,assertReady}=await loadForge();
const project=compiler();
const p=structuredClone(original);
for(const a of p.areas){
 for(const t of a.templates)if(t.models)t.models=t.models.map(id=>requireApproved(id).id);
 for(const o of a.objects)o.model=requireApproved(o.model).id;
 for(const f of a.features)if(f.kind==="model")f.model=requireApproved(f.model).id;
}
const native=assertReady(project(original)), same=assertReady(project(p));
assert.deepEqual(native,same,"draft ID translation must preserve compiled region and existing placements");
const before=structuredClone(p);
for(const id of ["kaykit:dungeon:banner_blue","qtn:nature:Rock_reference_alias","kaykit:resource-bits:Copper_Bar","../models/xxx.gltf"]){
 const bad=structuredClone(p);
 const t=bad.areas[0].templates.find(t=>t.models);
 assert(t);
 t.models=[id];
 assert.throws(()=>assertReady(project(bad)),/素材|资源|模型/);
}
assert.deepEqual(p,before);
const use=buildPack(native,packPath);
const web=auditCore(dist);
const shipped=await new NodeIO().read(join(dist,"scenery.glb"));
const names=shipped.getRoot().listScenes()[0].listChildren().map(n=>n.getName()).sort();
assert.deepEqual(names,approved.map(a=>a.name).sort());
for(const entry of readdirSync(dist,{recursive:true})){
 assert(!/e10b|studio|staged-assets|preview-catalog|kaykit/i.test(entry));
 if(/\.(m?js|html|json)$/.test(entry))assert(!/kaykit:|windstars\.e10b\.(?:incremental|stage|production-review)|导入候选素材包/.test(readFileSync(join(dist,entry),"utf8")),entry);
}
const digest=createHash("sha256").update(JSON.stringify(native)).digest("hex");
console.log("PASS",516-formal.size,"pending candidate IDs rejected; separately approved",formal.size,"never enter the default core; E09 retains 15 nodes");
console.log("PASS same compiled data for same approved IDs and names, 4 failed migration proposals",digest);
console.log("PASS unchanged game audit, only referenced developer subset",JSON.stringify({instances:use.instances,models:use.models.length,far:use.keptForLod.length,
  artFiles:web.verifiedArt,fileCount:web.fileCount,sceneryBytes:web.sceneryBytes,
  shippedModels:names.length,developmentCandidateModelsInGame:0}));
