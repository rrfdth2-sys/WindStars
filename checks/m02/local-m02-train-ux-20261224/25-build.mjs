// Build once from the verified private R20 entry. No browser, signing or publishing.
import fs from "node:fs";
import {createHash} from "node:crypto";
import {spawnSync} from "node:child_process";
import {resolve,join} from "node:path";
import {pathToFileURL} from "node:url";
import assert from "node:assert/strict";
const core="Unified-Core-7ee4e10-M02",d="checks/m02/local-m02-train-ux-20261224/",file=d+"25-build.json",tag="evidence/web-core";
const get=p=>JSON.parse(fs.readFileSync(p)),hash=p=>createHash("sha256").update(fs.readFileSync(p)).digest("hex");
const before=get("evidence/core-p014/before.json"),engine=get(d+"23-source.json"),input=get(d+"24-input.json");
const inventory=get("evidence/core-p014/integrated-files.json");
assert.equal(inventory["src/main.ts"],input.sha256Before);inventory["src/main.ts"]=input.sha256After;
for(const [p,h] of Object.entries(inventory))assert.equal(hash(join(core,p)),h,p);
for(const [p,h] of Object.entries(before.pins))assert.equal(hash("../../"+p),h,p);
const allFlags={
 WS_P0_LOCAL:"1",WS_P0_AUDIT:"0",WS_RECOVERY_SEALED_FORGE:"1",WS_M02_UNIFIED_YARD_OPTIN:"1",
 WS_M02_UNIFIED_YARD_DOCK_OPTIN:"1",WS_M02_UNIFIED_YARD_BENCH_OPTIN:"1",WS_M02_UNIFIED_YARD_SEAT_OPTIN:"1",
 WS_M02_YARD_SHAFT_CLOSED_RECEIVER_OPTIN:"1",WS_M02_YARD_SAFE_RELOAD_OPTIN:"1",
 VITE_WS_PRIVATE_FULL_PERF:"1",VITE_WS_PRIVATE_P0_SURFACE:"1",VITE_WS_PRIVATE_FORGE_VISUAL_TILES:"1",
 VITE_WS_PRIVATE_P0_POINTS:"1",VITE_WS_PRIVATE_P0_PRELOAD:"1",VITE_WS_PRIVATE_P0_STREAM_SYNC:"1",
 VITE_WS_PRIVATE_P0_SEALED_CELLS:"1",VITE_WS_PRIVATE_P0_GROUND_PAGES:"1",VITE_WS_PRIVATE_P0_RESTORE_CELLS:"1",
 VITE_WS_PRIVATE_P0_GROUND_COVER:"1",VITE_WS_PRIVATE_P0_YARD_SAMPLES:"1",VITE_WS_PRIVATE_YARD_PRESENTATION:"1",
 WS_PRIVATE_R20_RIDER_SPEED:"1",WS_PRIVATE_R20_SAFE_BOARDING:"1",WS_PRIVATE_R20_CABIN_VIEW:"1"};
const parts=["field-habitat-v1","return.json","shaft.json","flora.json"],root=resolve("../../inputs");
const web=resolve(core,tag),tmp=resolve(core,"evidence/work");
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^(?:VITE_|WS_)/i.test(k)));
Object.assign(env,allFlags,{TMP:tmp,TEMP:tmp,UV_THREADPOOL_SIZE:"1",GOMAXPROCS:"1",NODE_OPTIONS:"--v8-pool-size=1",WS_PRIVATE_C03_MODEL:join(root,"liora.glb")});
const types=["../node_modules/typescript/bin/tsc","--noEmit","--pretty","false","--incremental","false"];
const entry="tools/m02-unified-web.mjs",seq=[types,[entry,...parts.map(p=>join(root,p)),web]];
const receipt=web+".receipt.json",checks=process.argv.includes("--verify");
if(!checks){
 assert(!fs.existsSync(web)&&!fs.existsSync(receipt)&&!fs.existsSync(file));
 fs.mkdirSync(tmp,{recursive:true});
 for(const args of seq){
  const r=spawnSync(process.execPath,args,{env,cwd:core,windowsHide:true,encoding:"utf8",maxBuffer:8000000});
  if(r.status!==0){console.error(r.stdout.slice(-760),r.stderr.slice(-1000));throw Error("failed "+args[0]);}
  console.log(args[0],r.status);
 }
}
const {verify,sha}=await import(pathToFileURL(resolve(core,"tests/m02-r20-summon-build.local.mjs")));
const active=verify(web),prior=verify(resolve("evidence/web-stable-eye"));
const sealed=host=>host.inv.filter(f=>f.name!=="index.html"&&!f.name.endsWith(".js"));
assert.deepEqual(sealed(active),sealed(prior));
const src=active.receipt.source;
for(const key of ["riderSpeed","guardedLanding","cabinView","yardPresentation"])assert(src[key]?.enabled&&src[key].bundleChecked,key);
assert.equal(src.c03Model.sha256,before.pins["inputs/liora.glb"]);
assert.equal(active.inv.find(p=>p.name==="liora.glb").sha256,src.c03Model.sha256);
const [main,dual,yard]=active.probe.entry.map(p=>fs.readFileSync(join(web,p),"utf8"));
const js=active.inv.filter(f=>f.name.endsWith(".js")).map(f=>fs.readFileSync(join(web,f.name),"utf8")).join("\n");
const markers=["m02.ridge-tide.exchange.physical-lab","SUBPIXEL_BITS","SAMPLE_BUFFERS","DEPTH_BITS","p0/points/docked",
 "m02.forge.recovered.closed-survey","windstars.u01-g-m02-unified-copy-v2.","m02SpeedPanel","落脚点已变化，正在返回车内",
 "车内可拖动转头","回到原窗座","m02YardPresentation","Key[WASDZ]"];
for(const key of markers)assert(js.includes(key),"missing "+key);
assert(main.includes("cabinCamera")&&dual.includes("cabinCamera")&&yard.includes("cabinCamera"));
for(const [p,h] of Object.entries(before.pins))assert.equal(hash("../../"+p),h,p);
const result={status:"PASS",scope:"Unified private R20 Web build only",base:"920b0a0a5fef705b3571edf802ad28c7d152f493",p0:engine.p0.commit,
 originalInputs:before.pins,model:"liora.glb",flags:allFlags,tsc:types,tscExit:0,entry,args:[...parts,tag],buildExit:0,node:process.version,
 inputTreeSHA256:sha(JSON.stringify(Object.entries(inventory).sort(([a],[b])=>a<b?-1:a>b?1:0))),inputFiles:Object.keys(inventory).length,
 versions:Object.fromEntries(["three","vite","typescript","@dimforge/rapier3d-compat"].map(n=>[n,get("node_modules/"+n+"/package.json").version])),
 source:src,markers,artifacts:active.probe.entry,inventory:active.receipt.result,retainedAssets:sealed(active).length,
 retainedSHA256:sha(JSON.stringify(sealed(active))),priorNonCode:prior.receipt.result.sha256,receiptSHA256:hash(receipt),
 previousR20AssetsUnchanged:true,publicRoute:false,newTrackM:0,edge:"NOT RUN",android:"NOT RUN",renderedFPS:"HOLD"};
const clean=JSON.stringify(result,null,2)+"\n";assert(!/[A-Z]:\\\\|Users[\\/]/i.test(clean),"private path");
if(!checks)fs.writeFileSync(file,clean,{flag:"wx"});else if(fs.existsSync(file))assert.deepEqual(get(file),result);
console.log(JSON.stringify({status:result.status,build:result.inventory,retainedAssets:result.retainedAssets,artifacts:result.artifacts}));
