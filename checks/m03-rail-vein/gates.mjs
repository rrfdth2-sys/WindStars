// Reconcile original/ON walks. This gate reports preservation and HOLD separately.
// No tolerance, rerouting, contact filtering, or automatic approval of the station.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
const base='checks/m03-rail-vein/',file=n=>JSON.parse(read(n));
const raw='private/route-on.json',a=file(base+'route-original.json'),b=file(raw),geo=file(base+'geometry.json');
assert.equal(b.candidate,geo.source);
assert.deepEqual(b.bounds,geo.box);
assert.equal(sha(read('private/route-original.json')),sha(read(base+'route-original.json')));
const fields=['pin','route','base','step','roster','radius','sweep','begin','end','deltaM','start','endCounts','ticks','metres','outM','regions','air','faults','stops','snapshots','trace','sample'];
for(const key of fields)assert.deepEqual(b[key],a[key],key);
for(const key of ['minRailM','minOuterM','minHeadM','maxFootGapM','maxMoveM'])assert.equal(a.metrics[key],b.metrics[key]);
assert(b.metrics.minBoxM>0&&b.metrics.minSpurM>0);
assert.equal(b.faults.length,0);assert(b.stops.every(x=>x.canStand));
const ungroundedStops=b.stops.filter(x=>!x.grounded);
const rail=b.snapshots.filter(s=>s.k==='board-end');
assert.equal(rail.length,2);
for(const e of rail) {
 assert.equal(e.station,'m02.tide-ledge.b');assert.equal(e.owner,'m02.ridge-tide');assert.equal(e.phase,'ride');
 assert.equal(e.s,rail[0].s);assert.deepEqual(e.xyz,rail[0].xyz);assert.equal(e.cart,rail[0].cart);
}
assert(b.snapshots.every(e=>!e.grant&&e.cap===b.snapshots[0].cap));
const z=b.stops.filter(e=>e.label==='south'),near=b.stops.find(e=>e.label==='lookout'),turn=b.stops.find(e=>e.label==='west');
assert.equal(z.length,2);assert.equal(near.region,'windstars.base.network.vault-link');
const inner=b.air.filter(e=>e.tick>=z[0].tick&&e.tick<z[1].tick);
assert.equal(inner.length,0);
const outside=b.snapshots.filter(e=>!e.owner);
assert(outside.length>0&&outside.every(e=>e.phase==='walk'&&e.canBoard==='false'));
const holds=[];
if(ungroundedStops.length)holds.push('Stop sample not grounded');
if(b.air.length)holds.push('Any ungrounded step');
if(b.metrics.minRailM<.8)holds.push('Station-side rail gap below 0.8 m');
const summary={
 scope:'ON/OFF parity of the real native R20 walk with the same fixed-step stick sequence. No driving. Grounding and rail clearance remain separate strict gates.',
 originalSHA256:sha(read(base+'route-original.json')),candidateSHA256:sha(read(raw)),source:geo.source,compared:fields,trace:b.trace,
 metric:b.metrics,step:b.step,steps:b.ticks,metres:b.metres,canStandStops:b.stops.length,groundedStops:b.stops.length-ungroundedStops.length,ungroundedStops,
 inner:{from:z[0],to:z[1],distanceM:z[1].metres-z[0].metres,ungrounded:inner.length,lookout:near,turn},
 platform:{sameParkedCar:rail[0].cart,owner:rail[0].owner,s:rail[0].s,reboard:true,deltaM:b.deltaM,air:b.air},
 fallback:{count:outside.length,station:outside[0].station,cart:outside[0].cart,
 note:'m02-jade-mirror-entry updateUI uses its default service when no owner is active. Ignore the fallback cart/label on foot. Compare the roster and actual board events instead.'},
 nativeParity:'PASS',originalStrictSafety:holds.length?'HOLD':'PASS',holds,
 notRun:['full production Web launch','active service','M02/P0 integrated version','Windows','Android','sustained frame time']
};
for(const [name,body] of [['route-on.json',read(raw)],['walk-gates.json',JSON.stringify(summary,null,2)+'\n'],['seam.json',read('private/seam.json')]])
 write(base+name,body,{flag:'wx'});
console.log(JSON.stringify({parity:summary.nativeParity,scope:summary.originalStrictSafety,holds,inner:summary.inner.distanceM,metrics:b.metrics,trace:b.trace}));
