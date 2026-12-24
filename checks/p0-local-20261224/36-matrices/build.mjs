// Run from the dedicated Windows P0 root. Reuse the verified full E21 input
// manifest, with identical P0-22/23 flags on each side. No shared source edits.
import fs from "node:fs";
import {createHash} from "node:crypto";
import {resolve,join} from "node:path";
import {spawnSync} from "node:child_process";
import {pathToFileURL} from "node:url";
import assert from "node:assert/strict";
const root=resolve("checks/p0/work/36-matrices"),src=join(root,"source"),inputs=resolve("../../inputs");
const read=fs.readFileSync,load=k=>JSON.parse(read(k)),sha=x=>createHash("sha256").update(x).digest("hex");
const record=load("checks/p0/21-local.build.json"),base=load("../M02-Train-UX/checks/m02/local-m02-train-ux-20261224/39-d19.json");
assert.equal(record.input,"504fe296ee23522313e10728f3cc72168f6045c8e606e9210950a502afd2bd66");
for(const [p,h] of Object.entries(base.originalInputs))assert.equal(sha(read("../../"+p)),h,p);
const {verify}=await import(pathToFileURL(join(src,"tests/m02-r20-summon-build.local.mjs")));
const nonjs=t=>t.inv.filter(f=>f.name!=="index.html"&&!f.name.endsWith(".js"));
const old=verify(resolve("checks/p0/work/21-local/web"));assert.deepEqual(old.receipt.result,record.inventory);
const expected=load(join(root,"before.json")).inputs;
for(const stage of [load(join(root,"delta.json"))])for(const [k,v] of Object.entries(stage))expected[k]=v.after;
for(const [k,h] of Object.entries(expected))assert.equal(sha(read(join(src,k))),h,k);
const flags={...record.flags,VITE_WS_PRIVATE_P0_CENSUS30:"1",VITE_WS_PRIVATE_P0_FORGE_CIVIL:"1",VITE_WS_PRIVATE_P0_FORGE_ORDINARY:"1",VITE_WS_PRIVATE_P0_DOCK_SWEEP:"1",VITE_WS_PRIVATE_P0_DOCK_LEAVES:"1"};
for(const kind of process.argv.slice(2)){
 assert(["query","opt"].includes(kind));
 const web=join(root,kind),tmp=join(root,"tmp-"+kind);
 assert(!fs.existsSync(web));fs.mkdirSync(tmp,{recursive:true});
 const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^(?:VITE_|WS_)/i.test(k)));
 const enabled={...flags,VITE_WS_PRIVATE_P0_STATION_SELF:"1",VITE_WS_PRIVATE_P0_RENDER34:"1",VITE_WS_PRIVATE_M03_WATER_SAMPLES:"1",...kind==="opt"?{VITE_WS_PRIVATE_M03_FRAME_MATRICES:"1"}:{}};
 Object.assign(env,enabled,{TMP:tmp,TEMP:tmp,UV_THREADPOOL_SIZE:"1",GOMAXPROCS:"1",NODE_OPTIONS:"--v8-pool-size=1",WS_PRIVATE_C03_MODEL:join(inputs,"liora.glb")});
 assert.deepEqual(enabled,{...load("checks/p0/work/35-water/opt.build.json").flags,...kind==="opt"?{VITE_WS_PRIVATE_M03_FRAME_MATRICES:"1"}:{}});
 const args=["tools/m02-unified-web.mjs",...["field-habitat-v1","return.json","shaft.json","flora.json"].map(p=>join(inputs,p)),web];
 const r=spawnSync(process.execPath,args,{cwd:src,env,windowsHide:true,encoding:"utf8",maxBuffer:8000000});
 if(r.status!==0){console.error(r.stdout?.slice(-420),r.stderr?.slice(-1450),r.error?.message);throw Error("Build failed")}
 const result=verify(web);assert.deepEqual(nonjs(result),nonjs(old));
 const evidence={kind,input:record.input,filesChecked:Object.keys(expected).length,localInputPins:Object.keys(base.originalInputs).length,
   flags:enabled,inventory:result.receipt.result,noncode:nonjs(result).length,noncodeSHA256:sha(JSON.stringify(nonjs(result)))};
 fs.writeFileSync(join(root,kind+".build.json"),JSON.stringify(evidence,null,2)+"\n",{flag:"wx"});
 console.log(kind,evidence.inventory,evidence.noncode);
}
