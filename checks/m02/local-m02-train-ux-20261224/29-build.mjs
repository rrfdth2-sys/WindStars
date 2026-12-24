// Build once from the verified private R20 entry. No browser, signing or publishing.
import fs from "node:fs";
import {createHash} from "node:crypto";
import {spawnSync} from "node:child_process";
import {resolve,join} from "node:path";
import {pathToFileURL} from "node:url";
import assert from "node:assert/strict";
const mode=process.argv[2]??"off";
assert(["off","m03c","ab","abd"].includes(mode));
const core="Unified-Map-7ee4e10-M02",d="checks/m02/local-m02-train-ux-20261224/",file=d+"29-ordered-"+mode+".json",tag="evidence/web-ordered-"+mode;
const get=p=>JSON.parse(fs.readFileSync(p)),hash=p=>createHash("sha256").update(fs.readFileSync(p)).digest("hex");
const baseline=get(d+"25-build.json"),engine=get(d+"27-map.json"),before={pins:baseline.originalInputs};
const inventory=get(core+"/evidence/ordered-files.json");
const order=get(d+"29-order.json");assert.equal(order.tree,"7f5208764ed1689568e8f7535e8b9db8cc894cca250abe9945189a8eca2641a3");
assert.equal(createHash("sha256").update(JSON.stringify(Object.entries(inventory).sort(([a],[b])=>a<b?-1:a>b?1:0))).digest("hex"),order.tree);
for(const [p,h] of Object.entries(inventory))assert.equal(hash(join(core,p)),h,p);
for(const [p,h] of Object.entries(before.pins))assert.equal(hash("../../"+p),h,p);
const allFlags={...baseline.flags};
assert(!allFlags.VITE_WS_PRIVATE_P0_FINE_SEALED&&allFlags.VITE_WS_PRIVATE_P0_YARD_SAMPLES==="1");
if(mode!=="off")Object.assign(allFlags,{VITE_WS_PRIVATE_M03_CREEKWIND_FORK:"1",VITE_WS_PRIVATE_M03_MIRROR_NORTH:"1",
 VITE_WS_PRIVATE_M03_JADE_LINK:"1",VITE_WS_PRIVATE_M04_C:"1"});
if(mode==="ab"||mode==="abd")allFlags.VITE_WS_PRIVATE_M04_MAP=mode;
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
const active=verify(web),prior=verify(resolve("Unified-Core-7ee4e10-M02/evidence/web-core"));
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
const additions=active.inv.filter(f=>f.name.endsWith(".js")&&/assets\/(?:m03-|m04-|m04b-|ridge-|habitat\.plan|rustic-fronts)/.test(f.name)).map(f=>f.name);
for(const [mark,on] of [["m03CreekwindFork",mode!=="off"],["m03MirrorNorth",mode!=="off"],["windstars/m04b/dry-wall",mode==="ab"||mode==="abd"],
 ["windcomb",mode==="ab"||mode==="abd"],["windstars.m04d.session.",mode==="abd"]])assert.equal(js.includes(mark),on,mark);
if(mode==="off")assert.deepEqual(active.receipt.result,baseline.inventory);
const result={status:"PASS",scope:"Ordered R20 private full map entry",order:order.patch,mode,additions,base:engine.base,p0:engine.p0,
 originalInputs:before.pins,model:"liora.glb",flags:allFlags,tsc:types,tscExit:0,entry,args:[...parts,tag],buildExit:0,node:process.version,
 inputTreeSHA256:sha(JSON.stringify(Object.entries(inventory).sort(([a],[b])=>a<b?-1:a>b?1:0))),inputFiles:Object.keys(inventory).length,
 versions:Object.fromEntries(["three","vite","typescript","@dimforge/rapier3d-compat"].map(n=>[n,get("node_modules/"+n+"/package.json").version])),
 source:src,markers,artifacts:active.probe.entry,inventory:active.receipt.result,retainedAssets:sealed(active).length,
 retainedSHA256:sha(JSON.stringify(sealed(active))),priorNonCode:prior.receipt.result.sha256,receiptSHA256:hash(receipt),
 previousR20AssetsUnchanged:true,publicRoute:false,newTrackM:0,edge:"NOT RUN",android:"NOT RUN",renderedFPS:"HOLD"};
const clean=JSON.stringify(result,null,2)+"\n";assert(!/[A-Z]:\\\\|Users[\\/]/i.test(clean),"private path");
if(!checks)fs.writeFileSync(file,clean,{flag:"wx"});else if(fs.existsSync(file))assert.deepEqual(get(file),result);
console.log(JSON.stringify({status:result.status,build:result.inventory,retainedAssets:result.retainedAssets,artifacts:result.artifacts}));
