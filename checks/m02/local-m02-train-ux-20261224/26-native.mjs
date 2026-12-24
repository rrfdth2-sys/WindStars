// Run targeted Node regressions serially against the complete emitted host.
import fs from "node:fs";
import {spawnSync} from "node:child_process";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
const root="Unified-Core-7ee4e10-M02",d="checks/m02/local-m02-train-ux-20261224/",json=p=>JSON.parse(fs.readFileSync(p));
const build=json(d+"25-build.json").inventory;
const scripts=[["speed","tests/m02-r20-speed-controller.local.mjs"],["wayside","tests/m02-r20-speed-entry.local.mjs","evidence/web-core","--wayside"],["cabin","tests/m02-r20-speed-entry.local.mjs","evidence/web-core","--cabin-still"],["mine","tests/m02-r20-summon-native.local.mjs","evidence/web-core","--cabin-mine"]];
let failed=false;
for(const [tag,...args] of scripts){
 const output=d+"26-"+tag+".json";
 const hash=createHash("sha256").update(fs.readFileSync(root+"/"+args[0])).digest("hex");
 if(fs.existsSync(output)){const r=json(output);assert.equal(r.sha256,hash);assert.deepEqual(r.candidate,build);continue;}
 const r=spawnSync(process.execPath,args,{cwd:root,windowsHide:true,encoding:"utf8",maxBuffer:3000000,
  env:{...process.env,UV_THREADPOOL_SIZE:"1",GOMAXPROCS:"1",NODE_OPTIONS:"--v8-pool-size=1"}});
 if(r.status!==0){
   failed=true;console.error(tag,r.status,r.stderr.split("\n").filter(l=>l.length<800).slice(-15).join("\n"));continue;
 }
 const stdout=JSON.parse(r.stdout.trim());assert.equal(stdout.status,tag==="wayside"?"PASS_GROUNDED_REBOARD":"PASS",tag);
 if(tag!=="speed")assert.deepEqual(stdout.build,build);
 const body=JSON.stringify({node:process.version,cmd:["node",...args],sha256:hash,candidate:build,exit:r.status,stdout,
   stderr:r.stderr.replace(/\(node:\d+\)/g,"(node:PID)").trim()},null,2)+"\n";
 assert(!/[A-Z]:\\\\|Users[\\/]/i.test(body));
 fs.writeFileSync(output,body,{flag:"wx"});console.log(tag,r.status,stdout.status,body.length);
}
if(failed)process.exitCode=1;
