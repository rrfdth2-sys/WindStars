// Synthetic unit test only. No game, user profile, native bridge, GPU or measured device FPS.
import {createRequire} from "node:module";
import path from "node:path";
import fs from "node:fs";
import assert from "node:assert/strict";
import {setTimeout as delay} from "node:timers/promises";
const root=path.resolve(process.argv[2]),cwd=path.join(root,"coach");
const flags=JSON.parse(fs.readFileSync(path.join(root,"web1/observed.json"))).effective;
const req=createRequire(path.join(cwd,"package.json")),R=(await import(path.join(path.dirname(req.resolve("@dimforge/rapier3d-compat")),"rapier.es.js"))).default;
await R.init();
class Element extends EventTarget{
 children=[];style={};dataset={};textContent="";hidden=false;
 append(...c){this.children.push(...c)}
 setAttribute(k,v){this[k]=v}
}
const head=new Element(),body=new Element(),panelById=id=>body.children[0].children.find(e=>e.id===id);
globalThis.location=new URL("https://appassets.androidplatform.net/index.html");
globalThis.window=new EventTarget();
globalThis.document=Object.assign(new EventTarget(),{head,body,hidden:false,createElement:()=>new Element(),getElementById:panelById});
globalThis.devicePixelRatio=1;
const code=req("esbuild").buildSync({entryPoints:[path.join(cwd,"src/cartography/m02-full-world-perf.local.ts")],bundle:true,write:false,format:"esm",platform:"node",define:{"import.meta.env":JSON.stringify(flags)}}).outputFiles[0].contents;
const {createFullWorldPerf}=await import("data:text/javascript;base64,"+Buffer.from(code).toString("base64"));
const world=new R.World({x:0,y:-9.8,z:0});
world.createCollider(R.ColliderDesc.cuboid(1,.1,1));
const domElement=Object.assign(new Element(),{width:800,height:400,__p0SealedRead:()=>({active:1})});
const renderer={domElement,info:{render:{calls:7,triangles:43},programs:[]},getPixelRatio:()=>1};
const spot={region:"synthetic",layer:"L0",xyz:[0,0,0],quality:2,adaptive:false};
const meter=createFullWorldPerf(world,renderer,()=>spot);
const button=panelById("ws-full-perf-run"),report=panelById("ws-full-perf-raw"),exportButton=panelById("ws-perf-export");
const click=()=>button.dispatchEvent(new Event("click"));
click();meter.reset();assert.equal(JSON.parse(report.value).status,"interrupted");
click();click();assert.equal(JSON.parse(report.value).status,"cancelled");
click();const start=performance.now();
while(exportButton.hidden&&performance.now()-start<13000){
 const now=performance.now();
 meter.begin(now);meter.simBegin();world.step();meter.fixed();meter.simEnd();meter.renderBegin();meter.end(now);
 await delay(40);
}
const raw=report.value,r=JSON.parse(raw),n=r.frames.length;
assert.equal(r.status,"complete");
assert(raw.startsWith('{"schema":"windstars.full-world-perf.v2"')&&Buffer.byteLength(raw)<=2*1024*1024);
assert(n>3&&n===r.stats.n&&r.stats.elapsedMs>=10000);
assert.deepEqual(r.first,spot);assert.deepEqual(r.last,spot);
assert(r.frames.every(s=>s.active===1&&s.colliders===1&&s.draw===7&&s.tri===43&&s.steps===1&&s.fixed===1&&s.solverCalls===1&&s.jsEstimate>=0));
for(const key of ["raf","rapier","frame","sim","render","queryStep","jsEstimate","draw","active","colliders"]){
 const sorted=r.frames.map(s=>s[key]).sort((a,b)=>a-b);
 for(const p of [50,95])assert.equal(r.stats[key]["p"+p],sorted[Math.ceil(n*p/100)-1]);
}
assert(Math.abs(r.stats.fps-1000*n/r.frames.reduce((s,f)=>s+f.raf,0))<1e-8);
const summary=panelById("ws-full-perf-summary").textContent;
for(const s of ["P50","P95","FPS","Rapier","JS估","绘制","碰撞","synthetic"])assert(summary.includes(s));
const invalid=new Event("click");assert(!invalid.isTrusted);
await exportButton.onclick(invalid);
assert.equal(panelById("ws-perf-hint").textContent,"");
const result={scope:"unit only, synthetic DOM/canvas, real one-collider Rapier steps; no Android port or device performance",durationFloorMs:10000,frames:n,statsRecomputed:true,rawBytes:Buffer.byteLength(raw),schema:r.schema,summary:true,untrustedExportIgnored:true,interrupted:true,cancelled:true,complete:true};
fs.writeFileSync(path.join(root,"meter.json"),JSON.stringify(result,null,2)+"\n");console.log(result);
world.free();
