import fs from "node:fs";import {spawnSync} from "node:child_process";import {resolve,dirname,join,relative} from "node:path";import assert from "node:assert/strict";import {createHash} from "node:crypto";
const read=p=>fs.readFileSync(p),str=p=>read(p).toString(),json=p=>JSON.parse(read(p)),sha=b=>createHash("sha256").update(b).digest("hex"),hash=p=>sha(read(p)),blob=b=>createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
const d="checks/m02/local-m02-train-ux-20261224/",base="Map-Clear-18-R20",dest="Map-D19-R20",root="evidence/map-p019/",p0="../P0-Performance/checks/p0/";
const write=(p,b)=>{fs.mkdirSync(dirname(p),{recursive:true});fs.writeFileSync(p,b,{flag:"wx"})},out=(p,b)=>write(p,JSON.stringify(b,null,2)+"\n");
// Recreate the original test, including the published old ordering hash.
// Resolve local dependencies only AFTER validating the unmodified historical test.
const scratch=fs.mkdtempSync(resolve(root,"wake-")),test="tests/p0-sealed-native.mjs",wake="tests/p0-wake.mjs";
const layers=[["15-fine","fbb7c0075658487c149e2c9c1e753a7546aaf02e"],["16-local","552e96c2f0bcf58dd11034783cd547973f8d4063"],["17-solver","f1695889378645bd3fc28787f60d355ff8e4b9dc"],["19-wake","fe06184b13e514153fb82e45ea1321a347fe0365"]];
const stage=json(d+"39-stage.json");for(const [f,t] of Object.entries(stage.changed))assert.equal(hash(join(dest,f)),t.after);
write(join(scratch,test),read(join(dest,test)));
for(const [folder,h] of layers){
 const n=folder==="19-wake"?wake:test;
 const r=spawnSync("git",["-c","core.autocrlf=false","apply","--whitespace=error-all","--include="+n,resolve(p0+folder+"/changes.patch")],{cwd:scratch,encoding:"utf8",windowsHide:true});
 assert.equal(r.status,0,r.stderr);assert.equal(blob(read(join(scratch,n))),h);
}
const original=str(join(scratch,wake));
const run=original.replace('fs.readFileSync("tests/p0-sealed-native.mjs","utf8")','fs.readFileSync(new URL("./tests/p0-sealed-native.mjs",import.meta.url),"utf8")')
 .replace("input:seen,encoding:",'input:seen.replace(\'realpathSync("node_modules/\',\'realpathSync("../node_modules/\').replace(\'resolve("../../inputs/\',\'resolve("../../../inputs/\'),encoding:');
const path=join(scratch,"run.mjs");write(path,run);
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^(?:VITE_|WS_)/i.test(k)));
const r=spawnSync(process.execPath,[path],{cwd:dest,env,windowsHide:true,encoding:"utf8",maxBuffer:5000000});
if(r.status!==0){console.error(r.stderr.slice(-1350));process.exit(1)}
const proof=JSON.parse(r.stdout);assert.equal(proof.status,"PASS");assert.equal(proof.wakes.length,2);
for(const w of proof.wakes){assert.equal(w.measured,20);assert.equal(w.ix.steps,20);assert.equal(w.indexes,19);assert.equal(w.state.active,52211)}
assert(!/Users[\\/]|\b[a-z]:[\\/]/i.test(r.stdout));const file=d+"39-wake.json";
if(!fs.existsSync(file))write(file,r.stdout);else assert.deepEqual(json(file),proof);
console.log(proof.guard,proof.wakes.map(w=>[w.solverMode,w.measured,w.indexes,w.ix.deferred,w.ix.stepBuilds]),proof.history.on.checks.length);
