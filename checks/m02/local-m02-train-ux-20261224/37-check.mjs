// Validate immutable source/build hashes and paired production entry evidence. No browser launch.
import fs from "node:fs";import {resolve,join} from "node:path";import assert from "node:assert/strict";import {createHash} from "node:crypto";
const read=p=>fs.readFileSync(p),str=p=>read(p).toString(),json=p=>JSON.parse(read(p)),sha=b=>createHash("sha256").update(b).digest("hex"),hash=p=>sha(read(p)),blob=b=>createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
const d="checks/m02/local-m02-train-ux-20261224/",base="Map-AB-16-R20",dest="Map-Clear-18-R20",root="evidence/map-p018/",p0="../P0-Performance/checks/p0/";

import {pathToFileURL} from "node:url";
const verify=async(folder,id,web)=>{
 const b=json(d+id+".json"),root=resolve(folder,"evidence",web);
 const {verify}=await import(pathToFileURL(resolve(folder,"tests/m02-r20-summon-build.local.mjs")));
 const inv=json(folder+"/evidence/input-files.json");
 for(const [name,digest] of Object.entries(inv))assert.equal(hash(join(folder,name)),digest,name);
 assert.equal(sha(JSON.stringify(Object.entries(inv).sort(([a],[b])=>a<b?-1:a>b?1:0))),b.inputTreeSHA256);
 assert.equal(hash(root+".receipt.json"),b.receiptSHA256);assert.deepEqual(verify(root).receipt.result,b.inventory);
 assert(!b.flags.VITE_WS_PRIVATE_P0_SOLVER_REGIONS&& !fs.existsSync(join(folder,"src/world/solver-regions.ts")));
 assert.equal(b.versions["@dimforge/rapier3d-compat"],"0.17.3");assert.equal(b.retainedAssets,70);
 assert.equal(b.source.closedReturn.authorized,false);assert.equal(b.source.shaft.publicRoute,false);
 return b;
};
const b=await verify(base,"33-joint","web-joint"),c=await verify(dest,"36-memo","web-memo");
assert.equal(b.inventory.sha256,"7fee9d367272cca293138c18841eebe264793f1384bb931995f3e71c94119b6f");
assert.equal(c.inventory.sha256,"eff4e897e2bdb31dd44d60bb725bc2f38fd52d227e45af6221671a9a7042bc36");
assert.deepEqual(c.flags,{...b.flags,VITE_WS_PRIVATE_P0_CLEAR_MEMO:"1"});
assert.equal(c.retainedSHA256,b.retainedSHA256);assert.deepEqual(b.originalInputs,c.originalInputs);
for(const [p,h] of Object.entries(c.originalInputs))assert.equal(hash(join("../..",p)),h,p);
const zip=json(d+"32-package.json").zip;assert.equal(hash(zip.file),zip.sha256);
const stage=json(d+"36-stage.json"),native=json(d+"36-native.json");assert.equal(hash(d+"36-runtime.patch"),stage.patch);
assert.equal(stage.output,c.inputTreeSHA256);assert(stage.restored&&!stage.stage17);
assert.equal(native.status,"PASS");assert.deepEqual(native.a.events,native.b.events);
assert(native.b.receiverActive&&native.b.calls<native.a.calls&&native.b.events.length===26);
for(const [n,k] of Object.entries({repeat:0,"east-repeat":0,moving:46,queued:46,retagged:46,resized:46}))assert.equal(native.b.counts[n],k);
const r=json(d+"37-edge.json"),get=(x,id)=>x.events.find(e=>e.stage===id).data;
assert.equal(r.status,"PASS");assert.equal(r.test,hash(d+"37-test.mjs"));assert.equal(r.cases.length,3);
assert.equal(r.quality,1);assert(!r.adaptive);assert.equal(r.deviceScaleFactor,1);
const [left,right,yard]=r.cases;assert.equal(left.seed,right.seed);
assert.equal(left.mode,"joint");assert.equal(right.mode,"memo");assert.equal(yard.mode,"memo");assert.equal(yard.site,"yard");
const measurements=[];
for(const x of r.cases){
 assert.deepEqual(x.source,(x.mode==="joint"?b:c).inventory);
 assert.equal(x.status,"PASS");assert.deepEqual(x.errors,[]);assert.deepEqual(x.faults,[]);
 assert.equal(x.before.unchanged,8);assert.deepEqual(x.after.hashes,x.before.hashes);
 for(const v of [get(x,"entry"),x.final]){
  assert.equal(v.ready,"1");assert.deepEqual(v.res,[1280,720]);assert.equal(v.gpu,get(left,"entry").gpu);
  assert(!v.lost&&v.owners===3&&v.shaft.noPublicRouting&&!v.yard.grant&&!v.jade);
  assert.deepEqual(v.sealed,{parts:52211,regions:10,endBuffers:2,routable:false});
  assert.deepEqual(v.yard.receiver,{closed:true,donorMounted:false,bufferEnabled:true,bufferSolid:true,authority:false});
  assert(v.cells.buffers.length===2&&v.cells.buffers.every(Boolean)&&!v.cells.fallback&&v.local);
 }
 if(x.site!=="meadow")continue;
 const h=get(x,"primary-canvas");assert.deepEqual(h,get(left,"primary-canvas"));
 assert.equal(h.frame.fixed,24);assert.equal(h.frame.pixels,921600);assert.equal(h.decoded,h.frame.rgb);
 assert.equal(h.pngSHA256,"1ddf5789ce7a618cf84b97207c9f26db4f03d8afc0b93cba504138462ff1ab6d");
 const {frames:f,stats:s}=x.perf;assert.equal(x.perf.captureMs,10000);
 assert.equal(x.perf.renderScale,1);assert.equal(x.perf.dpr,1);assert.deepEqual(x.perf.resolution,[1280,720]);
 assert(f.length>0&&f.every(o=>o.colliders===66225&&o.fixed===6&&o.steps===6&&o.solverCalls===6&&o.cameraMoves===0&&o.queryStepCalls+o.queryOtherCalls===1));
 const mean=k=>f.reduce((t,i)=>t+i[k],0)/f.length;
 measurements.push({mode:x.mode,frames:f.length,fps:s.fps,raf:s.raf,meanSim:mean("sim"),meanStep:mean("rapier"),meanOther:mean("sim")-mean("rapier"),
   meanSolver:mean("solver"),meanRender:mean("render"),draw:s.draw,tri:s.tri,physicalSteps:f.length*6});
}
const motion=get(right,"cross-and-return");
assert(motion.east.xyz[0]>.85&&motion.west.xyz[0]<-.85&&motion.final.grounded);
for(const x of Object.values(motion)){assert(!x.authorized&&!x.occupied&&x.receiver.bufferSolid&&x.receiver.closed);assert.deepEqual(x.mine,motion.a.mine)}
const old=json(d+"35-rail.json").cases.at(-1);assert.equal(yard.seed,old.seed);
const rail=get(yard,"reload-parked"),prior=get(old,"reload-parked");
for(const k of ["unchangedKeys","parking","mine","xyz","summonMetres","receiver"])assert.deepEqual(rail[k],prior[k],k);
const s=get(yard,"seated"),out=get(yard,"walked-out"),a=get(yard,"original-deck"),stop=get(yard,"stopped-at-platform");
assert.equal(s.id,rail.mine);assert.equal(s.id,out.id);assert.deepEqual(a.passenger,out.passenger);
assert.deepEqual(stop.pos,out.pos);assert(!stop.moving&&stop.v===0);assert(s.occupied&&!s.seat.capsule&&s.seat.revision===1);
assert(out.grounded&&out.platform&&out.seat.capsule&&!out.occupied&&out.seat.revision===2);
assert(get(yard,"blocked-close").blocks>get(yard,"walked-into-car").blocks);
assert.deepEqual(yard.preReload.hashes,yard.after.hashes);
const summary={status:"PASS",scope:"exact builds, Q1 single viewpoint, movement, interlocks and synthetic keys",measurements,primary:get(left,"primary-canvas"),
 motion,rail,stableZip:zip.sha256,performance:"HOLD",promotion:false,android:"NOT RUN"};
console.log(JSON.stringify(summary,null,2));