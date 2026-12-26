// Observe the final native peak through full restore after an unsupported edit.
import assert from 'node:assert/strict';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const [overlay,checks,work,rec,seed,out]=process.argv.slice(2).map(x=>resolve(x));
const script=name=>import(pathToFileURL(join(overlay,name+'.mjs')));
const {load,sub,save}=await script('host');
const {measure}=await script('meter'),{useOverlay,view}=await script('overlay');
const env=await load(checks,work,rec,seed),h=env.stage('raw',out);
const s=measure(useOverlay(h.code,env,'on',overlay));
const r=h.run(sub(s,'extra:z.static60,','extra:z.static60,observedPeak:z.peak,'));
assert.equal(r.source,view(env,overlay));assert.equal(r.ticks,27);
assert.deepEqual(r.path,h.original.path);assert.deepEqual(r.firstFallback,h.original.firstFallback);
assert.equal(r.firstFallback.tick,25);assert.equal(r.firstFallback.why,'query56-player-edit');
let peak=0;
for(const row of r.samples){
  peak=Math.max(peak,row.masked);
  assert.equal(row.observedPeak,peak);
  if(row.tick>=25)assert(!row.masked&&!row.extra.masked&&row.active===7784);
}
assert.equal(peak,7010);
const summary={candidate:r.source,trace:r.path.trace,ticks:r.ticks,firstFallback:r.firstFallback.tick,observedPeak:peak};
save(join(out,'observed.json'),summary);console.log(JSON.stringify(summary));
