// Optional measurement overlay. Only on a fresh dedicated P0-32 diagnostic copy.
// The opt copy already has runtime-from-32.patch applied. Never use for release.
import fs from "node:fs";
import {resolve} from "node:path";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const w=resolve("checks/p0/work/34-render"),s=w+"/source",read=p=>fs.readFileSync(p,"utf8");
const opt=process.argv[2]==="opt";
const hash=p=>createHash("sha256").update(fs.readFileSync(p)).digest("hex");
const prev=JSON.parse(read(w+"/before.json")),runtime=JSON.parse(read(w+"/runtime.json"));
const key="src/main.ts";
const main='import {meter34} from "./world/meter34";\n'+read(s+"/"+key).replace("  const route = pilgrimage","  const draw34=meter34(renderer,scene,camera);\n  const route = pilgrimage").replace("    sky.reflect(","    draw34(()=>{\n    sky.reflect(").replace("    if (quality >= 2)\n      grade.apply(","    });\n    if (quality >= 2)\n      grade.apply(");

const extra="src/world/meter34.ts",script=opt?"meter34-opt.ts":"meter34.ts";
assert.equal(hash(s+"/"+key),prev.inputs[key]);assert(!fs.existsSync(s+"/"+extra));
for(const [p,d] of Object.entries(runtime))assert.equal(hash(s+"/"+p),opt?d.after:d.before);
assert(main.includes("    });\n    if (quality >= 2)\n      grade.apply(")&&main.includes("const draw34=meter34("));
fs.writeFileSync(s+"/"+key,main);
fs.writeFileSync(s+"/"+extra,read(w+"/"+script),{flag:"wx"});
const delta={[key]:{before:prev.inputs[key],after:hash(s+"/"+key)},[extra]:{before:null,after:hash(s+"/"+extra)},...opt?runtime:{}};
fs.writeFileSync(w+"/delta.json",JSON.stringify(delta,null,2)+"\n",{flag:"wx"});
