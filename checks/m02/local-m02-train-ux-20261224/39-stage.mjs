import fs from "node:fs";import {spawnSync} from "node:child_process";import {resolve,dirname,join,relative} from "node:path";import assert from "node:assert/strict";import {createHash} from "node:crypto";
const read=p=>fs.readFileSync(p),str=p=>read(p).toString(),json=p=>JSON.parse(read(p)),sha=b=>createHash("sha256").update(b).digest("hex"),hash=p=>sha(read(p)),blob=b=>createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
const d="checks/m02/local-m02-train-ux-20261224/",base="Map-Clear-18-R20",dest="Map-D19-R20",root="evidence/map-p019/",p0="../P0-Performance/checks/p0/";
const write=(p,b)=>{fs.mkdirSync(dirname(p),{recursive:true});fs.writeFileSync(p,b,{flag:"wx"})},out=(p,b)=>write(p,JSON.stringify(b,null,2)+"\n");
const input=json(base+"/evidence/input-files.json"),files={...input},sum=x=>sha(JSON.stringify(Object.entries(x).sort(([a],[b])=>a<b?-1:a>b?1:0)));
const c=json(d+"36-memo.json");assert.equal(hash(d+"36-memo.json"),"e5c9f83039c25e3e1f419f3576e8d4af680725d69498b0f5920c1f86a191258c");
assert.equal(sum(input),c.inputTreeSHA256);assert.equal(Object.keys(input).length,873);
const paths=["src/world/local-index.ts","src/world/sealed-cells.ts","src/world/solver-regions.ts"],layers=[
 {commit:"9ea8aba7a13f40fc6fa38b8336fd7f09aea052f8",file:"17-solver/changes.patch",blob:"15f921681785e7516dd4fff25d7a978aa101bad5",sha256:"e047211f75c41da2242f4c2dd639a9eb6364632ebcf20ac5048058595f28beef",after:["6c5c66cadf6c59fcfcedeeb0e4f33f9e78dc077f","4c7c1e855401904538b6ba7a9ea6ee035bd03230","dfe26707165083783e9256b42ade493e4faf544f"]},
 {commit:"651e0b090ef84858b252f9e8244df6e2530324e7",file:"19-wake/changes.patch",blob:"9b167b9abbc16266278a0c60aad08bbcbd4203e8",sha256:"5d941e82188478841034b31bd1249dbdc7b430dd72265736dad74b5084e56dc7",after:["2e2953bdfebf4bdbe60e4238627025d199713a0a","1280426fcdab116280d54be1d79c475588fadef1"]}];
for(const l of layers){assert.equal(hash(p0+l.file),l.sha256);assert.equal(blob(read(p0+l.file)),l.blob)}
assert(!input[paths[2]]);assert.equal(json("node_modules/@dimforge/rapier3d-compat/package.json").version,"0.17.3");
for(const [p,h] of Object.entries(input)){assert(!p.includes("..")&&!p.includes(":")&&!p.startsWith("/"));assert.equal(hash(join(base,p)),h,p)}
for(const [p,v] of Object.entries(json(d+"36-stage.json").changed))assert.equal(input[p],v.after,p);
const zips=["32","38"].map(n=>json(d+n+"-package.json").zip);for(const z of zips)assert.equal(hash(z.file),z.sha256);
assert(!fs.existsSync(dest));out(root+"before.json",{zips,input,prior:hash("C18-RECEIPT.json"),report:hash("RESULT.md")});
for(const p of Object.keys(input))write(join(dest,p),read(join(base,p)));
const git=(cwd,args,expected=0)=>{const r=spawnSync("git",["-c","core.autocrlf=false",...args],{cwd,encoding:"utf8",windowsHide:true});assert.equal(r.status,expected,r.stderr);return r.stdout};
const apply=(cwd,f,include=[],reverse=false)=>{const a=["apply","--whitespace=error-all",...include.map(n=>"--include="+n),...(reverse?["--reverse"]:[])];git(cwd,[...a,"--check",resolve(f)]);git(cwd,[...a,resolve(f)])};
for(const l of layers){apply(dest,p0+l.file,paths.slice(0,l.after.length));for(const [i,h] of l.after.entries())assert.equal(blob(read(join(dest,paths[i]))),h)}
const tmp=fs.mkdtempSync(resolve(root,"delta-")),changed={};
for(const p of paths){
 if(input[p])write(join(tmp,"a",p),read(join(base,p)));
 const b=read(join(dest,p));write(join(tmp,"b",p),b);files[p]=sha(b);changed[p]={before:input[p]??null,after:files[p],blob:blob(b)};
}
const patch=d+"39-runtime.patch";
write(patch,git(tmp,["diff","--no-index","--no-prefix","--","a","b"],1).replace(/^diff --git b\/(\S+) b\/\1$/gm,"diff --git a/$1 b/$1"));
assert.equal(str(patch).match(/^diff --git /gm).length,3);apply(join(tmp,"a"),patch);
for(const p of paths)assert.equal(hash(join(tmp,"a",p)),files[p]);apply(join(tmp,"a"),patch,[],true);
for(const p of paths){const f=join(tmp,"a",p);assert(input[p]?hash(f)===input[p]:!fs.existsSync(f))}
out(dest+"/evidence/input-files.json",files);
const r={status:"PASS",base:"953930419ce84deb7ed3aa10212eb0dbdc28044e",input:sum(input),output:sum(files),count:Object.keys(files).length,layers,patch:hash(patch),changed,restored:true,stage17:true,stage19:true,default:"OFF",preserved:zips,publicRoute:false,newTrackM:0};
out(d+"39-stage.json",r);console.log(r.output,r.patch,r.count);
