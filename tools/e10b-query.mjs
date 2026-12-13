// Read-only AI/CLI adapter over the same developer index used by the viewer.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";

const [, , stage, args="{}"]=process.argv;
if(!stage)throw Error('node tools/e10b-query.mjs <developer cache> \'{"text":"岩石","maxTriangles":600}\'');
const index=JSON.parse(readFileSync(join(stage,"index.json"),"utf8"));
assert.equal(index.schema,"windstars.e10b.stage.1");
const q=JSON.parse(args);
assert(q&&typeof q==="object"&&!Array.isArray(q)&&Object.keys(q).every(k=>
 ["text","category","pack","maxTriangles","maxBytes","exactId","limit"].includes(k)),"unknown query field");
for(const n of ["text","category","pack","exactId"])if(q[n]!==undefined)assert(typeof q[n]==="string"&&q[n].length<250);
for(const n of ["maxTriangles","maxBytes","limit"])if(q[n]!==undefined)assert(Number.isSafeInteger(q[n])&&q[n]>=0);
assert((q.limit??30)<=100);
const plain=s=>s.normalize("NFKC").toLowerCase();
const words=plain(q.text??"").trim().split(/\s+/).filter(Boolean);
const found=index.rows.filter(r=>{
 const hay=plain([r.id,r.titleZh,r.category,...r.tags].join(" "));
 return r.runtimeApproved===false&&(!q.exactId||r.id===q.exactId)
   &&(!q.category||r.category===q.category)&&(!q.pack||r.pack===q.pack)
   &&r.triangles<=(q.maxTriangles??Infinity)&&r.artifactBytes<=(q.maxBytes??Infinity)
   &&words.every(w=>hay.includes(w));
}).sort((a,b)=>(a.triangles-b.triangles)||(a.id<b.id?-1:1));
console.log(JSON.stringify({hits:found.length,scope:"technical review only",entries:found.slice(0,q.limit??30).map(a=>({
 id:a.id,title:a.titleZh,category:a.category,license:a.license,tags:a.tags,
 bounds:a.bounds.size,triangles:a.triangles,preview:a.preview,sourceSha256:a.sourceSha256,
 geometrySha256:a.geometrySha256,actualRuntimeApproved:false,
}))},null,2));
