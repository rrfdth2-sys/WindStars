// Read-only: verify two exact local builds, the offline Windows payload, and collected receipts.
// Run from M02 root. Optional --preflight-17 only checks three pinned runtime hunks on B.
import fs from "node:fs";import {spawnSync} from "node:child_process";import {resolve,join} from "node:path";import assert from "node:assert/strict";import {createHash} from "node:crypto";
const read=p=>fs.readFileSync(p),str=p=>read(p).toString(),json=p=>JSON.parse(read(p)),sha=b=>createHash("sha256").update(b).digest("hex"),hash=p=>sha(read(p)),blob=b=>createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
const d="checks/m02/local-m02-train-ux-20261224/",core="Unified-Core-7ee4e10-M02",root="evidence/map-p014/",next="Unified-Map-7ee4e10-M02",m3="../M03-Exploration-Art/checks/m03-preview-content/runtime.patch",dep=root+"abd/";
import {pathToFileURL} from "node:url";
const opt="Map-AB-16-R20",a=json(d+"29-ordered-abd.json"),b=json(d+"33-joint.json"),pkg=json(d+"32-package.json"),windows=json(d+"32-windows.json");
const {inventory,verify}=await import(pathToFileURL(resolve(next,"tests/m02-r20-summon-build.local.mjs")));
for(const [base,p,record,folder] of [[next,"ordered-files.json",a,"web-ordered-abd"],[opt,"input-files.json",b,"web-joint"]]){
 const files=json(join(base,"evidence",p));assert.equal(Object.keys(files).length,record.inputFiles);
 for(const [p,h] of Object.entries(files))assert.equal(hash(join(base,p)),h,p);
 assert.equal(sha(JSON.stringify(Object.entries(files).sort(([a],[b])=>a<b?-1:a>b?1:0))),record.inputTreeSHA256);
 const artifact=resolve(base,"evidence",folder);assert.deepEqual(verify(artifact).receipt.result,record.inventory);
 assert.equal(hash(artifact+".receipt.json"),record.receiptSHA256);
 assert.equal(record.versions["@dimforge/rapier3d-compat"],"0.17.3");
 assert.equal(record.source.closedReturn.authorized,false);
 assert.equal(record.source.shaft.publicRoute,false);
 assert.equal(record.newTrackM,0);
 assert.equal(record.retainedAssets,70);
 assert.equal(record.previousR20AssetsUnchanged,true);
 assert.equal(record.buildExit,0);assert.equal(record.tscExit,0);
 console.log(base,record.inputFiles,record.inventory.sha256)
}
assert.deepEqual(a.originalInputs,b.originalInputs);
for(const [p,h] of Object.entries(a.originalInputs))assert.equal(hash(join("../..",p)),h,p);
assert.equal(hash(pkg.zip.file),pkg.zip.sha256);
assert.equal(sha(JSON.stringify(inventory(join(pkg.app,"game")))),pkg.web.sha256);
assert.equal(sha(JSON.stringify(inventory(pkg.app))),pkg.allSHA256);
assert.equal(windows.ready,"PASS_SHORT_PATH");assert.deepEqual(pkg.web,a.inventory);
const c=json(d+"33-stage.json"),m=json(d+"27-map.json"),o=json(d+"29-order.json");
assert.equal(hash(d+"33-runtime.patch"),c.patch);
assert.equal(hash(d+"27-hooks.patch"),m.hooks);assert.equal(hash(d+"29-order.patch"),o.patch);
assert(o.identicalToCore&&c.sourceOrderingUnchanged&&c.mountRidge===1&&c.restored===4);
assert.equal(hash(m3),m.m03c.patch);
const flags=Object.entries(b.flags).filter(([k,v])=>a.flags[k]!==v).map(([k,v])=>{assert.equal(v,"1");return k}).sort();
assert.deepEqual(flags,["VITE_WS_PRIVATE_M03_STATIC_SUBMIT","VITE_WS_PRIVATE_P0_FINE_SEALED","VITE_WS_PRIVATE_P0_LOCAL_INDEX"]);
for(const [k,v] of Object.entries(a.flags))assert.equal(b.flags[k],v,k);
if(process.argv.includes("--preflight-17")){
const p17="../P0-Performance/checks/p0/17-solver/changes.patch",exp="Map-AB-16-R20";
const h17=hash(p17),id17=blob(read(p17));assert.equal(id17,"15f921681785e7516dd4fff25d7a978aa101bad5");assert.equal(h17,"e047211f75c41da2242f4c2dd639a9eb6364632ebcf20ac5048058595f28beef");
const headers=str(p17).split(/^diff --git /m).filter(x=>x.startsWith("a/src/")).map(x=>{const a=x.match(/^a\/(\S+) b\/\1[\s\S]*?\nindex ([a-f0-9]{40})\.\.([a-f0-9]{40})/);assert(a);const [,file,pre,post]=a,here=join(exp,file);assert.equal(fs.existsSync(here)?blob(read(here)):"0".repeat(40),pre,file);return {file,pre,post}});
assert.deepEqual(headers.map(x=>x.file),["src/world/local-index.ts","src/world/sealed-cells.ts","src/world/solver-regions.ts"]);
const git=spawnSync("git",["-c","core.autocrlf=false","apply","--check","--whitespace=error-all",...headers.map(x=>"--include="+x.file),resolve(p17)],{cwd:exp,encoding:"utf8",windowsHide:true});assert.equal(git.status,0,git.stderr);console.log("17 preflight applies to B only",headers);
}
const perf=json(d+"34-edge.json"),guard=json(d+"35-rail.json"),baseline=json(d+"30-touch.json"),walk=json(d+"31-windcomb.json");
for(const [file,r] of [["34-pair",perf],["35-guard",guard],["30-yard",baseline],["31-walk",walk]]){
 assert.equal(hash(d+file+".mjs"),r.test);assert.equal(r.status,"PASS");assert.equal(r.quality,1);
 for(const x of r.cases){
  assert.equal(x.status,"PASS");assert.deepEqual(x.source,(x.mode==="joint"?b:a).inventory);
  assert.equal(x.before.unchanged,8);assert.deepEqual(x.before.hashes,x.after.hashes);
  assert.deepEqual(x.errors,[]);assert.deepEqual(x.faults,[]);assert.deepEqual(x.final.res,[1280,720]);
  assert.deepEqual(x.final.sealed,{parts:52211,regions:10,endBuffers:2,routable:false});
  assert(!x.final.yard.grant&&x.final.yard.receiver.bufferSolid&&!x.final.yard.receiver.authority);
 }
}
const event=(x,id)=>x.events.find(e=>e.stage===id).data;
const summary={};
for(const [i,x] of perf.cases.entries()){
 const png=event(guard.cases[i],"primary-canvas"),frame=event(x,"visible-frame");
 assert.deepEqual(frame,png.frame);assert.deepEqual(frame,event(perf.cases[0],"visible-frame"));
 assert.equal(guard.cases[i].seed,x.seed);assert.equal(png.decoded,frame.rgb);assert.equal(frame.fixed,24);
 assert.equal(png.pngSHA256,event(guard.cases[0],"primary-canvas").pngSHA256);
 const f=x.perf.frames,mid=arr=>arr.sort((a,b)=>a-b)[Math.floor((arr.length-1)/2)];
 assert(f.every(t=>t.colliders===66225&&t.steps===6&&t.fixed===6&&t.solverCalls===6&&t.cameraMoves===0&&t.queryStepCalls+t.queryOtherCalls===(i?1:6)));
 const s=x.perf.stats;
 summary[x.mode]={n:f.length,fps:s.fps,raf:s.raf,sim:s.sim,solver:s.solver,render:s.render,draw:s.draw,
  queryTotalP50:mid(f.map(t=>t.queryStep+t.queryOther)),png:png.pngSHA256,frame};
}
const old=baseline.cases[0],joint=guard.cases.at(-1);
assert.equal(old.site,"yard");assert.equal(joint.site,"yard");assert.equal(joint.seed,old.seed);
const v=event(joint,"reload-parked"),u=event(old,"reload-parked");
for(const n of ["unchangedKeys","parking","mine","xyz","summonMetres","receiver"])assert.deepEqual(v[n],u[n],n);
for(const row of [old,joint]){
 const start=event(row,"original-deck"),arr=event(row,"stopped-at-platform"),sit=event(row,"seated"),out=event(row,"walked-out");
 assert.deepEqual(start.passenger,out.passenger);assert.equal(sit.id,out.id);assert.equal(sit.id,v.mine);
 assert.deepEqual(arr.pos,out.pos);assert(sit.occupied&&!sit.seat.capsule&&sit.seat.revision===1);
 assert(event(row,"same-floor").seat.revision===2&&out.platform&&out.grounded&&out.seat.capsule&&!out.occupied);
 assert(event(row,"blocked-close").blocks>event(row,"walked-into-car").blocks);
 assert.deepEqual(row.preReload.hashes,row.after.hashes);
}
const w=walk.cases[0];assert(w.legs.length===22&&w.walk.returnM<.8&&w.walk.nonGrounded.length===0);
console.log(JSON.stringify({status:"PASS",scope:"read-only evidence / build verification",summary,parking:v.parking,flags,performance:"HOLD",android:"NOT RUN"}));
