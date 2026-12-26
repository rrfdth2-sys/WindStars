// From a clean unpacked R20 source/ directory. Existing source and assets are read-only.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {createRequire} from "node:module";
import {spawnSync} from "node:child_process";
import {cpSync,existsSync,lstatSync,mkdirSync,readFileSync as read,readdirSync,writeFileSync as write} from "node:fs";
import {dirname,join,relative,resolve,sep} from "node:path";
import {fileURLToPath} from "node:url";
const src=process.cwd(),stage=dirname(fileURLToPath(import.meta.url)),inputs=resolve(src,"../inputs");
const [mode,path]=process.argv.slice(2);
assert(["--coach","--off","--base"].includes(mode)&&path,"node 47-build.mjs --coach|--off|--base NEW_RUN_DIR");
const enabled=mode==="--coach",run=resolve(path),copy=join(run,"source"),web=join(run,"web");
assert(!existsSync(run)&&!run.startsWith(src+sep)&&!run.startsWith(inputs+sep),"use a new sibling directory");
const sha=b=>createHash("sha256").update(b).digest("hex");
const check=(p,h)=>assert.equal(sha(read(p)),h,p);
const inv=p=>readdirSync(p,{recursive:true}).map(s=>s.replaceAll("\\","/")).sort().flatMap(name=>{
 const file=join(p,name),s=lstatSync(file);assert(!s.isSymbolicLink());
 return s.isFile()?[{name,bytes:s.size,sha256:sha(read(file))}]:[];
});
const digest=a=>sha(JSON.stringify(a));
const req=createRequire(resolve(src,"package.json"));
const lock=JSON.parse(read(resolve("package-lock.json"))).packages;
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^(?:VITE_|WS_)/.test(k)));
Object.assign(env,{WS_PRIVATE_C03_MODEL:join(inputs,"liora.glb"),WS_RECOVERY_SEALED_FORGE:"1",
 WS_M02_UNIFIED_YARD_OPTIN:"1",WS_M02_UNIFIED_YARD_DOCK_OPTIN:"1",WS_M02_UNIFIED_YARD_BENCH_OPTIN:"1",
 WS_M02_UNIFIED_YARD_SEAT_OPTIN:"1",WS_M02_YARD_SHAFT_CLOSED_RECEIVER_OPTIN:"1",WS_M02_YARD_SAFE_RELOAD_OPTIN:"1",
 WS_PRIVATE_M02_COACH:enabled?"1":"0"});
const requiredInputs={
 "field-habitat-v1/districts.json":"5f8dda3f718691496ee73b17378a9d4e8ba35e2ba39e227682b01fe52da21fd4",
 "liora.glb":"c2b450c4da6da32c73ddd0527d7e95f69133e4d8b05be9b4452778aa74aa4588",
 "return.json":"33c3546382de0fc80de75d4b37e500555c8a88d14a4898dff21b6969fe6b0868",
 "shaft.json":"4677cfc2ae3910c69fa8c5bbf40c958051edca38982b0aa26a8a67cb614abd40",
 "flora.json":"6dfcb5e33583a30bc7e730e3010c4a9a2188f3e94e620caf76ce272f26685b5c"
};
for(const [p,h] of Object.entries(requiredInputs))check(join(inputs,p),h);
check(join(src,"src/game.ts"),"9015aef736a75e971b55c2b477b8404bd5f31dc62b82aea86f8d4d897406ba81");
const patches=[
 ["46-walk-climb.patch","a60613827a6e00c8c375591bb34d5c30e28f82e290ced344ebb580a14177e946"],
 ["15.patch","9b4d6bf31b3ec0ab2ddb7113111fe9cb09ca631119a1769b32c629dcd6df5c86"],
 ["22-runtime.patch","2f3919b75ab77d164c73716dae9ff073cc6a0da57c046047c0f80208c343fbf5"],
 ...(mode==="--base"?[]:[["47-coach.patch","ff24437e1eb865eb1b36ef783d03118748650148173b6688d2833f8ff4f640ea"]])
];
for(const [p,h] of patches)check(join(stage,p),h);
mkdirSync(run,{mode:0o700});
cpSync(src,copy,{recursive:true,filter:p=>!/(^|[\\/])(?:node_modules|\.git|\.vite|dist|\.env(?:\..*)?)([\\/]|$)/.test(relative(src,p))});
const baseline=inv(copy);
assert.equal(digest(baseline),"291ae52645cd552cc89ee03d559c88c21a6dfc9d6b96f20a540c0070e2d7f856","expected the 2026-12-23 R20 source");
const deps=dirname(dirname(req.resolve("typescript/package.json")));
const versions={};
for(const name of ["typescript","three","@types/three","@dimforge/rapier3d-compat","vite","esbuild","meshoptimizer"]){
 versions[name]=JSON.parse(read(join(deps,name,"package.json"))).version;
 assert.equal(versions[name],lock["node_modules/"+name].version,name);
}
// Copy into the run directory. Vite never writes to shared dependencies.
cpSync(deps,join(run,"node_modules"),{recursive:true,filter:p=>!/(^|[\\/])(?:\.vite|\.vite-temp)([\\/]|$)/.test(relative(deps,p))});
function command(cmd,...args){
 const q=spawnSync(cmd,args,{cwd:copy,env,stdio:"inherit"});if(q.error)throw q.error;assert.equal(q.status,0,cmd+" "+args.join(" "));
}
function patch(n,undo=false){
 const args=["apply","--whitespace=error-all",...(undo?["--reverse"]:[]),...(n==="22-runtime.patch"?["--include=src/**"]:[]),join(stage,n)];
 command("git",args[0],"--check",...args.slice(1));command("git",...args);
}
for(const [p] of patches)patch(p);
check(join(copy,"src/game.ts"),"ddd4b17d4c0b78518e0e938c71f615967133ed6ed0fa38d1da54e6684679ba40");
const source=inv(copy);
assert.equal(source.length,baseline.length+(mode==="--base"?1:3),"unexpected source inventory");
let originProof,saveRegression;
if(mode!=="--base"){
 // The existing L1 runner also exercises raw esbuild, where import.meta.env is absent.
 const check=spawnSync(process.execPath,["tests/u01-v2-scope.mjs"],{cwd:copy,env,encoding:"utf8"});
 assert.equal(check.status,0,(check.stderr??"").slice(-800));
 saveRegression=JSON.parse(check.stdout);
 assert.equal(saveRegression.status,"PASS");assert.equal(saveRegression.cases.length,30);
 const es=createRequire(join(copy,"package.json"))("esbuild");
 const {outputFiles}=es.buildSync({entryPoints:[join(copy,"src/core/u01-v2-copy.ts")],bundle:true,format:"esm",platform:"node",
   define:{"import.meta.env":JSON.stringify({VITE_WS_M02_UNIFIED:"1",WS_PRIVATE_M02_COACH:enabled?"1":"0"})},write:false});
 const {prepareV2Copy}=await import("data:text/javascript;base64,"+Buffer.from(outputFiles[0].contents).toString("base64"));
 const origin="http://127.0.0.1:4747/",app="https://appassets.androidplatform.net/index.html";
 const allow=enabled?[origin,origin+"index.html"]:[app];
 const deny=[...(enabled?[app]:[origin,origin+"index.html"]),origin+"?coach=1",origin+"index.html#x",
   origin+"preview.html","http://localhost:4747/","http://127.0.0.1:4748/"];
 const reads=[];
 const blank={length:0,getItem:k=>{reads.push(k);return null;},setItem:()=>assert.fail("unexpected write before confirmation")};
 for(const href of deny)assert.throws(()=>prepareV2Copy(blank,href),/存档保护/);
 assert.deepEqual(reads,[],"wrong origin must fail before any slot read");
 for(const href of allow)assert(prepareV2Copy(blank,href).book.writable);
 if(enabled)assert(reads.length&&reads.every(k=>k.startsWith("windstars.m02-coach47.")));
 originProof={allow,deny,blockedBeforeSlotRead:true};
}
command(process.execPath,join(run,"node_modules/typescript/bin/tsc"),"--noEmit","-p","tsconfig.json");
command(process.execPath,"tools/m02-unified-web.mjs",...["field-habitat-v1","return.json","shaft.json","flora.json"].map(n=>join(inputs,n)),web);
const result=JSON.parse(read(web+".receipt.json")).result,files=inv(web);
assert.equal(digest(files),result.sha256);
const js=files.filter(f=>f.name.endsWith(".js")).map(f=>read(join(web,f.name),"utf8")).join("\n");
for(const label of ["召唤客车","m02Coach","返回银岭","仅允许本机银岭客车入口","观景模式","windstars.m02-coach47."])
 assert.equal(js.includes(label),enabled,label);
for(const [p] of patches.toReversed())patch(p,true);
assert.deepEqual(inv(copy),baseline,"reverse must leave every source byte unchanged");
const proof={mode,originProof,saveRegression,requiredInputs,baselineCount:baseline.length,compiledCount:source.length,saveScope:enabled?"windstars.m02-coach47. · isolated v2 only, no original slot import":"original offline candidate",node:process.version,versions,patches:Object.fromEntries(patches),base:digest(baseline),
 changed:source.filter(f=>!baseline.some(g=>f.name===g.name&&f.sha256===g.sha256)),
 compiledSource:digest(source),typecheck:true,reversed:true,result,
 assets:files.filter(f=>!f.name.startsWith("assets/")&&f.name!=="index.html")};
write(join(run,"47-build.json"),JSON.stringify(proof,null,2)+"\n",{flag:"wx",mode:0o600});
console.log(mode,result,"reverse verified",enabled?"node "+join(stage,"47-serve.mjs")+" "+web:"");
