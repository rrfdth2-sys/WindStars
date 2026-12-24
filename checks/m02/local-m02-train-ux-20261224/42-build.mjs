// Build once from the verified private R20 entry. No browser, signing or publishing.
import fs from "node:fs";
import {createHash} from "node:crypto";
import {spawnSync} from "node:child_process";
import {resolve,join} from "node:path";
import {pathToFileURL} from "node:url";
import assert from "node:assert/strict";
const on=process.argv.includes("--experiment"),mode=on?"e21":"off",core="Map-E21-R20",d="checks/m02/local-m02-train-ux-20261224/",file=d+"42-"+mode+".json",tag="evidence/web-"+mode;
const get=p=>JSON.parse(fs.readFileSync(p)),hash=p=>createHash("sha256").update(fs.readFileSync(p)).digest("hex");
const baseline=get(d+"39-d19.json"),engine=get(d+"27-map.json"),before={pins:baseline.originalInputs};
const inventory=get(core+"/evidence/input-files.json"),order=get(d+"42-stage.json");
assert.equal(hash(d+"39-d19.json"),"939d6c3325cb9210398e608a1da2b050d11d49cfaebe1daa5d3a25d50b0c2e0b");
assert.equal(order.output,"c69ebda4c67602a85c933f792e90744099a2127ff247f9588dddf0e3315ef562");assert.equal(baseline.inputTreeSHA256,order.input);assert(order.stage21&&order.frameMatrices&&!order.mirrorSubmit);
assert(fs.existsSync(core+"/src/world/solver-regions.ts"));
assert.equal(hash(d+"42-runtime.patch"),order.patch);
assert.equal(createHash("sha256").update(JSON.stringify(Object.entries(inventory).sort(([a],[b])=>a<b?-1:a>b?1:0))).digest("hex"),order.output);
for(const [p,h] of Object.entries(inventory))assert.equal(hash(join(core,p)),h,p);
for(const [p,h] of Object.entries(before.pins))assert.equal(hash("../../"+p),h,p);
assert.equal(baseline.flags.VITE_WS_PRIVATE_P0_CLEAR_MEMO,"1");
const allFlags={...baseline.flags},physics=true,render=true;
assert(!allFlags.VITE_WS_PRIVATE_M03_MIRROR_SUBMIT&&!allFlags.VITE_WS_PRIVATE_P0_LOCAL_RAYS&&!allFlags.VITE_WS_PRIVATE_M03_FRAME_MATRICES);
if(on)Object.assign(allFlags,{VITE_WS_PRIVATE_P0_LOCAL_RAYS:"1",VITE_WS_PRIVATE_M03_FRAME_MATRICES:"1"});
assert.equal(allFlags.VITE_WS_PRIVATE_P0_FINE_SEALED,"1");assert.equal(allFlags.VITE_WS_PRIVATE_P0_LOCAL_INDEX,"1");
assert.equal(allFlags.VITE_WS_PRIVATE_M03_STATIC_SUBMIT,"1");assert.equal(allFlags.VITE_WS_PRIVATE_M04_MAP,"abd");
assert(allFlags.VITE_WS_PRIVATE_P0_SOLVER_REGIONS==="1"&&!allFlags.VITE_WS_ANDROID_RAIL_PREVIEW);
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
const active=verify(web),prior=verify(resolve("Map-D19-R20/evidence/web-d19"));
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
for(const mark of ["m03CreekwindFork","m03MirrorNorth","windstars/m04b/dry-wall","windcomb","windstars.m04d.session."])assert(js.includes(mark),mark);
assert.equal(js.includes("__p0LocalRead"),physics);assert.equal(js.includes("m03.static-submit"),render);
assert.deepEqual(prior.receipt.result,baseline.inventory);
const oldJS=prior.inv.filter(f=>f.name.endsWith(".js")).map(f=>fs.readFileSync(join("Map-D19-R20/evidence/web-d19",f.name),"utf8")).join("\n");
const marker=".intersectsShape(",hits=s=>s.split(marker).length-1;
const memoEvidence={marker,prior:hits(oldJS),current:hits(js)};
assert.equal(memoEvidence.current,memoEvidence.prior,"negative check absent from built map");
assert(js.includes("__p0SolverRead")&&oldJS.includes("__p0SolverRead"));
if(!on){
 assert.deepEqual(active.receipt.result,baseline.inventory,"OFF hash");
 assert.deepEqual(active.inv,prior.inv,"OFF inventory");
 for(const f of active.inv)assert(fs.readFileSync(join(web,f.name)).equals(fs.readFileSync(join("Map-D19-R20/evidence/web-d19",f.name))),f.name);
}else{
 assert.notEqual(active.receipt.result.sha256,baseline.inventory.sha256);
 const count=(s,m)=>s.split(m).length-1;
 for(const marker of [".matrixWorldAutoUpdate", "1.000001"])assert(count(js,marker)>count(oldJS,marker),marker);
}
const result={status:"PASS",scope:"D19 plus optional P0-21 and M03 Q1 frame matrices",memoEvidence,patch:order.patch,mode,additions,base:order.base,p0:engine.p0,
 originalInputs:before.pins,model:"liora.glb",flags:allFlags,tsc:types,tscExit:0,entry,args:[...parts,tag],buildExit:0,node:process.version,
 inputTreeSHA256:sha(JSON.stringify(Object.entries(inventory).sort(([a],[b])=>a<b?-1:a>b?1:0))),inputFiles:Object.keys(inventory).length,
 versions:Object.fromEntries(["three","vite","typescript","@dimforge/rapier3d-compat"].map(n=>[n,get("node_modules/"+n+"/package.json").version])),
 source:src,markers,artifacts:active.probe.entry,inventory:active.receipt.result,retainedAssets:sealed(active).length,
 retainedSHA256:sha(JSON.stringify(sealed(active))),priorNonCode:prior.receipt.result.sha256,receiptSHA256:hash(receipt),
 previousR20AssetsUnchanged:true,publicRoute:false,newTrackM:0,edge:"NOT RUN",android:"NOT RUN",renderedFPS:"HOLD"};
const clean=JSON.stringify(result,null,2)+"\n";assert(!/[A-Z]:\\\\|Users[\\/]/i.test(clean),"private path");
if(!checks)fs.writeFileSync(file,clean,{flag:"wx"});else if(fs.existsSync(file))assert.deepEqual(get(file),result);
console.log(JSON.stringify({status:result.status,build:result.inventory,retainedAssets:result.retainedAssets,artifacts:result.artifacts}));
