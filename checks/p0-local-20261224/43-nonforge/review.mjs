// No game, browser or private assets required. Run from the archived checks tree.
import fs from "node:fs";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
const pins={
  "30-civil/nonintrusive.json": "b33300e0f18419393b38c84df49d22c43e648ddd",
  "31-neighborhood/web-civil-tide.json": "eaba6cdfad60d7d4ed63f6172390d4ceefe38bcb",
  "35-water/opt.build.json": "7f34aadd879d293efdb3ec77f66c700be5f7cf50",
  "35-water/web-opt-meadow.json": "62a52a7f65bcb5c5be55505fa8275d30f79cee4b",
  "35-water/web-opt-tide.json": "5897204e075fd9a93e94c19fc278f2b48628d706",
  "42-world/summary.json": "f0b1f3677e3770d5e5a300911cffbb425195a54b"
};
const bytes=n=>fs.readFileSync(new URL(n,import.meta.url));
const sha=n=>createHash("sha256").update(bytes(n)).digest("hex");
const get=n=>JSON.parse(bytes(n));
const prior=n=>{
 const data=bytes("../"+n);assert.equal(createHash("sha1").update("blob "+data.length+"\0").update(data).digest("hex"),pins[n],n);
 return JSON.parse(data);
};
const p30=prior("30-civil/nonintrusive.json").cases.find(x=>x.mode==="civil").census;
const p31=prior("31-neighborhood/web-civil-tide.json").census;
const baseline=prior("35-water/opt.build.json"),build=get("opt.build.json"),game=get("web.json");
assert.equal(baseline.noncodeSHA256,build.noncodeSHA256);assert.deepEqual(baseline.flags,build.flags);
assert.equal(game.status,"PASS");assert.equal(game.quality,1);assert(!game.adaptive&&game.deviceScaleFactor===1);
assert.equal(sha("driver.mjs"),game.driver);assert.equal(sha("probe.mjs"),game.test);
const round=n=>+n.toFixed(3);
const mean=v=>round(v.reduce((a,b)=>a+b,0)/v.length);
const med=v=>{const a=[...v].sort((a,b)=>a-b),k=a.length/2;return round((a[k-1]+a[k])/2)};
const q95=v=>round([...v].sort((a,b)=>a-b)[Math.ceil(.95*v.length)-1]);
const cmp=(r,j)=>{
 const a=r.map(x=>x.a[j]),b=r.map(x=>x.b[j]),d=r.map(x=>x.b[j]-x.a[j]);
 return {median:[med(a),med(b)],mean:[mean(a),mean(b)],p95:[q95(a),q95(b)],medianPairedDelta:med(d),
   deltaByOrderAB_BA:["AB","BA"].map(o=>med(r.filter(x=>x.order===o).map(x=>x.b[j]-x.a[j]))),fasterPairs:d.filter(n=>n<-.001).length};
};
const analyze=site=>{
 const z=get("web-"+site+".json"),p35=prior("35-water/web-opt-"+site+".json");
 assert.equal(z.status,"PASS");assert.equal(z.seed,p35.seed);assert.deepEqual(z.source,build.inventory);
 assert.deepEqual(z.errors,[]);assert.deepEqual(z.faults,[]);assert.equal(z.after.unchanged,8);assert.deepEqual(z.before.hashes,z.after.hashes);
 const T=["pre","left","walk","post","final"].map(k=>z[k]);
 for(const t of T){
   assert.match(t.gpu,/RX 7700S/);assert.deepEqual(t.res,[1280,720]);
   assert(t.feet==="true"&&!t.yard.grant&&t.yard.receiver.bufferSolid&&t.yard.receiver.bufferEnabled&&!t.yard.receiver.authority);
   assert(!t.cells.fallback&&t.cells.buffers.length===2&&t.cells.buffers.every(Boolean)&&!t.sealed.routable&&t.shaft.noPublicRouting&&t.shaft.hit>0&&t.shaft.hit<1);
   assert(t.solver.restored===t.solver.steps&&!t.solver.bypass);
 }
 const X=T.map(t=>round(t.yard.player[0]));
 assert(X[1]<X[0]-.6&&X[2]>X[0]+.2);
 const census=z.census,k=census.audit,{owners,columns,copy}=k;
 const totals=columns.map((name,i)=>Object.values(owners).reduce((s,row)=>s+row[i],0));
 const [all,on,indexed,masked,bound,far48,inside,outside,farOutside,extra]=totals;
 assert.equal(all,census.buckets.outsideForge.all);assert.equal(on,census.buckets.outsideForge.enabled);
 assert.equal(indexed,z.post.solver.indexed);assert.equal(masked,z.post.solver.masked);assert.equal(masked,p35.preIdle.solver.masked);
 assert.equal(masked,k.originalCold);assert.equal(extra,k.extra);assert.equal(inside+outside,bound);
 assert.equal(census.buckets.forge.enabled,z.pre.cells.active);assert.equal(z.pre.cells.active,z.post.cells.active);
 const groups={};
 for(const [owner,nums] of Object.entries(owners)){
  const key=owner.split("@")[0]+" "+owner.split(" ")[1],arr=groups[key]??=Array(columns.length).fill(0);
  nums.forEach((num,i)=>arr[i]+=num);
  if(nums[9])assert(!key.startsWith("m02-")&&key.includes(" fixed.")&&nums[9]===nums[7]);
 }
 assert(copy&&copy.rows.length===16&&copy.rows.every((row,i)=>row.order===(i%2?"BA":"AB")));
 assert(Math.abs(copy.stepSeconds-1/60)<1e-8);
 return {site,step:census.step,entry:z.source.sha256,feetSampled:T.length,oldKeys:z.after.unchanged,restores:z.final.solver.restored,
  walkX:X,activeForge:census.buckets.forge.enabled,registeredForge:census.buckets.forge.all,world:[census.buckets.forge.all+all,census.buckets.forge.enabled+on],
  seenCells:k.sweptCells,total:Object.fromEntries(columns.map((key,i)=>[key,totals[i]])),otherOff:all-on-masked,
  testedSharePct:round(100*extra/on),byOwnerAndType:Object.fromEntries(Object.entries(groups).sort((a,b)=>b[1][1]-a[1][1])),
  detachedOnly:{native:cmp(copy.rows,0),includingMask:cmp(copy.rows,1),bodiesChecked:copy.checked,maxEndPositionDifferenceM:copy.maxPositionDelta}};
};
const older=[p30,p31].map(x=>[x.step,x.masked,x.buckets.outsideForge.all,x.buckets.outsideForge.enabled]);
const sites=["meadow","tide"].map(analyze);
assert.equal(sites[1].total.on,older[0][3]);
console.log(JSON.stringify({stage:"P0-43",status:"HOLD",runtimeChanged:false,priorP30Before_P31AfterBoarding:older,
 originalP35WalkingNativeMsPerFrame:prior("42-world/summary.json").baseline.map(r=>[r.file,r.msPerFrame.nativeInsideMove]),
 columns:get("web-tide.json").census.audit.columns,sites,
 limits:"Only separate copies compare masks. No gameplay change. No live FPS delta, boarding/braking/lift run, continuous contact, image comparison or Android."},null,2));
