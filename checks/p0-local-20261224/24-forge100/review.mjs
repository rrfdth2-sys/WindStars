// Offline audit of the two independent native processes. Optional raw inputs
// reproduce the point, floor and rail comparisons without re-running physics.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync as read,writeFileSync as write} from "node:fs";
import {dirname,join} from "node:path";
import {fileURLToPath} from "node:url";
import {isDeepStrictEqual as same} from "node:util";
const dir=dirname(fileURLToPath(import.meta.url));
const file=f=>join(dir,f);
const json=p=>JSON.parse(read(p)),get=f=>json(file(f+".json"));
const sha=b=>createHash("sha256").update(b).digest("hex");
const hash=x=>sha(JSON.stringify(x));
const put=(f,x)=>write(file(f+".json"),JSON.stringify(x,null,2)+"\n",{flag:"wx"});
const {surface:s,underground:u}=get("inventory"),a=get("base"),b=get("trial"),m=get("manifest");
assert.equal(sha(read(file(m.patch.name))),m.patch.sha256);
assert.equal(s.length,100);assert.equal(u.length,100);
assert.equal(u.parts.total,a.segment);assert.equal(a.stock,52211);
assert.equal(a.stock-b.stock,a.segment-b.segment);
assert.equal(s.total,s.nativeHeads+s.formationOrPlatform+s.spread);
assert.equal(a.segment-u.parts.web-u.parts.base-u.parts.trackBed-u.parts.plate-u.parts.bolt+b.meshCount,b.segment);
const stats=x=>{const t=[...x].sort((a,b)=>a-b),n=t.length;
 return {n,mean:t.reduce((a,b)=>a+b,0)/n,p50:t[Math.ceil(n*.50)-1],p95:t[Math.ceil(n*.95)-1]}};
const spread=(x,y)=>x.map((v,i)=>Math.hypot(...v.map((n,j)=>n-y[i][j])));
const max=x=>({value:Math.max(...x),index:x.indexOf(Math.max(...x))});
const [mode,p,q]=process.argv.slice(2);
if(mode==="--capture"||mode==="--source"){
 const x=json(p),y=json(q);
 assert.equal(a.wheel,hash(x.wheel));assert.equal(b.wheel,hash(y.wheel));
 assert.equal(a.civil,hash(x.civil));assert.equal(b.civil,hash(y.civil));
 const ds=x.supportSamples.map((t,i)=>Math.abs(t-y.supportSamples[i]));
 const raw={source:[sha(read(p)),sha(read(q))],wheel:same(x.wheel,y.wheel),civil:same(x.civil,y.civil),
  center:{total:x.inside.length,changed:x.inside.filter((t,i)=>y.inside[i]!==t).length,
   surviving:y.inside.flatMap((t,i)=>t?[i]:[]),digest:[hash(x.inside),hash(y.inside)]},
  floors:{n:ds.length,missing:[x,y].map(r=>r.supportSamples.filter(t=>t===null).length),
   changed:ds.filter(t=>t!==0).length,max:max(ds),timesAtMax:[x.supportSamples[max(ds).index],y.supportSamples[max(ds).index]],
   digest:[hash(x.supportSamples),hash(y.supportSamples)]}};
 if(mode==="--capture")put("probes",raw);else assert.deepEqual(get("probes"),raw);
}
const z=get("probes"),dx=spread(a.drop.map(r=>r.slice(0,3)),b.drop.map(r=>r.slice(0,3)));
const dv=spread(a.drop.map(r=>r.slice(3)),b.drop.map(r=>r.slice(3)));
const side=(r)=>{
 const o=r.use;
 assert.equal(r.trace.length,56);assert.equal(o.end.steps,56);assert.equal(o.solver.restored,56);assert.equal(o.solver.bypass,0);
 const usage=[o.far,o.predicted,o.close,o.end];
 assert(usage.every(t=>t.buffers[0]&&t.buffers[1]));assert.equal(o.far.sample,0);assert(o.predicted.sample>0);
 const inc=Object.fromEntries(Object.keys(r.memory.before).map(k=>[k,r.memory.after[k]-r.memory.before[k]]));
 return {stock:r.stock,sample:r.segment,active:usage.map(t=>[t.sample,t.all]),preheated:o.predicted.preload,
   nearMS:stats(r.trace.slice(1,49)),allMS:stats(r.trace),snapshotBytes:r.memory.packed,mountMemoryDelta:inc,
   moveSteps:r.move.length,ground:r.move.filter(t=>t[0]).length};
};
const grade=b=>b?"PASS":"HOLD";
const gates={render:grade(a.visualHash===b.visualHash&&a.count===b.count&&a.count===52211),
 ungrouped:grade(a.fixed===b.fixed),wheelAndCivil:grade(z.wheel&&z.civil&&a.tests.failures===0&&b.tests.failures===0),
 supportExact:grade(!z.floors.changed&&!z.floors.missing.some(Boolean)),controller:grade(same(a.move,b.move)),
 preheat:grade(a.use.predicted.preload===b.use.predicted.preload&&same(a.use.edge.map(r=>r.slice(0,2)),b.use.edge.map(r=>r.slice(0,2)))),
 solidOccupancy:grade(z.center.changed===0),dropExact:grade(same(a.drop,b.drop))};
const summary={status:grade(Object.values(gates).every(v=>v==="PASS")),scope:"Isolated non-service trial. No route authority.",gates,
 order:["far","predicted","close","end"],activeColumns:["sample","entireForge"],base:side(a),trial:side(b),
 pctFewer:100*(1-b.segment/a.segment),pctStock:100*(1-b.stock/a.stock),pctSnapshot:100*(b.memory.packed/a.memory.packed-1),
 firstDropDifference:dx.findIndex((x,i)=>x||dv[i])+1,maxPositionM:max(dx),maxSpeedDeltaMps:max(dv),finalPositionDeltaM:dx.at(-1),
 center:z.center.changed,floor:z.floors,shaftRide:"NOT RUN",android:"NOT RUN",windows:"NOT RUN"};
if(mode==="--capture")put("summary",summary);else assert.deepEqual(get("summary"),summary);
console.log(summary.status,gates,summary.base.nearMS,summary.trial.nearMS,summary.maxPositionM);
