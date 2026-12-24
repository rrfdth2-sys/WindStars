// Re-run the donor's exact native probes on C's two runtime files, resolving shared Rapier one directory up.
import fs from "node:fs";import {spawnSync} from "node:child_process";import {resolve,dirname,join,relative} from "node:path";import assert from "node:assert/strict";import {createHash} from "node:crypto";
const read=p=>fs.readFileSync(p),str=p=>read(p).toString(),json=p=>JSON.parse(read(p)),sha=b=>createHash("sha256").update(b).digest("hex"),hash=p=>sha(read(p)),blob=b=>createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
const d="checks/m02/local-m02-train-ux-20261224/",base="Map-AB-16-R20",dest="Map-Clear-18-R20",root="evidence/map-p018/",p0="../P0-Performance/checks/p0/";
const write=(p,b)=>{fs.mkdirSync(dirname(p),{recursive:true});fs.writeFileSync(p,b,{flag:"wx"})},out=(p,b)=>write(p,JSON.stringify(b,null,2)+"\n");

const src=p0+"18-parked/changes.patch";
assert.equal(blob(read(src)),"220a6d2e13ed0004861dfe0aac47e6a8efba88f3");
const p=str(src).split(/(?=diff --git )/).find(x=>x.startsWith("diff --git a/tests/p0-memo-native.mjs "));
const s=p.slice(p.indexOf("\n+//")+1).split("\n").filter(x=>x.startsWith("+")).map(x=>x.slice(1)).join("\n")+"\n";
assert.equal(blob(Buffer.from(s)),"c9186fa39ae2080dd863a60fd8b245ec2e79719d");
const adjusted=s.replace('realpathSync("node_modules/','realpathSync("../node_modules/');
assert.notEqual(adjusted,s);
const file="evidence/p0-memo-native.mjs",test=join(dest,file);
if(!fs.existsSync(test))write(test,adjusted);assert.equal(str(test),adjusted);
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^(?:VITE_|WS_)/i.test(k)));
const r=spawnSync(process.execPath,[file],{cwd:dest,env,encoding:"utf8",windowsHide:true,maxBuffer:2000000});
if(r.status!==0){console.error(r.stdout.slice(-500),r.stderr.slice(-800));process.exit(r.status??1)}
const raw=JSON.parse(r.stdout);assert.equal(raw.status,"PASS");assert.equal(raw.a.version,"0.17.3");
assert.deepEqual(raw.a.events,raw.b.events);assert(raw.a.receiverActive&&raw.b.receiverActive&&raw.b.calls<raw.a.calls);
assert(!/Users[\\/]|\b[a-z]:[\\/]/i.test(r.stdout));const path=d+"36-native.json";
if(!fs.existsSync(path))write(path,r.stdout);else assert.deepEqual(json(path),raw);
console.log(raw.status,raw.b.events.length,raw.a.calls,raw.b.calls,raw.b.blockedRequests);
