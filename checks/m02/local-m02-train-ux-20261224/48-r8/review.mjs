// Recheck numeric evidence from the same private bundle. Does not regenerate it.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {join} from 'node:path';
import {here,json,sha,slot,origin,seedSHA,namespace} from './inputs.mjs';
import './review-build.mjs';
import './review-sign.mjs';
const get=f=>json(join(here,f+'.json'));
const candidate=get('web-coach'),original=get('source');
const native=lane=>{
  const r=get('native-'+lane);
  assert(r.state==='PASS_'+lane.toUpperCase()&&r.source===candidate.source&&r.inputs.manifest===candidate.manifest.sha256);
  assert.equal(r.inputs.seed,seedSHA);
  assert(r.path.noRescueWarp&&r.ticks===r.path.worldSteps&&r.settlement);
  const b=r.bootstrap;
  assert(!b.publicRoute&&b.forgeM>1040.45&&b.forgeM<1040.46&&b.buffers.length===2&&b.buffers.every(Boolean));
  assert(new Set(b.owners).size===3&&b.authority==='native-services-only'&&b.vehicles===5&&b.lifts===2);
  assert(b.closedPort==='m02.ridge-link.run.end'&&b.active<7784);
  const event=s=>{const rows=r.events.filter(e=>e.s===s);assert.equal(rows.length,1,lane+' '+s);return rows[0]};
  const first=event('restored');
  assert(first.yardHidden&&first.grounded&&first.deckM>12);
  if(['survey','spawn'].includes(lane))assert(b.empty&&!b.restored&&first.deckM>300);
  else assert(!b.empty&&b.restored&&first.legacyKeys===8&&event('v2-before-station').unchanged===8);
  if(lane!=='survey'){
    assert.equal(r.ssrTimeoutMs,600000);
    assert.equal(r.main,original.modes.coach.changes['src/main.ts']);
    assert(r.candidateKeys.every(k=>k===slot||k===namespace+'wind-stars-v1'));
    const arrival=event('choose');assert(arrival.grounded&&arrival.walkedM>12);
    assert.equal(r.events.filter(e=>e.p0).every(e=>!e.p0.fallback||e.p0.active===7784),true);
  }
  return {r,event};
};
const survey=native('survey').r;
assert(survey.route.station==='m02.ridge-tide.exchange'&&survey.route.stationId==='m02.silver-ridge.a');
const ride=lane=>{
  const {r,event}=native(lane),trips=r.trips;
  assert.equal(event('coach-only').coach,'m02.ridge-tide.exchange.car.passenger');
  assert.equal(event('seated').queue,0);assert(event('seated').safeReload);
  assert(event('east-end').locked&&event('east-end').noExit);
  assert(!event('back-same-train').queue&&event('back-same-train').m===trips.totalM);
  const inside=event('inside-refused');
  assert(inside.cabin&&!inside.deck&&!inside.closed&&inside.fixed&&inside.refused===1);
  assert.deepEqual(inside.hits,['clear','avatar']);
  assert.deepEqual(event('seated').commands,['KeyE','KeyQ','KeyZ','KeyR','Space','KeyX']);
  assert.deepEqual(event('seated').camera,['window','exterior','window']);
  assert.equal(event('called').p0.active,lane==='ride'?106:7784);
  for(const s of ['opened','seated','back-same-train','plate-clear','world-out','ordinary-reload']){
    const p=event(s).p0;
    assert.equal(p.fallback,lane==='ride'?'dock55-owner':'out-of-domain-or-motion');assert.equal(p.active,7784);
  }
  const stand=event('stand-40');
  assert(stand.driftM<.005&&stand.queue===0&&stand.actions.length===0);
  const refused=event('plate-refused'),clear=event('plate-clear');
  assert.deepEqual(refused.hits,['avatar']);assert(refused.fixed&&refused.deck&&!refused.cabin&&!refused.closed&&refused.refused===1);
  assert.deepEqual(clear.hits,['clear','clear']);assert(!clear.fixed&&clear.closed&&clear.deck&&!clear.cabin&&!clear.refused);
  assert(clear.offsetM>refused.offsetM+.4);assert(event('same-car-reentry').enabled);
  assert(event('ordinary-reload').reopened);
  assert(trips.same&&trips.unchangedMine&&trips.peakGap<.001&&trips.peakBody<.07);
  for(const n of ['calling','outbound','inbound'])assert(Math.abs(trips.metres[n]-18.73929)<.001);
  assert(Math.abs(trips.occupiedM-37.47858)<.001&&Math.abs(trips.totalM-56.21787)<.001);
  assert(trips.lockedTicks>1600&&trips.handleCount===5);
  assert.equal(r.path.climbTicks,r.climbObservations.length);
  assert.deepEqual(trips.motions,['calling','docked','outbound','east','inbound','docked']);
  assert.deepEqual(r.candidateKeys,[slot,namespace+'wind-stars-v1']);
  assert(event('ordinary-reload').legacy===(lane==='ride'?8:0));
  return trips;
};
const browser=mode=>{
 const r=get('browser-'+mode);assert.deepEqual(r.build,candidate.manifest);
 assert(r.source===candidate.source&&r.status==='PASS_R8_P55_WEB_'+mode.toUpperCase());
 assert.equal(r.entry.url,origin+'/index.html');assert.equal(r.entry.namespace,namespace);
 assert(r.entry.isolatedBrowserContext&&r.errors.length===0&&r.network.external===0);
 assert(r.network.owner.length===1&&r.network.owner[0].includes('sealed-cells'));
 const event=kind=>{const rows=r.events.filter(e=>e.kind===kind);assert.equal(rows.length,1,mode+' '+kind);return rows[0]};
 const start=event('world-ready'),p=start.owners;
 assert(p.rendered&&p.bones===65&&p.clips===28&&p.active===106&&p.total===7784&&!p.fallback);
 assert(start.hidden&&!start.sw.controlled&&!start.sw.registered&&!start.forge.routable&&start.forge.endBuffers===2);
 assert.equal(new Set(p.ownerIds).size,3);assert.equal(p.authority,'native-services-only');
 assert.equal(p.lifts,2);assert.equal(p.vehicles,5);
 assert(start.away>12&&event('verified').existingCandidateSlot===slot);
 const copies=r.events.filter(e=>e.positionSHA);
 assert(copies.length>0&&copies.every(e=>e.unchanged===(mode==='blank'?0:8)&&!e.parked));
 if(mode==='blank'){
   const free=event('free-meadow');
   assert(start.away>300&&free.movedM>.33&&free.stationHidden&&free.inputs.every(i=>i.trusted));
 }else{
   assert.equal(r.test,sha(read(join(here,'web.mjs'))));assert.equal(r.fixture,survey.fixture);assert(copies.every(e=>e.stars===2&&e.visitKept));
   assert(event('outside-ramp').disabled&&!event('outside-ramp').deck);
   const deck=event('original-deck');assert(deck.steps>start.owners.steps&&deck.passenger.points.length===5);
   assert.deepEqual(deck.stock,start.stock);
   assert(r.hits.every(h=>h.rect.width>=44&&h.rect.height>=44&&h.clear===5&&
    Math.min(h.point[0]-h.rect.x,h.point[1]-h.rect.y,h.rect.x+h.rect.width-h.point[0],h.rect.y+h.rect.height-h.point[1])<=4.001));
   assert.equal(r.hits[0].name,'passenger');
   assert.equal(event('empty-approach').id,start.coach);
 }
 return {r,event};
};

const v=ride('ride'),rideRun=native('ride');
assert.equal(rideRun.event('ordinary-reload').legacy,8);
assert.deepEqual(rideRun.r.candidateKeys,[slot,namespace+'wind-stars-v1']);
assert.equal(rideRun.r.path.climbTicks,rideRun.r.climbObservations.length);
const fresh=browser('blank'),reset=browser('brake');
const stop=reset.event('emergency-holds');
assert(stop.clickTick+1===stop.nextTick&&stop.speedBefore>.45&&stop.firstHoldSpeed===0&&stop.speedAfter===0);
assert(stop.legs===0&&!stop.door&&stop.stillTicks>=24);
assert(stop.clicks.every(e=>e.trusted)&&['passenger','stop'].every(key=>stop.clicks.some(e=>e.control===key)));
assert(reset.event('reset-control').sameStock&&reset.event('reset-control').chooser);
assert.deepEqual(reset.r.hits.map(t=>t.name),['passenger','stop','restart']);
const results={nativeTicks:rideRun.r.ticks,vehicleM:v.totalM,loadedM:v.occupiedM,emptyM:v.metres.calling,
  driftAfterStandingM:rideRun.event('stand-40').driftM,atPlateM:rideRun.event('plate-refused').offsetM,
  clearM:rideRun.event('plate-clear').offsetM,blankMoveM:fresh.event('free-meadow').movedM,
  emergency:[stop.speedBefore,stop.firstHoldSpeed],oldKeys:reset.event('after-restart').unchanged,
  performance:'HOLD dock55-owner / out-of-domain-or-motion',ground:'HOLD',s12:'NOT RUN',newTrackM:0,routeGrant:false};

const meadow=native('spawn'),ride2=ride('spawn');
assert.deepEqual(ride2,v);
assert.equal(meadow.event('restored').legacyKeys,0);
assert.equal(meadow.event('flight-start-0').p0.active,106);
assert.equal(meadow.event('flight-approach-0').p0.fallback,'out-of-domain-or-motion');
for(const i of [0,1]){
 const start=meadow.event('flight-start-'+i),end=meadow.event('flight-land-'+i);
 assert(start.wing>.998&&end.errorM<1&&end.grounded&&end.horizontalM>110);
 assert.equal(end.p0.active,7784);
}
assert(meadow.event('original-access').grounded&&meadow.event('original-access').error<.2);
assert(meadow.event('choose').climbTicks===1&&rideRun.event('choose').climbTicks===1);
assert(Math.abs(meadow.r.climbObservations[0].deckM-rideRun.r.climbObservations[0].deckM)<.01);
results.fromMeadow=meadow.r.ticks;
results.firstLandingM=meadow.event('flight-land-0').horizontalM;
results.secondLandingM=meadow.event('flight-land-1').horizontalM;
results.entryClimbM=rideRun.r.climbObservations[0].deckM;

assert.equal(fresh.r.test,'a72a78fd6cd09a846d57a2b851bfe799a3701768f9c378e8f2ff8d47382249fc');
const joint=get('web-touch'),tagged=get('touch-source'),jointSurvey=get('touch-survey'),jb=get('touch-brake');
assert.equal(tagged.base,candidate.source);assert.equal(tagged.reverted,candidate.source);assert.equal(tagged.parentWeb,candidate.manifest.sha256);
assert.equal(tagged.generator,sha(read(join(here,'touch.mjs'))));
assert.equal(tagged.commit,'3ad40a218a1bf1841aa4b461dd1887a3fc82de2e');
assert.equal(tagged.panel,'m02-coach-panel');assert.equal(tagged.selectors,22);
assert.deepEqual(Object.keys(tagged.modes.coach.changes),['src/cartography/m02-coach-service.local.ts','src/style.css']);
assert.equal(joint.source,tagged.modes.coach.sha256);
assert.equal(joint.manifest.sha256,'9b4382923636c4eb8adcbd160de4fe31c3eff1ce57ac4d117c3033b014a73dc5');
assert(joint.status==='PASS_BUILD'&&joint.staticIdentical===70&&joint.scope===30&&joint.typecheck);
for(const k of ['allowList','owners','entry','originalR8'])assert.deepEqual(joint[k],candidate[k]);
for(const h of [jointSurvey,jb]){
  assert.equal(h.source,joint.source);assert.equal(h.main,rideRun.r.main);
  assert.equal(h.inputs.manifest,joint.manifest.sha256);assert.equal(h.inputs.seed,seedSHA);
  assert(!h.bootstrap.publicRoute&&h.bootstrap.buffers.every(Boolean)&&h.bootstrap.lifts===2&&h.bootstrap.vehicles===5);
  assert(h.settlement&&h.path.worldSteps===h.ticks&&h.path.noRescueWarp);
}
assert.equal(jointSurvey.state,'PASS_SURVEY');assert.equal(jointSurvey.fixture,survey.fixture);
assert.equal(jointSurvey.path.trace,survey.path.trace);assert.equal(jb.approachSource,jointSurvey.fixture);
assert.equal(jb.state,'PASS_BRAKE');assert.deepEqual(jb.events.find(e=>e.s==='choose'),rideRun.event('choose'));
const jstop=jb.events.at(-1);
assert(jstop.s==='emergency'&&jstop.atNext===jstop.at+1&&jstop.speed>.45&&jstop.after===0&&jstop.rest===0);
assert(!jstop.door&&!jstop.advanceM&&jstop.still===30&&jstop.unchanged===8&&jstop.held==='user-stop');
assert(jstop.grantRefused==='unlocked'&&jstop.p0.active===106&&!jstop.p0.fallback);
results.jointWeb=joint.manifest.sha256;results.jointStop=[jstop.at,jstop.atNext,jstop.speed,jstop.after];
console.log(JSON.stringify(results,null,2));
