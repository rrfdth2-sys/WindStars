// Private full map only. Reuse three pinned deltas on the proven ordered entry. No standalone builders.
import fs from "node:fs";import {spawnSync} from "node:child_process";import {resolve,dirname,join,relative} from "node:path";import assert from "node:assert/strict";import {createHash} from "node:crypto";
const read=p=>fs.readFileSync(p),str=p=>read(p).toString(),json=p=>JSON.parse(read(p)),sha=b=>createHash("sha256").update(b).digest("hex"),hash=p=>sha(read(p)),blob=b=>createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
const d="checks/m02/local-m02-train-ux-20261224/",core="Unified-Core-7ee4e10-M02",root="evidence/map-p014/",next="Unified-Map-7ee4e10-M02",m3="../M03-Exploration-Art/checks/m03-preview-content/runtime.patch",dep=root+"abd/";
const write=(p,b)=>{fs.mkdirSync(dirname(p),{recursive:true});fs.writeFileSync(p,b,{flag:"wx"})},out=(p,b)=>write(p,JSON.stringify(b,null,2)+"\n");

const dest="Map-AB-16-R20",world="src/world/",seal=world+"sealed-cells.ts",idx=world+"local-index.ts",sub=world+"m03-static-submit.local.ts",main="src/main.ts";
const p="../P0-Performance/checks/p0/",layers=[
 ["f76fea0eb4e6157877d2b0ebb8e3d0fa55ed3d75",p+"15-fine/changes.patch","aa146992487bcadd02fa924724972537c556706e","eb19ceace19fab46182e9cab9b6f810375fe691197eb596ef96e2cd8d01a5bd1",[seal]],
 ["1f307fb63ebe71202cd17f5336c78b0638ebf0b0",p+"16-local/changes.patch","df85ecae1de647b2160fd4f5b6f36313845a47e5","69a887f31273270f077dd0bcb42ae471441352a6097d5b0da98c89f266fd4a7b",[seal,idx]],
 ["5c06ce22cfc652ad7afcfe46483022dbfa714515","../M03-Exploration-Art/checks/m03-render-batch/runtime.patch","221018c373b80eefa8faa8a289b2da94c86b59ab","0828c8f35a35bd7f9e441269c61b3b0b1d2cf0ec4604d1f9acb2532e983c8e81",[main,sub]]
];
const before=json(next+"/evidence/ordered-files.json");
const fingerprint=v=>sha(JSON.stringify(Object.entries(v).sort(([a],[b])=>a<b?-1:a>b?1:0)));
assert.equal(fingerprint(before),"7f5208764ed1689568e8f7535e8b9db8cc894cca250abe9945189a8eca2641a3");
assert.equal(before[seal],"ef845173e1dbafcfd3724764b0c8e68b63c9f1e586036c55e13b2e77efc0a932");
assert.equal(before[main],"f69c9bf5390fd6ca306452270ff6ef8e893beb66d1b58f0ffadeb4e0769ab158");
assert.equal(json("node_modules/@dimforge/rapier3d-compat/package.json").version,"0.17.3");
for(const [,f,git,h] of layers){assert.equal(hash(f),h);assert.equal(blob(read(f)),git)}
assert(!fs.existsSync(dest));for(const [n,h] of Object.entries(before))assert.equal(hash(join(next,n)),h,n);
for(const n of Object.keys(before))write(join(dest,n),read(join(next,n)));
const git=(cwd,args,expect=0)=>{const r=spawnSync("git",["-c","core.autocrlf=false",...args],{cwd,encoding:"utf8",windowsHide:true});assert.equal(r.status,expect,r.stderr);return r.stdout};
const apply=(cwd,f,paths=[],rev=false)=>{const args=["apply","--whitespace=error-all",...paths.map(n=>"--include="+n),...(rev?["--reverse"]:[])];git(cwd,[...args,"--check",resolve(f)]);git(cwd,[...args,resolve(f)])};
for(const [i,[commit,f,b,h,names]] of layers.entries()){
 apply(dest,f,names);
 if(!i)assert.equal(hash(join(dest,seal)),"6582babc61fcb15aad142336572629b57084922043de3521cd36b71a206f8d21");
 if(i===1){
  assert.equal(hash(join(dest,seal)),"0a05365f18ac032b6a2ae5969723f9e16182c0acbc9160b93b54d0caf2d80bb2");
  assert.equal(hash(join(dest,idx)),"d52a998fbd4ea8bdab3ec6a134f8ff036cbe369ecf59e583269992c1b2a09aab");
 }
}
const entry=str(join(dest,main)),base=str(join(next,main));
for(const marker of ["mountRidge(","installStaticSubmit(","renderStatic();","installYardSamples(","m04d?.step(","m04d?.draw(","installGroundCover("])assert.equal(entry.split(marker).length,2,marker);
assert.equal(entry.slice(entry.indexOf("  const world = new WorldCore("),entry.indexOf("  const renderCovered =")),base.slice(base.indexOf("  const world = new WorldCore("),base.indexOf("  const renderCovered =")));
assert.equal(blob(read(join(dest,sub))),"239fd349e76f61279da82e15e01da78397a404ad");
const paths=[main,seal,idx,sub],inventory={...before},tmp=fs.mkdtempSync(resolve(root,"compare-"));
const delta={};
for(const n of paths){
 if(before[n])write(join(tmp,"a",n),read(join(next,n)));
 write(join(tmp,"b",n),read(join(dest,n)));
 inventory[n]=hash(join(dest,n));delta[n]={before:before[n]??null,after:inventory[n]};
}
const patch=git(tmp,["diff","--no-index","--no-prefix","--","a","b"],1).replace(/^diff --git b\/(\S+) b\/\1$/gm,"diff --git a/$1 b/$1");
assert.equal(patch.match(/^diff --git /gm).length,4);
const file=join(tmp,"33-runtime.patch");write(file,patch);
apply(join(tmp,"a"),file);
for(const n of paths)assert.equal(hash(join(tmp,"a",n)),inventory[n]);
apply(join(tmp,"a"),file,[],true);
for(const n of paths)assert.equal(fs.existsSync(join(tmp,"a",n))?hash(join(tmp,"a",n)):null,before[n]??null);
for(const [n,h] of Object.entries(inventory))assert.equal(hash(join(dest,n)),h,n);
const report={status:"PASS",scope:"Source only, opt-in experiment, no performance claim",base:"c6565b871f71005892c5afe9e9cb108589df84ab",
 input:fingerprint(before),output:fingerprint(inventory),count:Object.keys(inventory).length,layers:layers.map(([commit,,blob,sha256,only])=>({commit,blob,sha256,only})),delta,
 patch:sha(patch),restored:4,newTrackM:0,mountRidge:1,sourceOrderingUnchanged:true,default:"OFF",edge:"NOT RUN",android:"NOT RUN"};
for(const [name,body] of [["33-runtime.patch",patch],["33-stage.json",JSON.stringify(report,null,2)+"\n"]]){
 if(fs.existsSync(d+name))assert.equal(hash(d+name),sha(body));else write(d+name,body)}
out(dest+"/evidence/input-files.json",inventory);console.log(report.output,report.patch,report.count,report.restored);