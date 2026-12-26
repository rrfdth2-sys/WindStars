// Cross-check saved, portable readouts. All inputs are numeric observations,
// test identity hashes and aggregate counters; the original game data stays local.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const here=dirname(fileURLToPath(import.meta.url)),root=resolve(process.argv[2]??here);
const json=k=>JSON.parse(readFileSync(resolve(root,k+'.json')));
const h=k=>createHash('sha256').update(readFileSync(resolve(here,k),'utf8').replace(/\r\n/g,'\n')).digest('hex');
const types=json('types'),source=json('source'),tiles=json('tiles'),web=json('web-54'),a=json('native-53'),b=json('native-54');
assert.equal(types.candidate,source.candidate);assert(types.exit===0&&types.strict&&types.outputBytes===0);
assert.equal(source.verifiedModules,22);assert.equal(source.inputs,829);assert.equal(source.changed,17);
assert.equal(tiles.before.colliders,52211);assert.equal(tiles.after.colliders,7784);
assert.deepEqual(tiles.before,tiles.off);assert.deepEqual(tiles.before,{...tiles.after,colliders:52211});
const gates=json('gates');
assert.equal(gates.originalDriver,'29b3a48fbec2b9386c4b0e6e6206e9cdba69a1a1');
assert.equal(gates.p0Driver,'aeac5b9c5d8111960fb09b9464ba5c56854d60a3');
assert.deepEqual(gates.p0.manifest,web.manifest);assert.deepEqual(gates.clean.manifest,web.baseline);
assert.deepEqual(gates.off.owners,gates.clean.owners);assert.deepEqual(gates.off.owners,{legacy:1,sealed:0,guarded:0});
assert.deepEqual(gates.p0.owners,{legacy:0,sealed:1,guarded:1});
assert.equal(gates.p0.receipt,web.receipt);assert.equal(gates.staticIdentical,70);
assert.equal(web.harness,h('web.mjs'));assert.equal(web.state,'PASS_R8_WEB');
assert.equal(web.staticIdentical,70);assert.equal(web.loadedOwner,1);
assert(!web.blocked&&!web.faults.length&&web.loadedModel&&web.owner==='sealed-cells');
assert.deepEqual(web.observations.map(x=>x.name),['ready','stick','settled']);
for(const q of web.observations){
  assert(q.closed&&q.grounded&&q.rendered&&q.nativeOnly&&!q.busy&&q.owners===3&&q.protectedKeys===6);
  assert(q.colliders===21793&&q.parts===52211&&q.buffers===2&&!q.routable&&q.guard.vehicles===5&&q.guard.lifts===2);
  assert(!q.legacyOwner&&q.sealed.total===7784&&q.sealed.active<7784&&q.guard.owned===7784);
  assert(q.sealed.retirement&&!q.sealed.fallback&&!q.guard.fallbacks&&q.sealed.buffers.every(Boolean));
  assert(q.guard.bodies===1+q.guard.dynamics+q.guard.kinematic&&q.guard.checks>=q.sealed.steps);
}
assert.equal(a.inputs.manifest,web.baseline.sha256);assert.equal(a.inputs.seed,web.seed);assert.deepEqual(a.inputs,b.inputs);
assert.equal(a.main,b.main);assert.notEqual(a.main,source.files['src/main.ts']);
assert.equal(a.control,b.control);assert(a.control.startsWith('C03 input-ownership'));
const raw=json('native-raw54'),clean=json('native-clean');
assert.equal(clean.state,'HOLD');assert.equal(raw.state,'HOLD');
assert.equal(raw.main,source.files['src/main.ts']);assert.equal(raw.inputs.manifest,web.baseline.sha256);
assert.equal(clean.error,raw.error);assert.match(clean.error,/passenger accepted foot commands/);
assert.equal(clean.events[0].colliders,66100);
const controlSteps=raw.ownership.find(x=>x.label==='revisit-rest').tick-raw.ownership.find(x=>x.label==='yard-ready').tick;
const compare=raw.events.map((e,i)=>i===0?{...e,colliders:e.colliders+52211-7784}:i===1?e:{...e,tick:e.tick-controlSteps});
assert.equal(clean.ticks,raw.ticks-controlSteps);assert.deepEqual(clean.events,compare);
assert.deepEqual(clean.contacts,raw.contacts);
assert.deepEqual(raw.traversal,b.traversal);assert.deepEqual(raw.streaming,b.streaming);
assert.equal(a.version,'53');assert.equal(b.version,'54');
assert.deepEqual(a.streaming,b.streaming);
assert.equal(b.streaming.mounted-b.streaming.oldChunks,b.streaming.unchangedOther);
assert.equal(b.streaming.loaded-b.streaming.newChunks,b.streaming.unchangedOther);
assert.deepEqual(a.retraction,b.retraction);
assert.deepEqual(a.events,b.events);assert.deepEqual(a.contacts,b.contacts);assert.equal(a.ticks,b.ticks);
for(const q of [a,b]){
  assert.equal(q.state,'PASS_NATIVE_YARD');assert.equal(q.roster.owned,7784);
  assert.equal(q.roster.vehicles,5);assert.equal(q.roster.lifts,2);
  const mounted=q.events.find(e=>e.s==='mounted'),arrived=q.events.find(e=>e.s==='arrived');
  const stood=q.events.find(e=>e.s==='stood'),saved=q.events.find(e=>e.s==='fresh-attack-and-copy');
  assert(mounted.colliders===21673&&mounted.owners===3&&mounted.closedShaft&&mounted.closedForge);
  assert(arrived.metres>16&&stood.grounded&&stood.movedM<.005);
  assert(saved.copyReopened&&!saved.publicRoute&&saved.unchanged&&saved.protectedKeys===6);
  assert.equal(q.retraction.length,2);const [near,far]=q.retraction;
  assert(!near.closed&&near.solid&&near.refused===1&&near.parkDisabled&&far.edgeOffset<near.edgeOffset);
  assert.deepEqual(near.hits,['avatar']);assert.deepEqual(far.hits,['clear','clear']);
  assert(far.closed&&!far.solid&&!far.refused&&!far.parkDisabled);
  assert(q.firstFallback.tick===arrived.tick+1&&q.firstFallback.fallback==='shape-change:setShape');
  assert(q.ownership.filter(r=>r.tick>arrived.tick).every(r=>r.actual===7784&&r.fallback===q.firstFallback.fallback));
  assert(q.traversal.rayPairs>300&&q.traversal.minNormalY>.92&&q.traversal.maxError<.024&&q.traversal.pinHits===4);
  assert.equal(q.traversal.legs.length,2);
  for(const r of q.ownership){
    if(r.tick<=arrived.tick)assert(!r.fallback);
    if(r.fallback)assert.equal(r.actual,7784);
  }
}
for(let i=0;i<2;i++){
  const x=a.traversal.legs[i],y=b.traversal.legs[i];
  assert(x.awake===x.rested&&x.rested>y.rested&&y.awake>y.rested&&y.protectedWindow>=y.awake);
}
assert.equal(a.traversal.revisit.s,b.traversal.revisit.s);
assert.equal(a.traversal.rayPairs,b.traversal.rayPairs);
assert.equal(a.traversal.rayPairs,350);
assert.deepEqual(a.traversal.revisit.was,[true,true]);assert.deepEqual(a.traversal.revisit.rest,[true,true]);
assert.equal(a.traversal.maxError,b.traversal.maxError);assert.equal(a.traversal.minNormalY,b.traversal.minNormalY);
const arrival=q=>q.ownership.find(x=>x.label==='arrived');
assert(arrival(a).actual>arrival(b).actual);
assert.deepEqual(b.traversal.revisit.was,[false,false]);assert.deepEqual(b.traversal.revisit.now,[true,true]);
assert.deepEqual(b.traversal.revisit.rest,[false,false]);
assert.equal(b.traversal.revisit.before,b.traversal.revisit.rested);
assert(b.traversal.revisit.before<b.traversal.revisit.after);
console.log(JSON.stringify({status:'PASS_R8_OWNER_DIAGNOSTIC',rawSeatInput:'HOLD, identical to clean R8',control:a.control,tiles:tiles.after.tiles,instances:tiles.after.parts,
  webTicks:web.observations.at(-1).sealed.steps,webMoveM:web.movedM,nativeTicks:b.ticks,
  testedWheelRays:b.traversal.rayPairs*2,rawInputDelta:controlSteps,rawSeat:raw.events.at(-1),
  pairedControlSeat:b.events.find(x=>x.s==='stood'),retraction:b.retraction,afterRest53:a.traversal.legs.map(l=>l.rested),
  afterRest54:b.traversal.legs.map(l=>l.rested),revisit:b.traversal.revisit,
  atArrival53:arrival(a),atArrival54:arrival(b),offByteIdentical:gates.offByteIdentical,firstFallback:b.firstFallback??null,streaming:b.streaming,scope:'Private R8. No performance, device or public route acceptance.'},null,2));
