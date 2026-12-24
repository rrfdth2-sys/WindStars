// Build once from the verified private R20 entry. No browser, signing or publishing.
import fs from "node:fs";
import {createHash} from "node:crypto";
import {spawnSync} from "node:child_process";
import {resolve,join} from "node:path";
import {pathToFileURL} from "node:url";
import assert from "node:assert/strict";
const mode="memo",core="Map-Clear-18-R20",d="checks/m02/local-m02-train-ux-20261224/",file=d+"36-memo.json",tag="evidence/web-memo";
const get=p=>JSON.parse(fs.readFileSync(p)),hash=p=>createHash("sha256").update(fs.readFileSync(p)).digest("hex");
const baseline=get(d+"33-joint.json"),engine=get(d+"27-map.json"),before={pins:baseline.originalInputs};
const inventory=get(core+"/evidence/input-files.json"),order=get(d+"36-stage.json");
assert.equal(hash(d+"33-joint.json"),"237d0f518bcf2ceaf29002a17df3e91625fc5e14790656d33dc1e19232776184");
assert.equal(order.output,"112aaba32af5058ea80aa2ee016e89b3e117889e998b131cb0ed1f55a3825fa2");assert.equal(baseline.inputTreeSHA256,order.input);assert.equal(order.stage17,false);
assert(!fs.existsSync(core+"/src/world/solver-regions.ts"));
assert.equal(hash(d+"36-runtime.patch"),order.patch);
assert.equal(createHash("sha256").update(JSON.stringify(Object.entries(inventory).sort(([a],[b])=>a<b?-1:a>b?1:0))).digest("hex"),order.output);
for(const [p,h] of Object.entries(inventory))assert.equal(hash(join(core,p)),h,p);
for(const [p,h] of Object.entries(before.pins))assert.equal(hash("../../"+p),h,p);
const allFlags={...baseline.flags,VITE_WS_PRIVATE_P0_CLEAR_MEMO:"1"},physics=true,render=true;
assert.equal(allFlags.VITE_WS_PRIVATE_P0_FINE_SEALED,"1");assert.equal(allFlags.VITE_WS_PRIVATE_P0_LOCAL_INDEX,"1");
assert.equal(allFlags.VITE_WS_PRIVATE_M03_STATIC_SUBMIT,"1");assert.equal(allFlags.VITE_WS_PRIVATE_M04_MAP,"abd");
assert(!allFlags.VITE_WS_PRIVATE_P0_SOLVER_REGIONS&&!allFlags.VITE_WS_ANDROID_RAIL_PREVIEW);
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
const active=verify(web),prior=verify(resolve("Map-AB-16-R20/evidence/web-joint"));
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
const oldJS=prior.inv.filter(f=>f.name.endsWith(".js")).map(f=>fs.readFileSync(join("Map-AB-16-R20/evidence/web-joint",f.name),"utf8")).join("\n");
const marker=".intersectsShape(",hits=s=>s.split(marker).length-1;
const memoEvidence={marker,prior:hits(oldJS),current:hits(js)};
assert.equal(memoEvidence.current,memoEvidence.prior+1,"negative check absent from built map");
assert(!js.includes("__p0SolverRead"));
const result={status:"PASS",scope:"Full map B plus P0-18 only, no solver regions",memoEvidence,patch:order.patch,mode,additions,base:order.base,p0:engine.p0,
 originalInputs:before.pins,model:"liora.glb",flags:allFlags,tsc:types,tscExit:0,entry,args:[...parts,tag],buildExit:0,node:process.version,
 inputTreeSHA256:sha(JSON.stringify(Object.entries(inventory).sort(([a],[b])=>a<b?-1:a>b?1:0))),inputFiles:Object.keys(inventory).length,
 versions:Object.fromEntries(["three","vite","typescript","@dimforge/rapier3d-compat"].map(n=>[n,get("node_modules/"+n+"/package.json").version])),
 source:src,markers,artifacts:active.probe.entry,inventory:active.receipt.result,retainedAssets:sealed(active).length,
 retainedSHA256:sha(JSON.stringify(sealed(active))),priorNonCode:prior.receipt.result.sha256,receiptSHA256:hash(receipt),
 previousR20AssetsUnchanged:true,publicRoute:false,newTrackM:0,edge:"NOT RUN",android:"NOT RUN",renderedFPS:"HOLD"};
const clean=JSON.stringify(result,null,2)+"\n";assert(!/[A-Z]:\\\\|Users[\\/]/i.test(clean),"private path");
if(!checks)fs.writeFileSync(file,clean,{flag:"wx"});else if(fs.existsSync(file))assert.deepEqual(get(file),result);
console.log(JSON.stringify({status:result.status,build:result.inventory,retainedAssets:result.retainedAssets,artifacts:result.artifacts}));
