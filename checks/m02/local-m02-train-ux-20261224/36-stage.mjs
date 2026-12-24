// M02 36. Only the two pinned P0-18 runtime hunks on the exact B input. No stage 17.
import fs from "node:fs";import {spawnSync} from "node:child_process";import {resolve,dirname,join,relative} from "node:path";import assert from "node:assert/strict";import {createHash} from "node:crypto";
const read=p=>fs.readFileSync(p),str=p=>read(p).toString(),json=p=>JSON.parse(read(p)),sha=b=>createHash("sha256").update(b).digest("hex"),hash=p=>sha(read(p)),blob=b=>createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
const d="checks/m02/local-m02-train-ux-20261224/",base="Map-AB-16-R20",dest="Map-Clear-18-R20",root="evidence/map-p018/",p0="../P0-Performance/checks/p0/";
const write=(p,b)=>{fs.mkdirSync(dirname(p),{recursive:true});fs.writeFileSync(p,b,{flag:"wx"})},out=(p,b)=>write(p,JSON.stringify(b,null,2)+"\n");
const b=json(d+"33-joint.json"),zip=json(d+"32-package.json").zip,source=p0+"18-parked/changes.patch";
assert.equal(hash(d+"33-joint.json"),"237d0f518bcf2ceaf29002a17df3e91625fc5e14790656d33dc1e19232776184");
assert.equal(hash(zip.file),zip.sha256);assert.equal(hash(source),"50365924ab3e3b34bb85ec52d80d5d94e3b090c6ed3a0dcc8a30334160132c91");
assert.equal(blob(read(source)),"220a6d2e13ed0004861dfe0aac47e6a8efba88f3");
const before=json(base+"/evidence/input-files.json"),files={...before},sum=x=>sha(JSON.stringify(Object.entries(x).sort(([a],[b])=>a<b?-1:a>b?1:0)));
assert.equal(sum(before),b.inputTreeSHA256);assert.equal(Object.keys(before).length,872);
const fix="src/cartography/m02-transfer-native-fixture.ts",memo="src/world/parked-occupancy.ts",forbidden="src/world/solver-regions.ts",entries=[fix,memo];
assert.equal(before[fix],"aedce9b5516457eb5de246e8605e77fb35acb81b55ab5f7886a321f878ae7e1f");
assert(!before[forbidden]&&!before[memo]);assert.equal(json("node_modules/@dimforge/rapier3d-compat/package.json").version,"0.17.3");
const parts=str(source).split(/(?=diff --git )/),part=p=>{const s=parts.find(l=>l.startsWith("diff --git a/"+p+" b/"+p+"\n"));assert(s);return s};
const delta=entries.map(part).join("");assert(!/solver-regions|SOLVER_REGIONS|__p0Solver|local-index|sealed-cells/.test(delta));
const after=["82312c75ab101ed429c3704d86a393efff449c87","7c22e3f27b4c433223d17e88d3e301ea042fe787"];
const patch=d+"36-runtime.patch",patchFile=resolve(patch),changed={};
const git=(cwd,reverse=false,check=true)=>{const git=spawnSync("git",["-c","core.autocrlf=false","apply","--whitespace=error-all",...(check?["--check"]:[]),...(reverse?["-R"]:[]),patchFile],{cwd,encoding:"utf8",windowsHide:true});assert.equal(git.status,0,git.stderr)};
for(const [p,h] of Object.entries(before)){assert(!p.includes("..")&&!p.includes(":")&&!p.startsWith("/"));assert.equal(hash(join(base,p)),h,p)}
assert(!fs.existsSync(dest)&&!fs.existsSync(root+"before.json"));
out(root+"before.json",{base:b.inputTreeSHA256,files:before,mapReceipt:hash("FULL-MAP-RECEIPT.json"),report:hash("RESULT.md"),zip,source:hash(source)});
write(patch,delta);git(base);
for(const p of Object.keys(before))write(join(dest,p),read(join(base,p)));
git(dest);git(dest,false,false);
const temp=fs.mkdtempSync(resolve(root,"reverse-"));
for(const [i,p] of entries.entries()){
 const bytes=read(join(dest,p));assert.equal(blob(bytes),after[i]);changed[p]={before:before[p]??null,after:files[p]=sha(bytes),git:after[i]};write(join(temp,p),bytes);
}
git(temp,true);git(temp,true,false);assert.equal(hash(join(temp,fix)),before[fix]);assert(!fs.existsSync(join(temp,memo)));
assert.equal(hash(join(dest,"src/main.ts")),before["src/main.ts"]);assert(!fs.existsSync(join(dest,forbidden)));
out(dest+"/evidence/input-files.json",files);
const result={status:"PASS",base:"a3394aed469a43d5ff1b0d1fa103577963400cf9",donor:"69aede0cb1ed99b89fc8a996b7ba4f45b79ecb9a",
 originalPatch:hash(source),git:blob(read(source)),patch:hash(patch),input:b.inputTreeSHA256,output:sum(files),count:Object.keys(files).length,
 changed,restored:true,stage17:false,rapier:"0.17.3",switch:"VITE_WS_PRIVATE_P0_CLEAR_MEMO=1",stableZip:zip.sha256,publicRoute:false,newTrackM:0};
out(d+"36-stage.json",result);console.log(result.output,result.count,result.patch);
