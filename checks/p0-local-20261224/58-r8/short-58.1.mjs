// Require all previous acceptance data, except the announced source digest
// and elimination of the one remaining solver bypass at Q tick 40.
import assert from 'node:assert/strict';
import {join,resolve} from 'node:path';
import {save,json,sha} from './host.mjs';
import {source,readRun,equalCounters,compare,round} from './compare.mjs';
assert.equal(process.argv.length,4,'node short-58.1.mjs BASE_CHECKS RUNS');
const [archive,root]=process.argv.slice(2).map(x=>resolve(x));
const get=f=>json(join(archive,f)),load=f=>json(join(root,f));
const safety=load('safe1/safety.json'),controls=get('safety.json');
for(const key of ['gates','runs','faults','oracle'])assert.deepEqual(safety[key],controls[key],key);
assert.equal(safety.candidate,source.candidate);
const report={...source,matched58:{},safety:{normal:safety.runs.length,retained:safety.faults.length,identicalOutcomes:true}};
for(const name of ['native.json','gameplay.json']){
  const expected=get(name),actual=load('results1/'+name);
  assert.equal(expected.candidate,get('overlay.json').candidate);
  expected.candidate=source.candidate;
  if(name==='native.json'){
    const d=expected.dash;
    assert.deepEqual(d.solverBypassTicks,[40]);d.solverBypassTicks=[];
    for(const s of [d.candidate,d.windows.action.candidate,d.windows.afterTrigger.candidate]){
      assert.equal(s.solverBypass,1);s.solverBypass=0;
    }
  }
  assert.deepEqual(actual,expected,name);
  report.matched58[name]=sha(JSON.stringify(actual));
}
const q=load('regionProof/regions.json');
assert.equal(q.candidate,source.candidate);assert.equal(q.stockQ.bypass,0);
assert.equal(q.stockQ.trace,get('native.json').dash.comparison.trace);
report.proof=q;
function summarize(rows){
  const record={n:rows.length};
  for(const k of ['stepMs','simMs','solveMs','rebuildMs']){
    const values=rows.map(r=>r[k]).sort((a,b)=>a-b);
    const pct=p=>round(values[Math.ceil(p*values.length/100)-1]);
    record[k]={p50:pct(50),p95:pct(95),max:round(values.at(-1)),mean:round(values.reduce((x,y)=>x+y,0)/values.length)};
  }
  return record;
}
const group=v=>[1,2].map(i=>readRun(root,v+'-cool-'+i));
const A=group('original'),B=group('on');
report.short={order:['original','on','on','original'],from:25,to:99,comparison:compare(A[0],B[0])};
for(const [version,runs] of [['baseline',A],['combined',B]]){
  const [a,b]=runs;
  compare(a,b);equalCounters(a.samples,b.samples);
  const stock=readRun(root,version==='baseline'?'original-dash-1':'on-dash-2');
  equalCounters(stock.samples,a.samples.slice(0,99));
  const slices=runs.map(r=>r.samples.slice(24,99));
  report.short[version]={pooled:summarize(slices.flat()),runs:slices.map(summarize),
    focus:runs.map(r=>r.samples.slice(35,41).map(s=>({tick:s.tick,active:s.active,masked:s.masked,stepMs:round(s.stepMs),simMs:round(s.simMs)}))),
    at136:a.samples[135].active,at279:a.samples[278].active,updatesWithRegistration:a.samples[98].full};
  if(version==='combined')assert(a.samples.every(r=>r.bypass===0)&&a.samples[39].masked===4670&&a.samples[135].active===106);
}
save(join(root,'results1','combined.json'),report);
console.log(JSON.stringify({checks:report.matched58,baseline:report.short.baseline.pooled,combined:report.short.combined.pooled}));
