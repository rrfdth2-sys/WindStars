// Compare the original private joint host, a patch with the switch absent,
// and its opt-in player path. Keep all 57.1 gameplay assertions in every stock lane.
import {measure} from './meter.mjs';
import assert from 'node:assert/strict';
import {join,resolve} from 'node:path';
import {load,sub,sha,save,digest,prod,driver} from './host.mjs';
import {view,useOverlay,files} from './overlay.mjs';
const [variant,lane,...paths]=process.argv.slice(2);
assert(paths.length===6&&Object.hasOwn(driver,lane),'node native.mjs original|off|on LANE CHECKS57 WORK57 RECOVERY SYNTHETIC_SEED OVERLAY NEW_DIR');
const [checks,work,rec,seed,overlay,out]=paths.map(x=>resolve(x));
const env=await load(checks,work,rec,seed);
const host=env.stage(lane,out),original=host.original;
const code=measure(useOverlay(host.code,env,variant,overlay));
const report=host.run(code);
assert.equal(report.state,original.state);
assert.equal(report.source,variant==='original'?digest:view(env,overlay));
if(variant!=='original')assert.deepEqual(report.overlay,Object.fromEntries(Object.entries(files).map(([k,v])=>[k,v[1]])));
assert.deepEqual(report.bootstrap,original.bootstrap);
assert.equal(report.ticks,report.samples.length);
assert.deepEqual(report.path,original.path,'full trajectory incl. grounded/air/flight/climb and coach');
assert.deepEqual(report.contacts,original.contacts);
assert.deepEqual(report.candidateKeys,original.candidateKeys);
const strip=rows=>rows.map(({p0,...rest})=>rest);
assert.deepEqual(strip(report.events),strip(original.events));
if(variant!=='on'){
  assert.deepEqual(report.firstFallback,original.firstFallback);
  assert.deepEqual(report.guards,original.guards);
  assert.deepEqual(report.perf,original.perf);
  assert.deepEqual(report.events,original.events);
}else{
  if(lane==='dash')assert(!report.firstFallback);
  else if(lane==='spawn'){
    const e=report.events.find(x=>x.s==='called');
    assert(!e.p0.fallback&&report.firstFallback?.why==='dock55-owner'&&report.firstFallback.tick>e.tick);
    assert.equal(report.guards.dock.epoch,0);
  }else assert.deepEqual(report.firstFallback,original.firstFallback);
}
const tail=report.samples.at(-1);
console.log(JSON.stringify({variant,lane,ticks:report.ticks,fallback:report.firstFallback??null,builds:tail.full,active:tail.active,
  path:report.path.trace,originalGameTrace:true,replaySource:report.source,webReference:prod}));
