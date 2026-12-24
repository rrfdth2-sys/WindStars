import fs from "node:fs";import {spawnSync} from "node:child_process";import {resolve,dirname,join,relative} from "node:path";import assert from "node:assert/strict";import {createHash} from "node:crypto";
const read=p=>fs.readFileSync(p),str=p=>read(p).toString(),json=p=>JSON.parse(read(p)),sha=b=>createHash("sha256").update(b).digest("hex"),hash=p=>sha(read(p)),blob=b=>createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
const d="checks/m02/local-m02-train-ux-20261224/",base="Map-D19-R20",dest="Map-E21-R20",root="evidence/map-p021/",p0="../P0-Performance/checks/p0/",m3="../M03-Exploration-Art/checks/m03-frame-matrices/";
const write=(p,b)=>{fs.mkdirSync(dirname(p),{recursive:true});fs.writeFileSync(p,b,{flag:"wx"})},out=(p,b)=>write(p,JSON.stringify(b,null,2)+"\n");
const input=json(base+"/evidence/input-files.json"),files={...input},sum=x=>sha(JSON.stringify(Object.entries(x).sort(([a],[b])=>a<b?-1:a>b?1:0)));
const c=json(d+"39-d19.json"),prior=json("D19-RECEIPT.json");
assert.equal(prior.remote.head,"7387e8d36029b6c9b4d21c3d268114db566dcc23");assert.equal(hash("D19-RECEIPT.json"),"3f7fdd5fc160007395f145057648384b31c7e718234a33cdc7177cddb05bbc36");
assert.equal(hash(d+"39-d19.json"),"939d6c3325cb9210398e608a1da2b050d11d49cfaebe1daa5d3a25d50b0c2e0b");assert.equal(sum(input),c.inputTreeSHA256);assert.equal(Object.keys(input).length,874);
assert.equal(c.flags.VITE_WS_PRIVATE_M03_STATIC_SUBMIT,"1");assert(!c.flags.VITE_WS_PRIVATE_M03_MIRROR_SUBMIT);
const layers=[
 {commit:"ebb89623372c240650f5bf95187ceb2efb0f532d",file:"21-queries/D19.patch",blob:"01605d404e70a197f037aa126dcd7036289588de",sha256:"a1f4becaea455624b4450a41327ad97dc2a4b970f5923b5798f4ae8903607c1b"},
 {commit:"e47e9999281e6e4115305f9a882214ffbfaa4eee",file:"m03-frame-matrices/runtime.patch",blob:"6ac18bec01cfee0eae5eff3eed9182a7b301a566",sha256:"47add88b8e51099dee70979066b0df17ee8e716dd53e0b260b4eec7843db999d"}];
const local=[p0+layers[0].file,m3+"runtime.patch"],paths=["src/cartography/m02-unified-yard.local.ts","src/world/local-index.ts","src/sky.ts","src/main.ts"];
for(const [i,l] of layers.entries()){assert.equal(hash(local[i]),l.sha256);assert.equal(blob(read(local[i])),l.blob)}
for(const [p,h] of Object.entries(input)){assert(!p.includes("..")&&!p.includes(":")&&!p.startsWith("/"));assert.equal(hash(join(base,p)),h,p)}
const zips=[32,38,41].map(n=>json(d+n+"-package.json").zip);for(const z of zips)assert.equal(hash(z.file),z.sha256);
assert(!fs.existsSync(dest));out(root+"before.json",{zips,input,prior:hash("D19-RECEIPT.json"),report:hash("RESULT.md")});
for(const p of Object.keys(input))write(join(dest,p),read(join(base,p)));
const git=(cwd,args,expected=0)=>{const r=spawnSync("git",["-c","core.autocrlf=false",...args],{cwd,encoding:"utf8",windowsHide:true});assert.equal(r.status,expected,r.stderr);return r.stdout};
const apply=(cwd,f,include=[],reverse=false)=>{const a=["apply","--whitespace=error-all",...include.map(n=>"--include="+n),...(reverse?["--reverse"]:[])];git(cwd,[...a,"--check",resolve(f)]);git(cwd,[...a,resolve(f)])};

for(const [i,f] of local.entries()){
 const blocks=str(f).split(/(?=diff --git )/);assert.equal(blocks.length,2);
 for(const [j,block] of blocks.entries()){
  const p=paths[i*2+j];assert(block.startsWith("diff --git a/"+p+" b/"+p+"\n"));
  const [,before,after]=block.match(/\nindex (\w{40})\.\.(\w{40})/),src=str(join(base,p));
  if(p==="src/main.ts"){
   assert.equal(blob(Buffer.from(src)),"e9a350225dbe28cc78a1a3cacda1f6a9fb926afc");
   assert.equal(before,"45daa1d74477f923e62cc14e5ae7deb216164374");
   const h=block.split("\n").slice(5).filter(Boolean);
   const group=t=>h.filter(l=>l[0]===" "||l[0]===t).map(l=>l.slice(1)).join("\n")+"\n";
   const a=group("-"),b=group("+");
   assert.equal(src.split(a).length,2);assert.equal(src.split("mountRidge(").length,2);
   apply(dest,f,[p]);assert.equal(str(join(dest,p)),src.replace(a,b));
  }else{
   assert.equal(blob(read(join(base,p))),before);
   apply(dest,f,[p]);assert.equal(blob(read(join(dest,p))),after);
  }
 }
}
const tmp=fs.mkdtempSync(resolve(root,"delta-")),changed={};
for(const p of paths){
 if(input[p])write(join(tmp,"a",p),read(join(base,p)));
 const b=read(join(dest,p));write(join(tmp,"b",p),b);files[p]=sha(b);changed[p]={before:input[p]??null,after:files[p],blob:blob(b)};
}
const patch=d+"42-runtime.patch";
write(patch,git(tmp,["diff","--no-index","--no-prefix","--","a","b"],1).replace(/^diff --git b\/(\S+) b\/\1$/gm,"diff --git a/$1 b/$1"));
assert.equal(str(patch).match(/^diff --git /gm).length,4);apply(join(tmp,"a"),patch);
for(const p of paths)assert.equal(hash(join(tmp,"a",p)),files[p]);apply(join(tmp,"a"),patch,[],true);
for(const p of paths){const f=join(tmp,"a",p);assert(input[p]?hash(f)===input[p]:!fs.existsSync(f))}
out(dest+"/evidence/input-files.json",files);
const r={status:"PASS",base:"7387e8d36029b6c9b4d21c3d268114db566dcc23",input:sum(input),output:sum(files),count:Object.keys(files).length,layers,patch:hash(patch),changed,restored:true,stage21:true,frameMatrices:true,mirrorSubmit:false,default:"OFF",preserved:zips,publicRoute:false,newTrackM:0};
out(d+"42-stage.json",r);console.log(r.output,r.patch,r.count);
