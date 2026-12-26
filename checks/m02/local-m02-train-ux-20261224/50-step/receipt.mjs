// Redact private logs to the route checks. Do not publish raw reports or saves.
import {readFileSync as read} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const inputs=process.argv.slice(2).map(p=>resolve(p));
assert(inputs.length===1||inputs.length===2,'receipt.mjs [REJECTED_TRIAL] VERIFIED_RUN');
const verified=inputs.at(-1),trial=inputs.length===2?inputs[0]:null;
const sha=b=>createHash('sha256').update(b).digest('hex');
function load(dir,digest){
 const data=read(join(dir,'private.log'),'utf8').split('\n').find(s=>s.startsWith('C03_REPORT '));
 const r=JSON.parse(data.slice(11));
 assert.equal(sha(read(join(dir,'yard.mjs'),'utf8')+read(join(dir,'host.ts'),'utf8')),r.test);
 assert.equal(r.test,digest);
 assert.equal(r.source,'87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f');
 assert.equal(r.main,'f00620bc84832c8274f7cbc38c85ebf0d11499a0c336833b38d3a0db1eec1607');
 assert.equal(r.inputs.manifest,'809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a');
 assert.equal(r.route.station,'m02.ridge-tide.exchange');
 assert(r.settlement&&r.bootstrap.vehicles===5&&r.bootstrap.lifts===2&&!r.bootstrap.publicRoute);
 assert.deepEqual(r.bootstrap.buffers,[true,true]);return r;
}
const a=trial&&load(trial,'8827e4a81cd5a7beecb3ce2fc2767eee1f6aecef49091064c2eacd3ef9cf5582');
if(a)assert(a.state==='HOLD'&&a.bootstrap.restored&&a.ticks===731&&a.walk.air===3&&a.walk.climb===0);
if(a)assert.equal(a.error,'approach incomplete');
const r=load(verified,'f3489ac316fe377d2d38460635b2e9d5fcfc2d0be7ebf9f2a4abf59b2e683450');
const e=name=>{const row=r.events.find(v=>v.s===name);assert(row,name);return row};
assert.equal(r.state,'PASS_SPAWN');
assert.deepEqual(r.changes,{'src/cartography/m02-transfer-native-fixture.ts':'aa7648b68f85be6c4f73900d97a6563f7e3a53c7e2bf969fe81a4c98b4784685'});
assert(r.bootstrap.empty&&!r.bootstrap.restored&&r.path.noRescueWarp&&e('restored').deckM>322);
assert.equal(r.ticks,r.path.worldSteps);assert.equal(r.ticks,7380);
assert(r.walk.sections.every(s=>s.air===0&&s.climb===0&&s.wall===0&&s.maxUp===0));
const walkingSteps=r.walk.sections.reduce((n,s)=>n+s.ticks,0);
assert.equal(walkingSteps,2005);assert.equal(r.walk.sections.length,16);
assert(!r.walk.firstFailure&&!r.walk.air&&!r.walk.climb&&!r.walk.wall&&!r.walk.assist);
assert.equal(r.path.climbTicks,0);
assert.deepEqual(r.walk.firstFallback,{tick:1,reason:'forEachCollider',active:7784});
const hit=r.walk.window.find(row=>row.at(-1).length);
assert(hit[0]===2774&&hit[6]===1&&!hit[5]&&!hit[7]&&hit[8]===.32);
assert(e('flight-land-0').grounded&&e('flight-land-1').grounded&&e('choose').grounded);
assert(e('seated').safeReload&&e('seated').queue===0&&e('east-end').noExit&&e('east-end').locked);
assert(e('stand-40').queue===0&&e('stand-40').driftM<.005&&e('stand-40').actions.length===0);
assert(e('same-car-reentry').enabled&&e('ordinary-reload').reopened&&e('jump-landed').grounded);
assert(r.trips.same&&r.trips.unchangedMine&&r.trips.handleCount===5&&r.trips.lockedTicks>2100);
assert.deepEqual(r.trips.motions,['calling','docked','outbound','east','inbound','docked']);
assert(Math.abs(r.trips.occupiedM-37.47858)<.001&&Math.abs(r.trips.totalM-56.21787)<.001);
const locks=['inside-refused','plate-refused','plate-clear','sealed-again'].map((name,i)=>{
 const {tick,deck,cabin,hits,refused,closed,fixed,offsetM}=e(name);
 if(i<2)assert(hits.at(-1)==='avatar'&&refused===1&&!closed&&fixed);
 else assert(hits.join(',')==='clear,clear'&&!refused&&closed&&!fixed);
 return {name,tick,deck,cabin,hits,refused,closed,fixed,offsetM};
});
const {empty,restored,vehicles,lifts,authority,buffers,publicRoute}=r.bootstrap;
const round=x=>+x.toFixed(6),contact=row=>({tick:row[0],ground:!!row[6],climb:!!row[7],wall:!!row[5],stepLimit:row[8],height:row[9][0][1]});
const doc={
 status:'PASS_NATIVE_PLAYABILITY',scope:'Fixed 60 Hz, original game controls with simulated DOM. No Web rendering. No performance claim.',
 rejected:a?{status:a.state,test:a.test,origin:'48 exterior V2',tick:a.ticks,error:a.error,firstContact:contact(a.walk.window.find(v=>v[9].length)),
   firstOffGround:a.walk.firstFailure,approach:a.walk.sections.find(s=>s.label==='outside-ramp'),protectedKeys:a.events.find(v=>v.s==='restored').legacyKeys}:undefined,
 preflight:'Stopped at tick 0 before input to correct a quaternion comparison in the diagnostic. Runtime unchanged.',
 test:r.test,source:r.source,changes:r.changes,main:r.main,
 bootstrap:{empty,restored,vehicles,lifts,authority,buffers,publicRoute,distanceM:e('restored').deckM},
 protection:{firstObserved:r.walk.firstFallback,cause:'The diagnostic enumerated colliders after sealing. Production code does not perform this scan.'},
 ticks:r.ticks,worldSteps:r.path.worldSteps,trace:r.path.trace,coachTrace:r.path.coachTrace,
 flights:[0,1].map(i=>({start:e('flight-start-'+i).tick,land:e('flight-land-'+i).tick,
    horizontalM:round(e('flight-land-'+i).horizontalM),grounded:e('flight-land-'+i).grounded})),
 tread:r.walk.tread,firstContact:contact(hit),walkingSteps,walk:r.walk.sections,
 arrival:{tick:e('choose').tick,distanceM:e('choose').walkedM,steps:e('choose').steps},
 call:e('called').tick,open:e('opened').tick,seat:e('seated').tick,east:e('east-end').tick,noExit:e('east-end').noExit,
 back:e('back-same-train').tick,stand:{tick:e('stand-40').tick,driftM:e('stand-40').driftM,queue:e('stand-40').queue},
 reentry:e('same-car-reentry').tick,reload:e('ordinary-reload').tick,worldResidualM:e('world-out').error,jumpLanded:e('jump-landed').tick,
 camera:e('seated').camera,commands:e('seated').commands,locks,trips:r.trips,
 airIncludingFlightAndJump:r.path.airTicks,allClimbTicks:r.path.climbTicks,warp:r.path.noRescueWarp?'none':'unexpected',
 newTrackM:0
};
console.log(JSON.stringify(doc,null,2));
