// Isolate a fixed prefix in fresh processes. Checks and count scans are separate from timing.
import assert from 'node:assert/strict';
import {join,resolve} from 'node:path';
import {save} from './host.mjs';
import {source,hash,pick,round,equalCounters,readRun,compare,pair} from './compare.mjs';
assert.equal(process.argv.length,4,'node timing.mjs RUNS NEW_JSON');
const [root,out]=process.argv.slice(2).map(p=>resolve(p));
const data={...source,node:process.version,host:'57.1 native, simulated DOM, no rendering or hardware FPS',
  order:['baseline1','candidate1','candidate2','baseline2'],audit:'separate, un-timed, both hosts',
  units:'milliseconds per simulation tick, nearest-rank P50 and P95, overlapping timers. Windows exclude registration.'};
const configs={
  cool:{prefix:'dash',samples:279,windows:{action:[25,99],afterTrigger:[36,99],grace:[100,279]}},
  wings:{prefix:'spawn',samples:2335,windows:{first:[25,866],firstAfterTrigger:[45,866],rest:[867,1736],
    second:[1737,2255],throughLanding:[25,2255],afterLanding:[2256,2335]}}
};
const fields=['simMs','stepMs','solveMs','rebuildMs'];
function stats(rows,key){
  const a=rows.map(r=>r[key]).sort((a,b)=>a-b);
  const pct=q=>round(a[Math.ceil(a.length*q/100)-1]);
  return {mean:round(a.reduce((x,y)=>x+y,0)/a.length),p50:pct(50),p95:pct(95)};
}
function summarize(runs,from,to){
  const lists=runs.map(x=>x.samples.slice(from-1,to)),rows=lists.flat();
  assert.equal(rows.length,(to-from+1)*runs.length);
  const summary={n:rows.length};
  for(const key of fields)summary[key]=stats(rows,key);
  summary.runs=lists.map(list=>({step:stats(list,'stepMs'),sim:stats(list,'simMs')}));
  return summary;
}
for(const [name,cfg] of Object.entries(configs)){
  const load=(v,n)=>readRun(root,v+'-'+name+'-'+n);
  const A=[load('original',1),load('original',2)],B=[load('on',1),load('on',2)];
  const record=data[name]={comparison:compare(A[0],B[0]),scans:{},windows:{}};
  assert.equal(record.comparison.ticks,cfg.samples);
  assert.equal(A[0].firstFallback?.tick,name==='cool'?36:45);
  assert.equal(A[0].firstFallback?.why,'out-of-domain-or-motion');
  assert(!B[0].firstFallback);
  for(const [version,runs] of [['original',A],['on',B]]){
    const [one,two]=runs;
    compare(one,two);equalCounters(one.samples,two.samples);
    const id=version+'-'+cfg.prefix+(version==='on'&&name==='cool'?'-2':'-1');
    const base=readRun(root,id);
    const n=Math.min(base.ticks,cfg.samples);
    equalCounters(base.samples.slice(0,n),one.samples.slice(0,n));
    assert(!one.actual&&!two.actual);
    const audit=load(version,'audit');
    compare(one,audit);equalCounters(one.samples,audit.samples);
    assert(audit.actual.length>0);
    const needed=name==='cool'?[1,25,36,40,99,279]:[1,25,45,831,866,1736,2224,2255,2335];
    const checks=needed.map(t=>audit.actual.find(s=>s.tick===t));
    assert(checks.every(Boolean));
    record.scans[version==='original'?'baseline':'candidate']={samePrefixCounters:n,
      observations:audit.actual.length,inspected:audit.actual.length*7784,solids:7784,buffers:2,
      sha256:hash(audit.actual),checks:checks.map(x=>pick(x,'tick active'))};
  }
  record.candidateReturn=B[0].samples.filter((r,i)=>r.active===106&&B[0].samples[i-1]?.active>106).map(s=>s.tick);
  for(const [key,[from,to]] of Object.entries(cfg.windows)){
    const a=summarize(A,from,to),b=summarize(B,from,to);
    const counters=pair(A[0],B[0],from,to);
    const eventCount=x=>x.updates;
    record.windows[key]={from,to,baseline:a,candidate:b,updatesPerRun:[eventCount(counters.baseline),eventCount(counters.candidate)],
      readsPerRun:[counters.baseline.reads,counters.candidate.reads],
      reductionPct:Object.fromEntries(['stepMs','simMs','solveMs'].map(k=>[k,round(100*(1-b[k].p50/a[k].p50))]))};
  }
}
save(out,data);
console.log('Validated serial A-B-B-A results, complete prefix counters and independent enabled-collider scans.');
