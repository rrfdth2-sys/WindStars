// Run inside an isolated, augmented R8 source copy. Only the original unsigned Web build is used.
import {resolve,join} from "node:path";
import {existsSync} from "node:fs";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {pins,buildEnv,inventory,json} from "./pins.mjs";
const [recovery,out,kind="off",plan]=process.argv.slice(2);
assert(recovery&&out&&["off","on","compare"].includes(kind),"RECOVERY NEW_WEB_DIR [off | on PLAN | compare PLAN]");
const root=resolve(recovery),target=resolve(out);
assert(!existsSync(target)&&!existsSync(target+".receipt.json"),"Use a new destination.");
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^(?:VITE_)?WS_/.test(k)));
Object.assign(env,buildEnv,{GOMAXPROCS:"1",WS_PRIVATE_C03_MODEL:join(root,"c03-donor/model/liora.glb")});
if(kind!=="off"){
  assert(plan,"A reviewed Forge plan is required");
  env.WS_M04_A_MODE=kind;
  env.WS_M04_A_PLAN=resolve(plan);
}else assert(!plan);
const run=spawnSync(process.execPath,["tools/m02-unified-web.mjs",...["field-habitat-v1","return.json","shaft.json","flora.json"].map(p=>join(root,p)),target],
  {env,stdio:"inherit"});
assert.equal(run.status,0,"R8 unified entry failed");
const actual=inventory(target);assert.deepEqual(actual,json(target+".receipt.json").result);
if(kind==="off")assert.equal(actual.sha256,pins.r8,"Default output must match R8 ON before M04");
else assert.notEqual(actual.sha256,pins.r8,"Missing explicit candidate");
console.log("M04-A",kind,actual);
