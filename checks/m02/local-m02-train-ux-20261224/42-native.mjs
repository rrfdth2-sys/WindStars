import fs from "node:fs";import {spawnSync} from "node:child_process";import {resolve,dirname,join,relative} from "node:path";import assert from "node:assert/strict";import {createHash} from "node:crypto";
const read=p=>fs.readFileSync(p),str=p=>read(p).toString(),json=p=>JSON.parse(read(p)),sha=b=>createHash("sha256").update(b).digest("hex"),hash=p=>sha(read(p)),blob=b=>createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
const d="checks/m02/local-m02-train-ux-20261224/",base="Map-D19-R20",dest="Map-E21-R20",root="evidence/map-p021/",p0="../P0-Performance/checks/p0/",m3="../M03-Exploration-Art/checks/m03-frame-matrices/";
const write=(p,b)=>{fs.mkdirSync(dirname(p),{recursive:true});fs.writeFileSync(p,b,{flag:"wx"})},out=(p,b)=>write(p,JSON.stringify(b,null,2)+"\n");
// Recreate the original test, including the published old ordering hash.
// Resolve local dependencies only AFTER validating the unmodified historical test.
const scratch=fs.mkdtempSync(resolve(root,"wake-")),test="tests/p0-sealed-native.mjs",wake="tests/p0-wake.mjs";
const layers=[["15-fine","fbb7c0075658487c149e2c9c1e753a7546aaf02e"],["16-local","552e96c2f0bcf58dd11034783cd547973f8d4063"],["17-solver","f1695889378645bd3fc28787f60d355ff8e4b9dc"],["19-wake","fe06184b13e514153fb82e45ea1321a347fe0365"]];
const stage=json(d+"42-stage.json");for(const [f,t] of Object.entries(stage.changed))assert.equal(hash(join(dest,f)),t.after);
write(join(scratch,test),read(join(dest,test)));
for(const [folder,h] of layers){
 const n=folder==="19-wake"?wake:test;
 const r=spawnSync("git",["-c","core.autocrlf=false","apply","--whitespace=error-all","--include="+n,resolve(p0+folder+"/changes.patch")],{cwd:scratch,encoding:"utf8",windowsHide:true});
 assert.equal(r.status,0,r.stderr);assert.equal(blob(read(join(scratch,n))),h);
}
const original=str(join(scratch,wake));
const run=original.replace('fs.readFileSync("tests/p0-sealed-native.mjs","utf8")','fs.readFileSync(new URL("./tests/p0-sealed-native.mjs",import.meta.url),"utf8")')
 .replace("input:seen,encoding:",'input:seen.replace(\'realpathSync("node_modules/\',\'realpathSync("../node_modules/\').replace(\'resolve("../../inputs/\',\'resolve("../../../inputs/\'),encoding:');

const patch=str(p0+"21-queries/changes.patch"),part=patch.split(/(?=diff --git )/).find(x=>x.startsWith("diff --git a/tests/p0-ray-native.mjs "));
const source=part.slice(part.indexOf("\n+//")+1).split("\n").filter(x=>x.startsWith("+")).map(x=>x.slice(1)).join("\n")+"\n";
assert.equal(blob(Buffer.from(source)),"991355f80f51af376ba097fe97a5d8cfceedfb07");
assert.equal(sha(original),"27ccaeba3ae4ac47bc0769954f7249ff50d78b39c305aecb7ccdc0b61876a172");
const added='define:{"import.meta.env.VITE_WS_PRIVATE_P0_LOCAL_RAYS":\'"1"\',__WS_PRIVATE_CREEK__:';
const point="const seen=before.replace(";
const loaded=run.replace(point,"const seen=before.replace('define:{__WS_PRIVATE_CREEK__:',"+JSON.stringify(added)+").replace(");
assert(loaded.includes("VITE_WS_PRIVATE_P0_LOCAL_RAYS"));assert.equal(loaded.split('assert.equal(ix.steps,state.steps);').length,3);
const path=join(scratch,"run.mjs");write(path,loaded);
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^(?:VITE_|WS_)/i.test(k)));
const cmd=f=>{const r=spawnSync(process.execPath,[f],{cwd:dest,env,windowsHide:true,encoding:"utf8",maxBuffer:5000000});assert.equal(r.status,0,r.stderr.slice(-1300));return r.stdout};
const ray=join(dest,"evidence/ray-native.mjs");
const probe=source.split('const wake=read("tests/p0-wake.mjs");')[0].replace('"../node_modules/', '"../../node_modules/')+'\nconsole.log("M02JSON "+JSON.stringify(result));\n';
if(!fs.existsSync(ray))write(ray,probe);assert.equal(str(ray),probe);
const result=JSON.parse(cmd(resolve(ray)).split("M02JSON ")[1]);assert.equal(result.on.length,10);
const proof=JSON.parse(cmd(path));assert.equal(proof.status,"PASS");assert.deepEqual(proof,json(d+"39-wake.json"));
result.ordered={prior:hash(d+"39-wake.json"),exact:true,wake:proof.wakes.map(w=>[w.measured,w.ix.steps,w.indexes,w.state.active]),last:proof.history.on.history.at(-1).state.steps,count:proof.history.on.checks.length};
const p=d+"42-native.json";if(!fs.existsSync(p))out(p,result);else assert.deepEqual(json(p),result);console.log(result.on.length,result.ordered);
