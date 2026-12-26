// Offline audit of the recorded pair. No game assets, device or Git checkout are needed.
// A zero exit status means the evidence agrees, including the unresolved checks.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const old = '../../checks/cloud-c03-world-motion-20261224/';
const dir = '../../checks/cloud-c03-control-20261226/';
const read = name => readFileSync(new URL(name,import.meta.url),'utf8');
const json = (name,prefix=dir) => JSON.parse(read(prefix+name+'.json'));
const sha = text => createHash('sha256').update(text).digest('hex');
const pair = name => ['before','final'].map(s=>json(name+'-'+s));
const same = (a,b,...keys) => { for(const k of keys) assert.deepEqual(a[k],b[k],k); };
const summary = records => ({passes:records.map(r=>r.pass),total:records[0].total});
const src = json('source-check'), {candidate,fullWorld,originalModel} = src;
const field = json('field-2',old), prior = json('release-comparison',old);
assert.equal(src.base,'3b0f873dae953b5b2ff712698177d01ba66d476f');
assert.equal(src.priorCandidate.releaseComparison,sha(read(old+'release-comparison.json')));
assert.equal(src.priorCandidate.metadata.game,prior.game[1]);
assert.equal(src.priorCandidate.testExecution,false);
assert.equal(originalModel.lioraGLB,field.inputs.model);
for(const [p,hash] of Object.entries(fullWorld.patchesInOrder)) assert.equal(sha(read(old+p)),hash,p);
for(const [p,hash] of Object.entries(src.scriptsAsRun)) assert.equal(sha(read(p)),hash,p);
assert.equal(sha(read(dir+'charge-turn.patch')),candidate.patch);
assert.equal(sha(read(dir+'observe-air.patch')),src.airObserver.patch);
assert.deepEqual(candidate.changed,['src/game.ts']);
assert(candidate.reverseIdentical && candidate.allEarlierPatchesReversible && candidate.tscNoEmitExit===0);
assert.equal(fullWorld.builds.clean.sha256,field.inputs.manifest);
for(const b of Object.values(fullWorld.builds)) assert(b.files===95 && b.comparedWithIndependentBuild);

const turn=pair('turn'), entry=pair('entry'), skills=pair('skills'), air=pair('air');
const web=pair('web'), build=pair('web-check'), yard=pair('yard');
for(const set of [turn,entry,skills,air]) {
  const [a,b]=set;
  assert.equal(a.total,b.total);
  assert.deepEqual(a.cases.map(c=>c.name),b.cases.map(c=>c.name));
  for(const r of set) {
    assert.equal(r.pass,r.cases.filter(c=>c.ok).length);
    assert.equal(r.total,r.cases.length);
  }
}
for(const [i,variant] of ['before','final'].entries()) {
  const game=candidate.game[variant], rig=entry[i].rig;
  assert.deepEqual([rig.bones,rig.clips],[65,28]);
  for(const r of [entry[i],skills[i],web[i]]) {
    assert.equal(r.game,game);
    assert.equal(r.model,originalModel.lioraGLB);
  }
  same(entry[i],skills[i],'entry','physics','sourceTree','webManifest','rig');
  assert.equal(entry[i].entry,field.main);
  for(const r of [turn[i],air[i],yard[i]]) {
    same(r,field,'main','inputs');
    assert.deepEqual(r.events[0],field.events[0]);
  }
  for(const r of [turn[i],air[i]]) {
    assert.deepEqual(r.characterSources,{...field.characterSources,'src/game.ts':game});
    const end=r.events.at(-1);
    assert(end.protectedKeys===6 && end.copyReopened && end.privateStorageOnly);
  }
  const w=web[i], b=build[i];
  assert.equal(w.manifest,fullWorld.builds[variant].sha256);
  assert.equal(w.manifest,b.candidate.sha256);
  assert.equal(w.entry,b.entry[1]);
  assert.equal(w.synthetic,field.inputs.seed);
  assert(b.staticIdentical===70 && b.sourceIdentical && b.model===w.model);
  assert(w.browserRun && w.loadedModel && !w.android && !w.blocked && !w.faults.length);
  assert.equal(w.observations.length,6);
  assert(w.observations.every(q=>q.rendered && q.closed && q.protectedKeys===6 &&
    q.bones===65 && q.clips===28 && q.charge===q.meter && !q.busy));
  assert(w.steeringXZ[0]>.005);
  const [x,z]=w.driveXZ;
  assert.equal(w.rightDot,+(x/Math.max(1e-8,Math.hypot(x,z))).toFixed(6));
}
same(...turn,'test','ticks','contacts');
assert.equal(turn[0].test,sha(read('yard.mjs')+read('host.ts')+read('turn-world.mjs')));
assert.deepEqual(summary(turn),{passes:[1,7],total:7});
for(const [i,c] of turn[0].cases.entries()) {
  const next=turn[1].cases[i];
  same(c,next,'at','stick','shaped','stepsHeld','releaseTier','motion','deltaXZ','steps','contacts');
  if(c.ok) assert.deepEqual(c,next);
}
const live=turn.map(r=>r.cases[0]), hit=live.map(r=>r.hits[0]);
same(...hit,'action','step','hp','horizontal','radius','vertical','ray','room','clear','frontArc','sword');
assert.deepEqual(hit.map(h=>[h.step,h.action,h.dot,h.lost]),[[24,'heavy',-1,0],[24,'heavy',1,57]]);
assert.deepEqual(live.map(r=>r.hpEnd),[95,38]);
assert.deepEqual(turn.map(r=>r.cases[1].lostFrontBack),[[82,0],[0,82]]);
assert(turn[1].cases.every(c=>c.errorAtRelease<=5 && !c.poseInterruptions.length));

same(...entry,'tests','versions','rig','entry','physics','node');
assert.equal(entry[0].tests,sha(['entry-loader.mjs','run.mjs','host.ts','turn-entry.ts'].map(read).join('')));
assert.deepEqual(summary(entry),{passes:[9,19],total:19});
const rejected=json('entry-intermediate');
assert.equal(rejected.game,candidate.game.intermediate);
assert.equal(rejected.tests,entry[0].tests);
const failedWalls=rejected.cases.filter(c=>!c.ok);
assert(failedWalls.length===6 && failedWalls.every(c=>c.name.startsWith('wall /')));
for(const [i,c] of entry[0].cases.entries()) {
  const next=entry[1].cases[i];
  if(c.ok) assert.deepEqual(c,next);
  if(c.result) {
    same(c.result,next.result,'hz','x','frames','motion','impacts');
    assert(!next.result.poseBreaks && !next.result.lightBreaks);
  }
}
const priorSkills=json('entry-drive-after',old);
for(const r of skills) same(r,priorSkills,'tests','cases','rig','pass','total','state');
const math=read(dir+'math-final.txt');
assert.deepEqual([...math.matchAll(/^ℹ pass (\d+)/gm)].map(m=>+m[1]),[19,2,2]);
assert.equal([...math.matchAll(/^ℹ fail 0$/gm)].length,3);

same(...web,'viewport','deviceScaleFactor','gpu','chromium','test','playwright','synthetic');
assert.equal(web[0].test,sha(read('turn-web.mjs')));
assert.equal(web[0].failure,'neutral Q did not follow the charged side-step');
assert(web[0].rightDot<=.9 && web[1].rightDot>.9 && web[1].driveXZ[0]>.2);
assert.equal(web[1].state,'PASS_WEB_CHARGE_TURN');
const layout=json('web-layout-hold');
assert.equal(layout.test,src.earlyWebLayout.script);
assert.equal(layout.failure,'attack obscured');
same(...air,'test','ticks','cases','contacts','trajectory','events','state','error');
const plain=JSON.parse(JSON.stringify(air[0],(k,v)=>k==='trace'?undefined:v));
same(plain,field,'trajectory','cases','ticks','contacts','pass','total','events','state','error');
const directions=air[1].cases.filter(c=>c.name.startsWith('launch,'));
assert.deepEqual(directions.map(c=>c.lost),[196,241,241,99]);
assert.deepEqual(...yard);
same(yard[1],json('yard-input',old),'events','ticks','contacts','state','error');
const stood=yard[1].events.find(e=>e.s==='stood');
assert(stood.grounded && !stood.movedM && !stood.seatQueue.length && !stood.contacts.length);
assert(yard[1].error.includes('!status().dock.open'));

const at60=entry.map(r=>r.cases.find(c=>c.result?.hz===60 && c.result?.x===.54).result);
console.log(JSON.stringify({
  state:'HOLD',scope:'Charge steering only. The full field, ramp closure and small layout remain on hold.',
  base:src.base,game:[candidate.game.before,candidate.game.final],changed:candidate.changed,
  world:{...summary(turn),ticks:turn[1].ticks,identicalMotion:turn[1].total,
    live:{stick:live[0].stick,shaped:live[0].shaped,displacementXZ:live[0].deltaXZ,
      errorDegrees:live.map(c=>c.errorAtRelease),firstWithin5:live.map(c=>c.firstWithin5),
      impactTick:hit[0].step,facingDot:hit.map(h=>h.dot),lost:hit.map(h=>h.lost),hp:live.map(c=>c.hpEnd)},
    practiceFrontBack:turn.map(r=>r.cases[1].lostFrontBack)},
  entry:{...summary(entry),baselineCasesIdentical:entry[0].pass,
    identicalPhysicalTraces:entry[0].cases.filter(c=>c.result).length,
    at60Hz:{poseBreaks:at60.map(d=>d.poseBreaks),lightOrMeterBreaks:at60.map(d=>d.lightBreaks)},
    rejectedWallFailures:failedWalls.length,originalSkills:summary(skills),math:[19,2,2]},
  web:{state:web.map(w=>w.state),viewport:web[0].viewport,gpu:web[0].gpu,
    steeringXZ:web.map(w=>w.steeringXZ),neutralQXZ:web.map(w=>w.driveXZ),
    rightDot:web.map(w=>w.rightDot),smallViewport:layout.failure,android:false},
  field:{...summary(air),ticks:field.ticks,trajectory:field.trajectory,priorCasesIdentical:field.total,
    directions:directions.map(c=>({angle:+c.name.split('/ ').at(-1),lost:c.lost,
      misses:c.hits.filter(h=>!h.lost).map(h=>[h.action,h.trace.limit])}))},
  yard:{state:yard[1].state,ticks:yard[1].ticks,unchanged:true,stood,remaining:'dock.open after retract'},
  legacy:{protectedKeys:turn[1].events.at(-1).protectedKeys,playerSaveUsed:false,
    shortWalk:prior.unmodifiedHolds[0].movedM,shortWalkRerun:false},
},null,2));
