// Run from the independent M02 root. Rebuild only from committed evidence
// and the read-only original. Refuse existing destinations and changed inputs.
import fs from "node:fs";import assert from "node:assert/strict";import {createHash} from "node:crypto";
const read=p=>fs.readFileSync(p),json=p=>JSON.parse(read(p)),sha=b=>createHash("sha256").update(b).digest("hex"),blob=b=>createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex"),pins={"01-baseline/changes.patch":"0c365447c6aeb675f39abe86781cf14009477fa6","01-baseline/manifest.json":"182b6c5e3d0349050fef6bf7200887002944fe57","02-surface/changes.patch":"b85c6a4f55cfbc0523fd1449167db1ba6e61df94","02-surface/manifest.json":"9b83bf4ca4c93cd102a506baf1377887f6ffdc9e","03-points/changes.patch":"23c92e478d0b03b6711b78f51e183ffb604b674d","03-points/manifest.json":"06deb3a3f3eecd822f4c5dab13a5bf1132a6fcac","04-timing/changes.patch":"7e97f2f26beaaa9a095792c3448c69e4caf49134","04-timing/manifest.json":"292092a6e16f4a1d220f06e080b5c4e6253bc1ec","05-preload/changes.patch":"7806975b78ec3db2a3983ad8db314725cc0f9029","05-preload/manifest.json":"28066dd15432ac978cc2aef7e15accddadef54fa","06-crossing/changes.patch":"c75ca225a3c91cf49c5dc6c995a7b64c52403350","06-crossing/manifest.json":"0f000242d2af85006de6c7223908376ef2e09471","07-index/changes.patch":"c366a42dfeec02ed4212766edc8302c620e30e6f","07-index/manifest.json":"dda0506fe60effa60db7e8f0afea5000fa031a01","08-sealed/changes.patch":"a7fbde9c3a464e14745d9505399264a2010bc4ae","08-sealed/manifest.json":"87457ca4b49f76a9926be6f386eeac62ea6262eb","09-meter/changes.patch":"5d3b0a0b78f7293e39e6f10f72d81afee1229dda","09-meter/manifest.json":"93171affa21dc2e1188a87b0d6865a3c63b5c58f","10-ground/changes.patch":"2ecff385eb9d580d20cce8866a8a7a8a48d1df6f","10-ground/manifest.json":"d85b69fb06dea2bef76371e638d52b6817b0336f","11-restore/changes.patch":"79f9bfa4b14dd464c487721842dc6a37272145b0","11-restore/manifest.json":"168dde7352d7e53c0596a5a7476f5962adc7ba67","12-guards/changes.patch":"47a6c768ffa1bf245a7d9313be8f2ed790823706","12-guards/manifest.json":"38069bdf032b6ff0daf55a704ef8b0b559eeb610","13-cover/README.zh-CN.md":"91f02add0c826a27f5fd7d774d018190384204b3","13-cover/changes.patch":"d120fe2d63caeb81a7a2072107b7773c64c184fe","13-cover/manifest.json":"0d2d16d63f74a1639df0e680f67685d4bec92ffc","14-samples/README.zh-CN.md":"6a97818cd86f8be4b38f962ea701980c8670b298","14-samples/changes.patch":"65d2ab2f0d82b7974d60c0394e70c16d4ea7687e","14-samples/manifest.json":"499b2d9f4c75bc0b526ddc0ecdf4db32a3432b5a"},src="../../source/",proof="../P0-Performance/checks/p0/",base=json("BASELINE.sha256.json"),local="checks/m02/local-m02-train-ux-20261224/";
const stages=Object.keys(pins).filter(p=>p.endsWith("/manifest.json")).sort().map(p=>p.split("/")[0]);const inventory={};for(const [p,h] of Object.entries(pins)){const f=proof+p;assert(fs.existsSync(f),p);assert.equal(blob(read(f)),h,p);inventory[p]={blob:h,sha256:sha(read(f))};}

import {join,resolve,dirname} from "node:path";
import {spawnSync} from "node:child_process";
const target="Unified-Core-7ee4e10-M02",scratch="evidence/core-p014",stock=join(scratch,"p0"),plain=join(scratch,"rail"),check=join(scratch,"replay");
const tool="tools/m02-world-preview.mjs",out=local+"23-runtime.patch",receipt=local+"23-source.json";
const train=[
 ["M02-Train-UX.patch","365bd3707bf8163ff480c8e6587740cc3655a985","bc124ad03e53d05a1c6574a0ae166dd169128a6c7feefcf1958551a4fe92929a"],
 ["M02-Speed.patch","d1cd1a4bb993e0c74301e7ceb573c1f02fd568c4","a13b727e89078a42c9f1e72539f32696c73e73230d225302e13c7cbe13f04399"],
 ["M02-Boarding.patch","dc0a47df5daea98a327e36ba5a2c0446e2cd398e","6dd612d44b8580df185cb41f039de35430a8fe7e974be875fe8a091a6027e37a"],
 ["M02-Cabin-runtime.patch","8c24c767395a6283ba941299116a116977a77b02","2f3919b75ab77d164c73716dae9ff073cc6a0da57c046047c0f80208c343fbf5"]
];
const exists=fs.existsSync,original=json(proof+"original.sha256.json").original;
const manifest=Object.fromEntries(Object.entries(base.files).filter(([p])=>!["TASK.zh-CN.txt","Run-Codex.ps1"].includes(p)));
const hash=p=>sha(read(p)),enc=o=>JSON.stringify(o,null,2)+"\n";
const write=(f,s)=>{fs.mkdirSync(dirname(f),{recursive:true});fs.writeFileSync(f,s,{flag:"wx"})};
const copy=(from,to)=>{assert(fs.lstatSync(from).isFile());fs.mkdirSync(dirname(to),{recursive:true});fs.copyFileSync(from,to,fs.constants.COPYFILE_EXCL)};
const git=(cwd,args,code=0)=>{const r=spawnSync("git",["-c","core.autocrlf=false",...args],{cwd,encoding:"utf8",windowsHide:true,maxBuffer:5e6});
 assert.equal(r.status,code,r.stderr.slice(-560));return r.stdout};
const apply=(root,file,rev=false)=>{
 const cmd=["apply",...(rev?["--reverse"]:[])];git(root,[...cmd,"--check",resolve(file)]);git(root,[...cmd,resolve(file)]);
};
const fingerprint=table=>sha(JSON.stringify(Object.entries(table).sort(([a],[b])=>a<b?-1:a>b?1:0)));
const valid=p=>/^(?:[\w.-]+\/)*[\w.-]+$/.test(p)&&!p.split("/").some(q=>[".","..",".git","node_modules"].includes(q));
const parts=file=>read(file).toString().split(/(?=^diff --git )/m).filter(Boolean).map(text=>{
 const m=text.match(/^diff --git a\/(\S+) b\/(\S+)\n/);assert(m&&m[1]===m[2]&&valid(m[1]),text.slice(0,80));return {p:m[1],text};
});
for(const p of [target,scratch,out,receipt])assert(!exists(p),p);
assert.equal(Object.keys(manifest).length,797);
for(const [p,h] of Object.entries(manifest)){
 assert(valid(p),p);assert.equal(original[p],h,p);assert.equal(hash(src+p),h,p);
}
for(const [p,h] of Object.entries(base.pins))assert.equal(hash("../../"+p),h,p);
for(const [f,,h] of train)assert.equal(hash(f),h,f);
const ref=json("CABIN-RECEIPT.json");assert.equal(ref.remote.head,train[3][1]);
assert.equal(hash("RESULT.md"),ref.reportSHA256);
assert.equal(stages.length,14);
const p0={},files={...manifest},m02=new Set(),layers=[],overlaps=[];
for(const s of stages){
 const m=json(proof+s+"/manifest.json"),pieces=parts(proof+s+"/changes.patch");
 assert.equal(inventory[s+"/changes.patch"].sha256,m.patchSHA256);
 assert.deepEqual(pieces.map(v=>v.p).sort(),Object.keys(m.source).sort());
 for(const {p} of pieces){const h=m.source[p];assert.equal(files[p]??null,h.before,p);files[p]=h.after;p0[p]=h.after;}
}
for(const [f] of train)for(const {p} of parts(f))if(!p.startsWith("tests/")){
 assert(p.startsWith("src/")||p===tool);m02.add(p);
}
for(const p of m02)if(p in p0)overlaps.push(p);
assert.deepEqual(overlaps.sort(),["src/cartography/m02-shaft-entry.ts","src/main.ts",tool]);
const pre={baseFingerprint:fingerprint(manifest),p0Fingerprint:fingerprint(files),priorReport:ref.reportSHA256,pins:base.pins,inventory,train};
write(join(scratch,"before.json"),enc(pre));
for(const [p] of Object.entries(manifest))copy(src+p,join(target,p));
for(const s of stages){
 const m=json(proof+s+"/manifest.json");
 apply(target,proof+s+"/changes.patch");
 for(const [p,h] of Object.entries(m.source))assert.equal(hash(join(target,p)),h.after,s+" "+p);
}
for(const [p,h] of Object.entries(files))assert.equal(hash(join(target,p)),h,p);
write(join(scratch,"p0-files.json"),enc(files));
for(const p of m02)if(manifest[p]){
 copy(src+p,join(plain,p));copy(join(target,p),join(stock,p));copy(join(target,p),join(check,p));
}
const single=(s,key,newText)=>{assert.equal(s.split(key).length,2,key.slice(0,100));return s.replace(key,()=>newText)};
const common=" await build({configFile:resolve(\"vite.m02-world.config.ts\"),mode:\"production\",build:{outDir,emptyOutDir:false}";
const p0tool=read(join(stock,tool)).toString(),a=p0tool.indexOf(" // P0's node_modules"),b=p0tool.indexOf(" await build({...isolated,",a);
assert(a>0&&b>a);
const prefix=p0tool.slice(a,b),marked=common.replace("build({","build({...isolated,");
assert.equal(single(single(p0tool,prefix,""),marked,common),read(src+tool).toString());
for(const [n,[f,commit]] of train.entries()){
 const runtime=parts(f).filter(c=>!c.p.startsWith("tests/")),other=runtime.filter(c=>c.p!==tool),patch=join(scratch,"m02-"+n+".patch");
 write(patch,runtime.map(c=>c.text).join(""));apply(plain,patch);
 const rest=join(scratch,"m02-"+n+"-without-build.patch");
 write(rest,other.map(c=>c.text).join(""));apply(target,rest);
 // A single overlapping build call. Retain P0's local cache, runner and
 // opt-in probes exactly and preserve the R20 define/receipt guards.
 const path=join(target,tool),next=single(read(join(plain,tool)).toString(),common,prefix+marked);
 fs.writeFileSync(path,next);
 const after=Object.fromEntries(runtime.map(({p})=>[p,hash(join(target,p))]));
 layers.push({commit,patch:f,sha256:hash(patch),applied:Object.keys(after)});
}
// Independent order check for the two shifted hunks. Applying P0 after
// M02 must give byte-identical code. The build wrapper is checked separately.
for(const [i,s] of stages.entries()){
 const h=parts(proof+s+"/changes.patch").filter(c=>overlaps.includes(c.p)&&c.p!==tool);
 if(!h.length)continue;
 const f=join(scratch,"commute-"+i+".patch");write(f,h.map(c=>c.text).join(""));apply(plain,f);
}
let patch="";const changes={},final={...files};
for(const p of m02){
 const path=join(target,p),prior=files[p]?join(stock,p):"/dev/null";
 const hashAfter=hash(path);assert.equal(hashAfter,p===tool?sha(single(read(tool).toString(),common,prefix+marked)):hash(join(plain,p)),p);
 if(!overlaps.includes(p))assert.equal(hashAfter,hash(p),p);
 changes[p]={before:files[p]??null,after:hashAfter};final[p]=hashAfter;
 const norm=x=>x.replaceAll("\\","/");
 const diff=git(".",["diff","--no-index","--full-index","--",norm(prior),norm(path)],1).replaceAll("a/"+norm(prior),"a/"+p)
 .replaceAll("b/"+norm(path),"b/"+p).replaceAll("a/"+norm(path),"a/"+p);
 assert(diff.startsWith("diff --git a/"+p+" b/"+p+"\n"),diff.slice(0,130));patch+=diff;
}
const staged=join(scratch,"delta.patch");write(staged,patch);apply(check,staged);
for(const [p,h] of Object.entries(changes))assert.equal(hash(join(check,p)),h.after,p);
apply(check,staged,true);
for(const [p,h] of Object.entries(changes))assert.equal(exists(join(check,p))?hash(join(check,p)):null,h.before,p);
git(target,["apply","--reverse","--check",resolve(staged)]);
const checks={...json("evidence/cabin-baseline.json").previous,...json("evidence/cabin-baseline.json").source};
for(const [p,h] of Object.entries(json(local+"22-replay.json").files))checks[p]=h.after;
const harness={};
for(const name of ["speed-entry","speed-controller","summon-build","summon-native","yard-safety","cabin-eye","cabin-compiled","cabin-yard","cabin-vista","landing","wayside"]){
 const p="tests/m02-r20-"+name+".local.mjs";assert.equal(hash(p),checks[p],p);assert(!final[p]);copy(p,join(target,p));harness[p]=hash(p);
}
write(join(scratch,"integrated-files.json"),enc({...final,...harness}));
const record={status:"PASS",scope:"Independent P0 14 + M02 runtime. No renderer or startup.",sourceCount:797,baseFingerprint:pre.baseFingerprint,
 p0:{commit:"7ee4e106d897eaca7d7da8b48dea2b1641c50a6f",parent:"8b019b5389eec305bc73e06275aa16210ddd1596",tree:"b82e2cf519c83ae25495c005239e9d51847890d3",stages,inventory,sourceCount:Object.keys(files).length,sourceFingerprint:pre.p0Fingerprint},
 m02:{layers,overlaps,resolution:"Commuting source hunks and exact build wrapper composition",files:changes,patchSHA256:hash(staged)},
 candidateFingerprint:fingerprint(final),candidateCount:Object.keys(final).length,harness,patchReplay:"forward and reverse verified by SHA256",newTrackMetres:0,
 edge:"NOT RUN",android:"NOT RUN",build:"next stage"};
write(out,patch);write(receipt,enc(record));console.log(JSON.stringify({target,count:record.candidateCount,changed:m02.size,digest:record.candidateFingerprint,patch:record.m02.patchSHA256,bytes:patch.length}));
