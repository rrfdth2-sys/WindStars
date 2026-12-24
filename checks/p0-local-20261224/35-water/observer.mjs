// Test-only overlay for a pre-pinned P0-34 diagnostic copy, after 5199ac4.
import fs from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const w="checks/p0/work/35-water",s=w+"/source",read=p=>fs.readFileSync(p,"utf8");
const hash=p=>createHash("sha256").update(fs.readFileSync(p)).digest("hex");
const prev=JSON.parse(read(w+"/before.json")),delta=JSON.parse(read(w+"/runtime.json"));
for(const [p,h]of Object.entries(prev.inputs))assert.equal(hash(s+"/"+p),delta[p]?.after??h,p);
const key="src/main.ts",meter="src/world/meter34.ts";
const main=read(s+"/"+key).replace("const draw34=meter34(renderer,scene,camera);","const draw34=meter34(renderer,scene,camera,height);");
assert.notEqual(main,read(s+"/"+key));
fs.writeFileSync(s+"/"+key,main);
fs.writeFileSync(s+"/"+meter,read(w+"/meter34.ts"));
for(const k of [key,meter])delta[k]={before:prev.inputs[k],after:hash(s+"/"+k)};
fs.writeFileSync(w+"/delta.json",JSON.stringify(delta,null,2)+"\n",{flag:"wx"});
