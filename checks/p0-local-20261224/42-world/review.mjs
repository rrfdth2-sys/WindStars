// Run beside the archived P0 checks. Read existing records only.
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const pins={
  "33-fixed/web-opt-meadow.json": "4cad94d1c282ebea59a462161445091d20c0c1e7",
  "33-fixed/web-query-tide.json": "de86d83f94d5c71c1a183ea3af726e5c65220970",
  "35-water/opt.build.json": "7f34aadd879d293efdb3ec77f66c700be5f7cf50",
  "35-water/web-opt-meadow.json": "62a52a7f65bcb5c5be55505fa8275d30f79cee4b",
  "35-water/web-opt-tide.json": "5897204e075fd9a93e94c19fc278f2b48628d706",
  "38-draw/web-query-meadow.json": "1bb80c92c3ba5aea03c717783be26e9d0a4c1955",
  "41-main/web-query-meadow.json": "50003bd2d9057780022fddf2f9428093e64ef998",
  "33-fixed/observer.mjs": "5569f3dc1fdc37cbf36458ee8972bf183625ffe5"
};
const path=p=>new URL(p,import.meta.url);
const read=p=>readFileSync(path(p));
const sha=(b,k="sha256")=>createHash(k).update(b).digest("hex");
const gitId=b=>createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
function old(file){
 const b=read("../"+file);assert.equal(gitId(b),pins[file],file);
 return file.endsWith(".json")?JSON.parse(b):b.toString();
}
const source=JSON.parse(read("source.json"));
assert.equal(source.runtime,"f853b82a3d76727992b400f8ae752fe51e89f0f7");
assert.equal(source.runtimeChanges.length,0);
const local="../work/35-water/source/src/", network="cartography/water/network.json";
const net=read((existsSync(path(local+network))?local:"../../../src/")+network);
assert.equal(gitId(net),"3869c9769e4a6866f122af7830f1d888b64767c8");
assert.equal(sha(net),source.files[network].sha256);
const shoals=JSON.parse(net).habitats.map(s=>s.at);assert.equal(shoals.length,13);
const flock=source.files["water/flock.ts"].excerpts.flatMap(e=>e.lines).join("\n");
assert(flock.includes("d > [20, 31, 46, 54][q]")&&flock.includes("d > 18 ? 0.125 : 0.05"));
assert(old("33-fixed/observer.mjs").includes("const start33=performance.now();const transported=rail?.tick(dt);t32.rail+=performance.now()-start33;"));
const build=old("35-water/opt.build.json").inventory;
assert.equal(build.sha256,"12a2f4696dfe02a3566dc6b56fcec32708ab666ffbcbe3e5c8698bbd93689897");
const round=v=>+v.toFixed(3);
const pct=(a,b)=>round(100*a/b);
const percentile=(v,p)=>round([...v].sort((a,b)=>a-b)[Math.ceil(p*v.length)-1]);
const seeds={};
function analyze(file){
 const x=old(file),historical=file.startsWith("33-fixed/");
 assert.equal(x.status,"PASS");assert.equal(x.before.quality,1);assert.deepEqual(x.preIdle.res,[1280,720]);
 assert.match(x.events.find(e=>e.stage==="entry").data.gpu,/RX 7700S/);
 if(!historical)assert.deepEqual(x.source,build);
 seeds[x.site]??=x.seed;assert.equal(x.seed,seeds[x.site]);
 const {rows,keys,fields}=x.travel;
 assert.equal(keys.length,8);
 const trip=rows.slice(keys[0][2]-1,keys.at(-1)[2]),n=trip.length-1;
 assert(trip.every(r=>r[1]===r[11]&&!r[7]&&!r[8]&&r[9]));
 assert.equal(fields.includes("rail"),historical);
 const col=k=>{const i=fields.indexOf(k);assert(i>=0,k);return 11+i};
 const diff=(k,b=trip.at(-1),a=trip[0])=>b[col(k)]-a[col(k)];
 assert.equal(diff("frames"),n);assert.equal(diff("step"),diff("controllerCalls"));
 const parts=trip.slice(1).map((cur,i)=>{
   const d=k=>diff(k,cur,trip[i]);
   assert.equal(d("frames"),1);assert.equal(d("step"),d("controllerCalls"));
   return d("sim")-d("motion")-(historical?d("rail"):0);
 });
 const scope=trip.map(r=>shoals.map(t=>Math.hypot(r[2]-t[0],r[3]-t[1],r[4]-t[2])));
 const rail=historical?diff("rail"):null,rest=diff("sim")-diff("motion")-(rail??0);
 assert(Math.abs(parts.reduce((a,b)=>a+b,0)-rest)<1e-4);
 const per=k=>round(diff(k)/n);
 return {file,site:x.site,historical,build:x.source.sha256,
  stepRange:[trip[0][1],trip.at(-1)[1]],intervals:n,steps:diff("step"),
  msPerFrame:{frame:per("frame"),sim:per("sim"),physicalMove:per("motion"),nativeInsideMove:per("native"),rail:historical?per("rail"):null,
   residual:round(rest/n),residualP50:percentile(parts,.5),residualP95:percentile(parts,.95)},
  residualPct:{frame:pct(rest,diff("frame")),sim:pct(rest,diff("sim"))},
  residualMsPerStep:round(rest/diff("step")),
  residualIncludesRail:!historical,
  q1FishAtRecordedPositions:{samples:scope.length,nearestM:round(Math.min(...scope.flat())),within31m:scope.filter(ds=>ds.some(d=>d<=31)).length,mostGroupsWithin31m:Math.max(...scope.map(ds=>ds.filter(d=>d<=31).length))}};
}
const reports=Object.keys(pins).filter(f=>f.includes("/web-")).map(analyze);
console.log(JSON.stringify({stage:"P0-42",verdict:"HOLD",runtimeChanges:[],source:sha(read("source.json")),
 method:"Existing walking windows from the rAF preceding the first movement key through the final release. Cumulative CPU wall counters. Only the historical P0-33 observations time rail independently. No cross-build subtraction.",
 scope:"Motion includes native physics. Do not add it twice. Residual covers all other simulation work including essential actions. It is not an estimate of recoverable time. Logged positions are rAF samples, not a per-step trace.",
 baseline:reports.filter(r=>!r.historical),historicalOnly:reports.filter(r=>r.historical),
 notRun:["new game A/B","new image or interaction checks","Android"]},null,2));
