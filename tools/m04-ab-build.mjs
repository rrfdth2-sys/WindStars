// Launch only the existing, unsigned R8 Web entry from an isolated candidate directory.
import assert from "node:assert/strict";
import {existsSync,readFileSync} from "node:fs";
import {resolve,join} from "node:path";
import {spawnSync} from "node:child_process";
import {pins,buildEnv,json,hash,inventory} from "./m04-a/pins.mjs";
const [root,out,entry="off"]=process.argv.slice(2);
assert(root&&out&&["off","a","b","ab","abd","tour"].includes(entry),"RECOVERY NEW_WEB_DIR [off|a|b|ab|abd|tour]");
const mode=entry==="tour"?"abd":entry;
const target=resolve(out),base=resolve(root);
assert(!existsSync(target)&&!existsSync(target+".receipt.json"),"Choose a fresh output");
const manifest=json("checks/m04-ab/manifest.json");
for(const [id,h] of Object.entries({...manifest.host,...manifest.modules,...manifest.inputs}))
  assert.equal(hash(readFileSync(id in manifest.inputs?join(base,id):id)),h,"Different input "+id);
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^(?:VITE_)?WS_/.test(k)));
Object.assign(env,buildEnv,{GOMAXPROCS:"1",WS_PRIVATE_C03_MODEL:join(base,"c03-donor/model/liora.glb")});
if(mode.includes("a"))Object.assign(env,{WS_M04_A_MODE:"on",WS_M04_A_PLAN:resolve("checks/m04-a/receipts/pair/habitat.plan.json")});
if(mode.includes("b"))env.WS_M04_B="paired";
if(mode.startsWith("ab"))env.WS_M04_AB_MODE="ab";
if(mode==="abd")Object.assign(env,{WS_M04_D:"1",WS_M04_D_RIDGE:"1"});
if(entry==="tour")env.WS_M04_TOUR="1";
const result=spawnSync(process.execPath,["tools/m02-unified-web.mjs",
  ...["field-habitat-v1","return.json","shaft.json","flora.json"].map(p=>join(base,p)),target],{env,stdio:"inherit"});
assert.equal(result.status,0,"Unified Web failed");
const actual=inventory(target);
assert.deepEqual(actual,json(target+".receipt.json").result);
assert.equal(actual.sha256===pins.r8,mode==="off");
console.log("M04",entry,actual);
