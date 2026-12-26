import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {save,json,pinned} from './host.mjs';
import {source,hash,pick,clean,readRun,equalCounters,compare,pair,brief,mark} from './compare.mjs';
assert.equal(process.argv.length,5,'node review.mjs CHECKS57 RUNS NEW_REPORT');
const [checks,root,out]=process.argv.slice(2).map(x=>resolve(x));
const load=id=>readRun(root,id);
const original=name=>json(join(checks,'native-'+name+'.json'));
const dashRef=JSON.parse(pinned(join(checks,'dash-comparison.json'),'0ff90baeb52f78b2637de3018892836b62f253b82e476576fdaa32c4e6fa759a'));
const result={...source,units:'First/last ticks inclusive. One registration update excluded from windows. Only live plans count for selectedPeak.'};
for(const id of ['dash','spawn']){
  const a=load('original-'+id+'-1'),b=load('on-'+id+(id==='dash'?'-2':'-1')),ref=original(id);
  assert.deepEqual(ref.path,a.path);assert.deepEqual(ref.events,a.events);assert.deepEqual(ref.firstFallback,a.firstFallback);
  const row=result[id]={comparison:compare(a,b),baseline:brief(a),candidate:brief(b)};
  const track=(ticks,phases)=>{
    row.points=ticks.map(tick=>mark(a,b,tick));
    row.windows=Object.fromEntries(Object.entries(phases).map(([k,[l,r]])=>[k,pair(a,b,l,r)]));
  };
  if(id==='dash'){
    const off=load('off-dash-1');
    equalCounters(a.samples,off.samples);
    compare(a,off);assert.deepEqual(a.events,off.events);assert.deepEqual(a.guards,off.guards);
    row.switchOff=brief(off);
    const e=clean(b.events).find(e=>e.s==='legal-dash');
    assert.deepEqual(e,dashRef.candidate);assert.deepEqual(e,dashRef.reference);
    assert(dashRef.first35RoundedPositionsMatch&&dashRef.finalDifferenceM===0);
    row.originalR8={source:dashRef.referenceSource,archive:'R8-57.1 dash-comparison.json',sameLegalDashEvent:true,
      first35RoundedPositionsMatch:dashRef.first35RoundedPositionsMatch,finalDifferenceM:dashRef.finalDifferenceM};
    row.action=pick(e,'actions input from distanceM peakStepM positions queue hits');
    track([24,35,36,40,99],{action:[25,99],afterTrigger:[36,99]});
    assert.deepEqual(b.samples.filter((s,i)=>s.bypass>(b.samples[i-1]?.bypass??0)).map(s=>s.tick),[40]);
    row.solverBypassTicks=[40];
  }else{
    track([24,25,44,45,831,866,931,1736,1737,2224,2255,2326,2335,2774,2974,3666,3667,7289],{
      first:[25,866],firstAfterTrigger:[45,866],second:[1737,2255],throughLanding:[25,2255],
      approach:[2256,2974],coachCall:[2975,3666],beforeDoor:[1,3666],fromDoor:[3667,7289]
    });
    row.landings=b.events.filter(e=>e.s.startsWith('flight-land-')).map(e=>pick(e,'tick position grounded horizontalM errorM'));
    row.backTo106=b.samples.filter((s,i)=>s.active===106&&b.samples[i-1]?.active>106).map(s=>s.tick);
    row.climb=b.climbObservations.map(e=>pick(e,'tick vy wall grounded'));
    row.dock=pick(b.guards.dock,'epoch opens closes parts open');
    assert.equal(b.firstFallback.why,'dock55-owner');assert.equal(b.firstFallback.tick,3667);
    row.coachEvents=b.events.filter(e=>e.tick>=3666).map(e=>[e.tick,e.s]);
    row.bootstrap=pick(b.bootstrap,'forgeCount guarded56 vehicles lifts active buffers closedPort forgeM publicRoute');
  }
}
const game={...source,stock:{},extensions:{}};
for(const name of ['fault','raw','brake','mine']){
  const a=original(name),b=load('on-'+name+'-1');
  assert.deepEqual(a.path,b.path);assert.deepEqual(clean(a.events),clean(b.events));assert.deepEqual(a.firstFallback,b.firstFallback);
  assert.deepEqual(a.bootstrap,b.bootstrap);assert.deepEqual(a.contacts,b.contacts);
  const row=game.stock[name]={comparedTo:'57.1 archived stock receipt',samePath:true,sameEvents:true,trace:b.path.trace,
    coachTrace:b.path.coachTrace,eventsSHA:hash(clean(b.events)),...brief(b)};
  if(name==='brake')row.emergency=pick(b.events.at(-1),'at speed after atNext grantRefused advanceM held door rest still unchanged');
  if(name==='mine')row.mine=b.events.slice(-2).map(e=>({tick:e.tick,vehicle:e.vehicle,passengerDisabled:e.passengerDisabled,
    ...pick(e.dock,'epoch opens closes open parts fixed')}));
}
for(const name of ['wall','slope','lake','gallery','blocked']){
  const tag=name+(name==='gallery'?'-2':'-1');
  const a=load('original-'+tag),b=load('on-'+tag);
  assert(a.actual.length&&b.actual.length&&!b.firstFallback);
  const row=game.extensions[name]={comparison:compare(a,b),baseline:brief(a),candidate:brief(b)};
  for(const key of ['wall','slope','water','obstruction'])assert.deepEqual(a[key],b[key]);
  row.points=clean(b.events).filter(e=>e.position).map(e=>pick(e,'s tick position grounded layer depth'));
  if(name==='slope'){
    row.slope=pick(b.slope,'checked path air offGround wet minHP maxStep maxDrop metres rise strictGround exitRestorable');
    row.slope.start=pick(b.slope.spawn,'tick xyz layer');
    row.slope.finish=pick(b.slope.finish,'tick xyz layer');
  }
  if(b.water)row.water=pick(b.water,'body drift dive rise swim reverse restoreError');
  if(name==='wall')row.wall=pick(b.wall,'gap first hits peak distance clearance drift held grounded');
  if(name==='blocked'){
    row.obstruction=pick(b.obstruction,'realAvatar realCart crossMisses disabledMiss firstHit when hits decision initialSpeed stopSpeed arm travelToBlock brakingDistance frames clearDistance held oldKeys otherTrainUnchanged');
    row.obstruction.support=b.obstruction.proof.map(x=>pick(x,'normalY errorM raisedMiss'));
  }
}
mkdirSync(out,{mode:0o700});
save(join(out,'native.json'),result);
save(join(out,'gameplay.json'),game);
console.log('Checked matched native trajectories and events, negative tests and field extensions.');
