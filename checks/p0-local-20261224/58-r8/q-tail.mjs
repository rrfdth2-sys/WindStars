import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {readRun,equalCounters,compare,source,round} from './compare.mjs';
import {save} from './host.mjs';
assert.equal(process.argv.length,4,'node q-tail.mjs RUNS NEW_JSON');
const [root,out]=process.argv.slice(2).map(p=>resolve(p));
const q={sources:source,range:[25,99],order:'original, on, on, original, then repeat, independent processes',
  units:'milliseconds, nearest-rank. Original first two runs remain in timing.json.'};
function summary(rows){
  const s={n:rows.length};
  for(const key of ['simMs','stepMs','solveMs','rebuildMs']){
    const a=rows.map(r=>r[key]).sort((a,b)=>a-b),pct=n=>round(a[Math.ceil(n*a.length/100)-1]);
    s[key]={p50:pct(50),p95:pct(95),max:round(a.at(-1)),mean:round(a.reduce((n,t)=>n+t,0)/a.length)};
  }
  return s;
}
let primary;
for(const [version,id] of [['original','baseline'],['on','candidate']]){
  const runs=[1,2,3,4].map(n=>readRun(root,version+'-cool-'+n)),x=runs[0];
  primary??=x;
  for(const r of runs){
    compare(primary,r);equalCounters(x.samples,r.samples);
    assert(!r.actual);
  }
  const segments=runs.map(r=>r.samples.slice(24,99));
  const focus=runs.map(r=>r.samples.slice(35,41).map(s=>({tick:s.tick,active:s.active,masked:s.masked,
    bypass:s.bypass-r.samples[s.tick-2].bypass,simMs:round(s.simMs),stepMs:round(s.stepMs),solveMs:round(s.solveMs)})));
  q[id]={first:summary(segments.slice(0,2).flat()),repeat:summary(segments.slice(2).flat()),
    all:summary(segments.flat()),focus};
}
save(out,q);
console.log(JSON.stringify([q.baseline.all,q.candidate.all]));
