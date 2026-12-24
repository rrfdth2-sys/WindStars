// Pure count of the source partitions. Run with the patched app as cwd.
// No world, colliders, trajectory, solves or rendering are created here.
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {fileURLToPath} from "node:url";
import {dirname,join} from "node:path";
import {writeFileSync} from "node:fs";
import assert from "node:assert/strict";
const {open}=await import(pathToFileURL(resolve("tests/p0-100-lib.mjs")));
const {v,track,chain}=await open();
try {
 const rows=track(chain.line).filter(r=>r.s>=360&&r.s<460);
 const sectors=new Map();
 for(const r of rows){
  if(!["web","base","plate","trackBed"].includes(r.role))continue;
  const key=r.position.toArray().map(x=>Math.floor(Math.fround(x)/6)).join(",");
  const q=sectors.get(key)??{key,web:0,base:0,plate:0,trackBed:0};
  q[r.role]++;sectors.set(key,q);
 }
 const buckets=[...sectors.values()];
 const steel=buckets.filter(q=>q.web+q.base).length,deck=buckets.filter(q=>q.plate+q.trackBed).length;
 assert.equal(steel+deck,47);assert.equal(buckets.reduce((s,q)=>s+q.web+q.base+q.plate+q.trackBed,0),1948);
 const summary={steel,deck,cells:buckets.length,segment:542+161+286*6+steel+deck,buckets};
 assert.equal(summary.segment,2466);
 const data=JSON.stringify(summary,null,2)+"\n";
 if(process.argv[2]==="--write")writeFileSync(join(dirname(fileURLToPath(import.meta.url)),"groups.json"),data,{flag:"wx"});
 else console.log(data);
 console.log({steel,deck,groups:steel+deck,cells:buckets.length});
}finally{await v.close()}
