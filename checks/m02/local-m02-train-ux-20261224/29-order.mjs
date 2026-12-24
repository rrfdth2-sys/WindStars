// Order the optional M03 imports after the original WorldCore -> scenery -> cavern readiness barrier.
// Fresh copy or explicit rerun on the already ordered tree only.
import fs from "node:fs";import {spawnSync} from "node:child_process";import {resolve,dirname,join,relative} from "node:path";import assert from "node:assert/strict";import {createHash} from "node:crypto";
const read=p=>fs.readFileSync(p),str=p=>read(p).toString(),json=p=>JSON.parse(read(p)),sha=b=>createHash("sha256").update(b).digest("hex"),hash=p=>sha(read(p)),blob=b=>createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
const d="checks/m02/local-m02-train-ux-20261224/",core="Unified-Core-7ee4e10-M02",root="evidence/map-p014/",next="Unified-Map-7ee4e10-M02",m3="../M03-Exploration-Art/checks/m03-preview-content/runtime.patch",dep=root+"abd/";
const write=(p,b)=>{fs.mkdirSync(dirname(p),{recursive:true});fs.writeFileSync(p,b,{flag:"wx"})},out=(p,b)=>write(p,JSON.stringify(b,null,2)+"\n");

const info=json(d+"27-map.json"),inv=json(next+"/evidence/map-files.json");
const file="src/main.ts",path=join(next,file),expected="d444341d05f9f71e9d14079af3b8fcc6fa6a0d8cd99e9404bfb25ed2f848b8d1";
assert.equal(info.files[file].after,expected);
for(const [p,h] of Object.entries(inv))assert.equal(hash(join(next,p)),h,p);
const src=str(path);
assert.equal(sha(src),expected);
const blocks=[];
let text=src;
for(const key of ["jadeLink","creekwindFork","mirrorNorthArc"]){
 const marker="  const "+key+" = import.meta.env.VITE_WS_PRIVATE_M03_";
 assert.equal(text.split(marker).length,2);
 const i=text.indexOf(marker),tail="    : undefined;\n",j=text.indexOf(tail,i);
 assert(i>=0&&j>i&&j-i<620);
 const block=text.slice(i,j+tail.length);assert(block.includes("await import("));blocks.push(block);
 text=text.replace(block,"");
}
const start="  const world = new WorldCore(",ready="  if(world.cavern.artsReady)await world.cavern.artsReady;\n";
const sequence=s=>s.slice(s.indexOf(start),s.indexOf(ready)+ready.length);
assert.equal(text.split(ready).length,2);assert.equal(sequence(text),sequence(str(core+"/"+file)));
assert(!sequence(text).includes("await import("));assert(sequence(text).includes("const lod = scenery("));
text=text.replace(ready,()=>ready+
 "  // Complete the original scenery collider registration and dry-nook checks before optional imports.\n"+blocks.join(""));
assert.equal(text.split("mountRidge(").length,2);
const proof=fs.mkdtempSync(resolve(root,"order-"));
write(join(proof,"a",file),src);write(join(proof,"b",file),text);
const git=(cwd,args,expect=0)=>{const ret=spawnSync("git",["-c","core.autocrlf=false",...args],{cwd,windowsHide:true,encoding:"utf8"});assert.equal(ret.status,expect,ret.stderr);return ret.stdout};
const diff=git(proof,["diff","--no-index","--no-prefix","--","a/"+file,"b/"+file],1);
const patch=resolve(d+"29-order.patch");
if(fs.existsSync(patch))assert.equal(hash(patch),sha(diff));else write(patch,diff);
const undo=join(proof,"b");git(undo,["apply","--reverse","--check",patch]);git(undo,["apply","--reverse",patch]);assert.equal(hash(join(undo,file)),expected);
git(next,["apply","--whitespace=error-all","--check",patch]);git(next,["apply","--whitespace=error-all",patch]);assert.equal(hash(path),sha(text));
inv[file]=sha(text);
const srcHash=sha(JSON.stringify(Object.entries(inv).sort(([a],[b])=>a<b?-1:a>b?1:0)));
out(next+"/evidence/ordered-files.json",inv);
const result={files:1,scope:"three unchanged opt-in imports moved after original ready await",before:expected,after:sha(text),
 worldCoreToReady:sha(sequence(text)),identicalToCore:true,guard:hash(next+"/src/cartography/dry-nooks.ts"),
 originalGuard:hash(core+"/src/cartography/dry-nooks.ts"),rollback:hash(join(undo,file)),patch:sha(diff),tree:srcHash};
assert.equal(result.guard,result.originalGuard);
if(fs.existsSync(d+"29-order.json"))assert.deepEqual(json(d+"29-order.json"),result);else out(d+"29-order.json",result);console.log(result);
