// Compare the telemetry-only revision with the timed revision, including the
// original source bytes and both native switch states. Arguments are private.
import assert from 'node:assert/strict';
import {resolve,join} from 'node:path';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const [old,current,oldOn,newOn,oldOff,newOff,raw,dest]=process.argv.slice(2).map(x=>resolve(x));
const json=(d,n)=>JSON.parse(readFileSync(join(d,n+'.json'),'utf8'));
const before=json(old,'overlay'),after=json(current,'overlay');
assert.equal(before.candidate,'9feba2e1068309428e8b102b7f605de58b43a399750f411b4c1ffbd20dff5078');
assert.equal(before.before,after.before);assert.deepEqual(before.changed,after.changed);
assert.deepEqual(Object.keys(before.files),Object.keys(after.files));
const path='src/world/solver-regions.ts',from='stats.peak=Math.max(stats.peak,handles.length);',to='stats.peak=Math.max(stats.peak,stats.masked);';
for(const k of Object.keys(before.files)){
  const bytes=(dir,p)=>{
    const buf=readFileSync(join(dir,k));
    assert.equal(createHash('sha256').update(buf).digest('hex'),p.files[k][1]);return buf.toString('utf8');
  };
  const a=bytes(old,before),b=bytes(current,after);
  if(k===path)assert.equal(a.split(from).length,2);
  assert.equal(b,k===path?a.replace(from,to):a);
}
const common=({test,source,overlay,samples,...r})=>r;
const stable=({stepMs,solveMs,rebuildMs,simMs,...s})=>s;
function check(a,b){
  const x=json(a,'private'),y=json(b,'private');
  assert.equal(x.source,before.candidate);assert.equal(y.source,after.candidate);
  assert.deepEqual(common(x),common(y));assert.deepEqual(x.samples.map(stable),y.samples.map(stable));
  assert.equal(x.ticks,279);assert.equal(x.raw60.length,13);
  return {ticks:x.ticks,trace:x.path.trace,enableSamples:x.raw60.length,
    comparisons:x.raw60.reduce((n,s)=>n+s.checks,0),allNonTimingReadsEqual:true};
}
const observed=json(raw,'observed');
assert.equal(observed.candidate,after.candidate);assert.equal(observed.observedPeak,7010);
const report={timed:before.candidate,final:after.candidate,path,from,to,otherCodeIdentical:true,
  on:check(oldOn,newOn),off:check(oldOff,newOff),observed};
writeFileSync(dest,JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});
console.log(JSON.stringify(report));
