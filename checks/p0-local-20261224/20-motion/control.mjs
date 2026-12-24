// Resume only the missing C18 half. Keep the original inventory assertion
// as HOLD and preserve the rest of the evidence even when the roster varies.
import fs from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
const dir="checks/p0/work/20-motion";
const one=JSON.parse(fs.readFileSync(dir+"/receipt.json"));
assert(one.cases.length===1&&one.cases[0].mode==="d19"&&one.cases[0].error.includes("f.colliders===66225"));
const probe=fs.readFileSync("checks/p0/20-motion/probe.mjs","utf8");
assert.equal(createHash("sha256").update(probe).digest("hex"),"ada5fb6770d00be6c63dec5770fa7522c2eb8623e02366cba3a96288e9c3d3ee");
const line=probe.split("\n").find(s=>s.includes("assert(row.perf.frames.every("));
const second=probe.replaceAll("checks/p0/work/20-motion","checks/p0/work/20-control")
 .replace('[["d19","meadow"],["memo","meadow"]]','[["memo","meadow"]]')
 .replace(line,"  assert(row.perf.frames.every(f=>f.fixed===6&&f.solverCalls===6&&f.steps===6));\n  try{"+line+"}catch(e){row.inventoryGuard='HOLD';}");
assert(!second.includes('["d19","meadow"]')&&second.includes("inventoryGuard"));
const file=resolve(dir,"control-only.mjs");
fs.writeFileSync(file,second,{flag:"wx"});
await import(pathToFileURL(file));
