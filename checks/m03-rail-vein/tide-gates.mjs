// Audit the post-relocation, single-owner run against the earlier three-owner pair.
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const base='checks/m03-rail-vein/',j=p=>JSON.parse(read(p)),hash=p=>createHash('sha256').update(read(p)).digest('hex');
const file='private/route-tide.json',b=j(file),off=j(base+'route-original.json'),early=j(base+'route-on.json'),geo=j(base+'geometry.json');
assert.equal(b.rockFinish,geo.rockFinish);assert.equal(b.candidate,geo.source);
assert.deepEqual(b.bounds,geo.box);assert.deepEqual(b.start,b.endCounts);
assert.equal(b.roster.length,1);assert.equal(b.roster[0][0],'m02.ridge-tide');
assert.deepEqual(b.roster[0],off.roster.find(e=>e[0]==='m02.ridge-tide'));
assert.deepEqual(b.metrics,early.metrics);
for(const k of ['trace','ticks','step','stops','air','faults','sample','regions','metres','deltaM','begin','end']){
 assert.deepEqual(b[k],off[k]);assert.deepEqual(b[k],early[k]);
}
assert.equal(b.snapshots.length,off.snapshots.length);
for(const [i,s] of b.snapshots.entries()){
 assert(s.closed&&s.westInactive);assert.equal(s.cart,off.snapshots[0].cart);
 for(const k of ['s','k','phase','canBoard','cart','capsule','grounded','cap','xyz','ticks']){
   if(k==='cart'&&!off.snapshots[i].owner)continue;
   assert.deepEqual(s[k],off.snapshots[i][k]);
 }
}
const boards=b.snapshots.filter(s=>s.k==='board-end');assert.equal(boards.length,2);
assert.deepEqual(boards[0],boards[1]);assert.equal(boards[0].phase,'ride');
const south=b.stops.filter(s=>s.label==='south'),gaps=b.stops.filter(s=>!s.grounded);
assert.equal(south.length,2);const inner=b.air.filter(e=>e.tick>=south[0].tick&&e.tick<south[1].tick);
assert(!b.faults.length&&!inner.length&&b.metrics.minBoxM>0&&b.metrics.minOuterM>=.8);
const strict=b.air.length===0&&!gaps.length&&b.metrics.minRailM>=.8;
const summary={
 scope:'Final V2 attachment and actual R20 openTideShaft service only, synthetic initial S12 placement. No yard, other rail owners, surface road/vegetation, UI rendering or driving.',
 runtimeCommit:'d90f38a725736b6ee75c06b482372794b28085b0',earlierThreeServiceCommit:'3d26eca133da52578f7944ebcb5865a03082af8a',
 content:b.candidate,mount:b.rockFinish,receipt:hash(file),trace:b.trace,steps:b.ticks,metres:b.metres,deltaM:b.deltaM,
 actors:b.start,metrics:b.metrics,inside:{ticks:south[1].tick-south[0].tick,metres:south[1].metres-south[0].metres,ungrounded:inner.length},
 outside:{air:b.air,ungroundedStops:gaps},board:boards[1],sameParkedCar:'PASS',walkParity:'PASS',
 strictSafety:strict?'PASS':'HOLD',stationSideThresholdM:.8,
 notRun:['final three-service combination','moving vehicle','integrated P0-53 / M02','full Web session','Windows GPU','touch','APK']
};
write(base+'route-tide.json',read(file),{flag:'wx'});
write(base+'tide-gates.json',JSON.stringify(summary,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(summary));
