// V8 diagnostics on a separate A1, B1, B2, A2 replay. Do not subtract
// these timings from any of the uninstrumented 24 main benchmark runs.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,existsSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
process.umask(0o077);
const emit=process.argv[2]==='--export';assert.equal(process.argv.length,emit?5:2,'node gc.mjs [--export PRIVATE_RUN OUT]');
const dir=emit?resolve(process.argv[4]):dirname(fileURLToPath(import.meta.url));
const H=x=>createHash('sha256').update(x).digest('hex');
const get=k=>read(join(dir,k),'utf8'),json=k=>JSON.parse(get(k));
const raw=k=>read(join(process.argv[3],k),'utf8'),load=k=>JSON.parse(raw(k));
function put(k,v){
 const s=typeof v==='string'?v:JSON.stringify(v,null,1)+'\n';
 if(emit&&!existsSync(join(dir,k)))write(join(dir,k),s,{flag:'wx'});
 assert.equal(H(get(k)),H(s),k);
}
const order=['A1','B1','B2','A2'],native=json('native.json'),audit=json('audit.json').proof;
const proof=get('raw/proof.csv').trimEnd().split('\n');
const col=proof.shift().split(',');
const match=proof.map(s=>Object.fromEntries(s.split(',').map((v,i)=>[col[i],v])));
if(emit){
 const b={};
 for(const id of order){
  const f='gc-'+id+'/',r=load(f+'private.json'),p=load('proof-'+id[0]+'1/private.json');
  assert.equal(r.test,H(raw(f+'yard.mjs')+raw(f+'host.ts')));
  assert.equal(r.samples.length,300);assert.equal(r.state,'PASS_DASH');
  for(const field of ['save68','legacy68','path','guards','dock62','solver','motion','bootstrap','events','source','fixed','inputs'])
   assert.deepEqual(r[field],p[field],field);
  const lines=['tick,plan_us'];
  for(const [i,x] of r.samples.entries()){
    for(const k of ['tick','reads','active','masked','full','scans','reused','revoked','covered','hot','solves','outers','health','bypass','pose'])
      assert.equal(String(x[k]),match[i][k],k);
    assert.equal(x.plan>0,Boolean(+match[i].lists));assert(!x.fallback);
    lines.push([x.tick,Math.round(x.plan*1000)].join(','));
  }
  const csv=lines.join('\n')+'\n';put('raw/gc-'+id+'.csv',csv);
  b[id]={source:r.source,web:r.inputs.manifest,fixed:r.fixed,driver:r.test,sha256:H(csv),save:r.save68,physics:r.path.trace,...r.gc68};
 }
 put('gc.json',b);
}
const data=json('gc.json');assert.deepEqual(Object.keys(data),order);
const avg=a=>a.reduce((s,v)=>s+v,0)/a.length;
const sum=a=>a.reduce((s,v)=>s+v,0);
const q=(a,p)=>a.toSorted((x,y)=>x-y)[Math.ceil(a.length*p)-1];
const ms=n=>+(n/1000).toFixed(3),mib=n=>+(n/1048576).toFixed(2);
const range={grass:[30,300],stand:[30,108],Q:[108,156],walk:[222,252],flight:[270,300]};
const timings={},individual={};
function summarize(sets){
 const stats={};
 for(const [name,[a,b]] of Object.entries(range)){
   const v=sets.flatMap(x=>x.slice(a,b).filter(y=>y>0));
   stats[name]={plans:v.length,p50:ms(q(v,.5)),p95:ms(q(v,.95)),mean:ms(avg(v)),sum:ms(sum(v)),perStep:ms(sum(v)/sets.length/(b-a))};
 }
 return stats;
}
for(const id of order){
 const m=data[id],ref=native['1-grass-'+id],seq=get('raw/gc-'+id+'.csv');
 assert.equal(H(seq),m.sha256);assert.equal(m.source,ref.source);assert.equal(m.web,ref.web);
 assert.equal(m.fixed,ref.fixed);assert.equal(m.physics,ref.physics);assert.equal(m.save,audit.save);
 const parts=seq.trimEnd().split('\n');assert.equal(parts.shift(),'tick,plan_us');assert.equal(parts.length,300);
 const t=timings[id]=parts.map((row,i)=>{
   const [tick,x,...extra]=row.split(',');assert.equal(extra.length,0);assert.equal(+tick,i+1);
   assert(/^\d+$/.test(x)&&Number.isSafeInteger(+x));assert.equal(+x>0,+match[i].lists>0);return +x;
 });
 const c=m.profileRows;assert(c.length>0);
 for(const [kind,before,after,us] of c){
   assert(['Scavenge','IncrementalMarking','MarkSweepCompact'].includes(kind));
   assert([before,after,us].every(v=>Number.isSafeInteger(v)&&v>=0));
 }
 assert([m.heapStart,m.heapEnd].every(v=>Number.isSafeInteger(v)&&v>0));
 const counts=Object.fromEntries([...new Set(c.map(x=>x[0]))].map(k=>[k,c.filter(x=>x[0]===k).length]));
 const allocation=m.heapEnd-m.heapStart+sum(c.map(([,before,after])=>before-after));
 const plan=summarize([t]);assert.equal(plan.grass.plans,106);
 individual[id]={plan:plan.grass,events:c.length,counts,cost:ms(sum(c.map(x=>x[3]))),maxCost:ms(Math.max(...c.map(x=>x[3]))),
   startMiB:mib(m.heapStart),endMiB:mib(m.heapEnd),maxObservedMiB:mib(Math.max(m.heapStart,m.heapEnd,...c.flatMap(x=>x.slice(1,3)))),
   allocationProxyMiB:mib(allocation)};
}
const pooled={};
for(const arm of ['A','B']){
 const ids=order.filter(x=>x[0]===arm),s=ids.map(id=>individual[id]);
 assert.equal(data[arm+'1'].driver,data[arm+'2'].driver);
 pooled[arm]={plans:summarize(ids.map(x=>timings[x])),avgProxyMiB:+avg(s.map(x=>x.allocationProxyMiB)).toFixed(2),
    avgEvents:avg(s.map(x=>x.events)),avgCostMs:+avg(s.map(x=>x.cost)).toFixed(3)};
}
const diff=+(pooled.A.plans.grass.perStep-pooled.B.plans.grass.perStep).toFixed(3);
put('gc-summary.json',{note:'Isolate V8 events in ticks 31-300. Cost and plan times in ms. Proxy = end used heap minus start plus net bytes reclaimed across GC events. All JS and observer allocations included. Excludes native memory. No heap leak or FPS inference.',individual,pooled,diff});
console.log('PASS',JSON.stringify({pooled,diff}));

