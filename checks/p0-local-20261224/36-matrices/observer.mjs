// Measurement overlay, only in checks/p0/work/36-matrices/source. Start with the
// verified P0-35 instrumented copy and apply the unchanged upstream patch first.
import fs from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const w="checks/p0/work/36-matrices",s=w+"/source",read=p=>fs.readFileSync(p,"utf8");
const hash=p=>createHash("sha256").update(fs.readFileSync(p)).digest("hex");
const prev=JSON.parse(read(w+"/before.json")),runtime=JSON.parse(read(w+"/runtime.json")),delta={};
for(const [p,h]of Object.entries(prev.inputs))assert.equal(hash(s+"/"+p),runtime[p]?.after??h,p);
for(const [p,who]of [["src/main.ts","renderer"],["src/sky.ts","r"],["src/world/meter34.ts",""]]){
 const before=hash(s+"/"+p),key='import.meta.env.VITE_WS_PRIVATE_M03_FRAME_MATRICES === "1" &&';
 let next=read(w+"/meter34.ts");
 if(who){const v=read(s+"/"+p);assert.equal(v.split(key).length,2);next=v.replace(key,key+" !("+who+".domElement as any).__p36Off &&")}
 fs.writeFileSync(s+"/"+p,next);
 delta[p]={before:prev.inputs[p],unmetered:before,after:hash(s+"/"+p)};
}
fs.writeFileSync(w+"/delta.json",JSON.stringify(delta,null,2)+"\n",{flag:"wx"});
