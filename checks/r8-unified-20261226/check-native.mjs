// Offline proof checks. Real runs are produced with native.mjs and dash-reference.mjs.
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {json,here,pin,slot} from './inputs.mjs';
const read=k=>json(join(here,k+'.json'));
const source=read('source'),web=read('web-coach'),all={};
const event=(r,k)=>{const rows=r.events.filter(e=>e.s===k);assert.equal(rows.length,1,k);return rows[0]};
const near=(a,b,e=1e-5)=>assert(Math.abs(a-b)<e,a+' != '+b);
for(const lane of ['survey','ride','brake','mine','spawn','dash','fault','raw']){
  const a=all[lane]=read('native-'+lane),boot=a.bootstrap;
  assert.equal(a.lane,lane);assert.equal(a.state,'PASS_'+lane.toUpperCase());
  assert.equal(a.source,pin.result.sha256);assert.equal(a.inputs.manifest,web.manifest.sha256);
  assert.deepEqual(a.inputs,all.survey.inputs);assert.equal(a.main,all.survey.main);
  assert(a.path.worldSteps===a.ticks&&a.path.noRescueWarp&&a.settlement);
  assert(boot.guarded56&&boot.active===106&&boot.forgeCount===7784&&boot.vehicles===5&&boot.lifts===2);
  assert.equal(new Set(boot.owners).size,3);assert.equal(boot.authority,'native-services-only');
  assert.deepEqual(boot.buffers,[true,true]);assert(!boot.publicRoute);
  assert(boot.closedPort==='m02.ridge-link.run.end');near(boot.forgeM,1040.450733);
  const start=event(a,'restored'),blank=['survey','spawn','dash','fault','raw'].includes(lane);
  assert(start.yardHidden&&start.grounded&&start.legacyKeys===(blank?0:8));
  assert(boot.empty===blank&&boot.restored===!blank);assert(a.candidateKeys.includes(slot));
  if(blank)assert(start.deckM>320);
  else{
    assert(start.deckM>13&&start.deckM<14);
    assert(event(a,'v2-before-station').unchanged===8);
    assert.equal(event(a,'choose').via,'original seven-step exterior ramp');
  }
}
const {spawn,ride,brake,mine,dash,fault,raw}=all;
for(const a of [spawn,ride]){
  const t=a.trips,get=k=>event(a,k);
  assert(t.same&&t.unchangedMine&&t.handleCount===5&&t.peakGap===0);
  assert.deepEqual(t.motions,['calling','docked','outbound','east','inbound','docked']);
  near(t.occupiedM,37.4785797);near(t.totalM,56.2178695);
  assert(get('choose').walkedM>14&&get('choose').climbTicks===1);
  const seat=get('seated');assert(seat.queue===0&&seat.safeReload);
  assert.deepEqual(seat.camera,['window','exterior','window']);
  assert(get('east-end').locked&&get('east-end').noExit&&get('back-same-train').queue===0);
  const stand=get('stand-40');assert(stand.tick-stand.from===40&&stand.queue===0&&!stand.actions.length&&stand.driftM<.001);
  for(const k of ['inside-refused','plate-refused']){
    const e=get(k);assert(e.hits.includes('avatar')&&e.fixed&&!e.closed&&e.refused>0);
  }
  const clear=get('plate-clear');assert(clear.closed&&!clear.fixed&&!clear.refused);
  assert.deepEqual(clear.hits,['clear','clear']);assert(clear.offsetM-get('plate-refused').offsetM>.65);
  assert(get('same-car-reentry').enabled&&get('sealed-again').closed);
  assert(get('ordinary-reload').reopened&&get('ordinary-reload').legacy===(a===spawn?0:8));
  assert(a.firstFallback.active===7784&&get('ordinary-reload').p0.active===7784);
  assert(a.perf.opened.mineEpoch===0&&!a.perf.opened.mineOpen);
}
for(const i of [0,1])assert(event(spawn,'flight-land-'+i).grounded&&event(spawn,'flight-land-'+i).horizontalM>120);
assert(spawn.firstFallback.fly&&spawn.firstFallback.why==='out-of-domain-or-motion');
assert(ride.firstFallback.why==='dock55-owner'&&ride.firstFallback.phase==='docked');
assert(event(ride,'called').p0.active===106&&event(ride,'opened').p0.active===7784);
assert.equal(ride.path.airTicks,21);
const stop=event(brake,'emergency');
assert(stop.atNext===stop.at+1&&stop.speed>0&&stop.after===0&&!stop.advanceM&&stop.still>=30&&!stop.door);
assert(stop.held==='user-stop'&&stop.unchanged===8&&stop.p0.active===106&&!brake.firstFallback);
const up=event(mine,'original-mine-unmodified'),down=event(mine,'original-mine-closed');
assert(up.vehicle!==event(ride,'coach-only').coach&&up.vehicle===event(ride,'coach-only').originalMine);
assert(up.passengerDisabled&&up.dock.open&&up.dock.parts===8&&up.dock.count===9);
assert(!down.dock.open&&down.dock.count===1&&down.dock.rebinds===2&&down.dock.epoch===2);
assert(!mine.firstFallback&&down.p0.active===106&&mine.guards.proof.covered>0&&mine.guards.proof.railChecked>0);
for(const [a,why] of [[fault,'shape-change:setRadius'],[raw,'query56-player-edit']]){
  const changed=event(a,'unsupported-edit'),restored=event(a,'fallback-retained');
  assert(changed.testOnly&&changed.changed&&changed.before===106&&changed.active===7784);
  assert(changed.p0.fallback===why&&restored.restoredShape&&restored.p0.active===7784&&restored.p0.fallback===why);
}
const c=read('dash-comparison'),ref=read('native-reference');
assert.equal(c.referenceSource,source.clean);assert.equal(c.referenceWeb,pin.reference.web);
assert.equal(c.candidateSource,dash.source);assert.equal(c.candidateWeb,dash.inputs.manifest);
assert(ref.state==='PASS_REFERENCE_DASH'&&ref.source===c.referenceSource&&ref.inputs.manifest===c.referenceWeb);
const {p0,...move}=event(dash,'legal-dash');assert.deepEqual(move,c.candidate);assert.deepEqual(c.reference,event(ref,'legal-dash'));
assert(c.first35RoundedPositionsMatch&&c.finalDifferenceM===0&&c.candidateSteps===c.referenceSteps);
assert.deepEqual(c.reference,move);assert(move.input==='KeyQ'&&move.hits[0]==='lunge'&&move.distanceM>2.8);
assert(dash.firstFallback.why==='out-of-domain-or-motion'&&dash.firstFallback.action==='lunge'&&p0.active===7784);
console.log('PASS native',JSON.stringify(Object.fromEntries(Object.entries(all).map(([k,v])=>[k,v.ticks]))),
  'same car',ride.trips.occupiedM,'m. Flight, Q, passenger opening and net FPS remain HOLD.');
