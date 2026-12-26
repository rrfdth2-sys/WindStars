// Offline consistency check. Read the reviewed Web receipts, no private inputs.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const folder='../../checks/cloud-c03-touch-20261226/';
const prior='../../checks/cloud-c03-control-20261226/';
const read=p=>readFileSync(new URL(p,import.meta.url));
const sha=p=>createHash('sha256').update(read(p)).digest('hex');
const json=(p,dir=folder)=>JSON.parse(read(dir+p+'.json'));
const old=json('source-check',prior), src=json('source-check'), build=json('build');
const small=json('small'),baseline=json('before'),big=json('large'),seat=json('seat');
const preflight=json('large-preflight');
// The initial observer compared Chromium's reported float with a double.
// Reconstruct its exact SHA from the only change. Neither variant adjusts
// the configured viewport, reported geometry, gesture or game validation.
const original=read('touch-web.mjs').toString().replace(
  '[viewport.width,viewport.height,Math.fround(deviceScaleFactor)]',
  '[viewport.width,viewport.height,deviceScaleFactor]');
const initialTest=createHash('sha256').update(original).digest('hex');
assert.equal(initialTest,'a4e8e60a1feac76c694958c9cf23c0c5875c8956c2885279c0ec47732fc43ee5');
const frames=w=>w.observations.map(s=>s.frame);
const same=(a,b,fields)=>fields.forEach(k=>assert.deepEqual(a[k],b[k],k));
const steps=w=>w.trace.events.filter(e=>e[2]==='pointerdown');
const round=n=>+n.toFixed(6);
const distance=v=>Math.hypot(...v);
assert.equal(src.base,'c8c61898c7af9cd48c63b5fa64318d73b519f88a');
assert.equal(src.patch,sha(folder+'touch-layout.patch'));
assert.deepEqual(src.changes,['src/style.css']);
assert.equal(src.beforeTree,old.candidate.finalTree);
assert(src.reverseIdentical && src.staticIdentical===70 && src.scriptCount===23 && src.exactOutputFilenamesOnly && src.normalizedModulesAndHTML.length===64);
assert.equal(build.candidate.sha256,src.manifest);
assert.equal(build.candidate.files,95);
assert.equal(build.entry[1],src.entry[1]);
assert.deepEqual(build.modulesReachable,[23,23]);
assert(build.sourceIdentical && build.staticIdentical===70 && build.model===old.originalModel.lioraGLB);
const skills=json('skills-final',prior);
const currentDriver= createHash('sha256').update(['entry-loader.mjs','run.mjs','host.ts','entry.ts'].map(x=>read(x).toString()).join('')).digest('hex');
assert.deepEqual(src.skillDrivers,[skills.tests,currentDriver]);
assert(src.skillCasesIdentical);
assert.equal(src.skills,createHash('sha256').update(read(prior+'skills-final.json').toString().replace(skills.tests,currentDriver)).digest('hex'));
assert.equal(skills.cases.filter(t=>t.ok).length,54);
assert.equal(baseline.manifest,old.fullWorld.builds.final.sha256);
const controls=['attack','E','Q','R','F','dodge','jump','run','stick'];
const oldHits=baseline.layout.items;
assert.equal(baseline.style,src.style[0]);
assert.equal(baseline.state,'HOLD');
assert(!oldHits.attack.self && oldHits.attack.overlap>0);
assert.equal(oldHits.attack.stack[0],'m02-unified-yard-controls');
assert.equal(steps(baseline)[0][4],'retract');
assert.deepEqual(steps(baseline)[0].slice(5,7),oldHits.attack.centre);
assert(!oldHits.retract.enabled && !baseline.trace.events.some(e=>e[2]==='click'));
assert(baseline.observations.every(s=>s.anim==='idle' && !s.charge));
assert.equal(baseline.trace.events.filter(e=>e[2]==='pointercancel').length,1);
assert.equal(oldHits.Q.stack[0],'deploy');
assert.deepEqual(steps(small)[0].slice(5,7),steps(baseline)[0].slice(5,7));
assert.deepEqual([baseline,small,big,seat].map(w=>w.mode),['small','small','large','seat']);
assert.equal(preflight.test,initialTest);
assert.equal(preflight.state,'HOLD');
assert.equal(preflight.trace.events.length,0);
assert(preflight.failure.includes(String(Math.fround(.36))) && !preflight.faults.length && !preflight.blocked);
same(preflight,big,['style','game','model','entry','manifest','synthetic','chromium','playwright','gpu','deviceScaleFactor','viewport']);
assert.deepEqual(preflight.layout,big.layout);
for(const w of [baseline,small,big,seat]){
  assert.equal(w.entry,src.entry[w===baseline?0:1]);
  same(baseline,w,['game','model','synthetic','playwright','chromium','gpu']);
  assert.equal(w.game,old.candidate.game.final);
  assert.equal(w.model,old.originalModel.lioraGLB);
  assert.equal(w.synthetic,old.fullWorld.seed);
  assert.equal(w.test,w===baseline||w===small?initialTest:sha('touch-web.mjs'));
  assert(w.layout.coarse && w.layout.variant==='plain');
  assert.equal(w.files,95);assert(w.loadedModel && w.browserRun && !w.android && !w.faults.length && !w.blocked);
  assert(w.observations.every(s=>s.bones===65 && s.clips===28 && s.charge===s.meter && s.courtSkills && s.protectedKeys===6 && s.closed && s.rendered));
  assert.equal(w.deviceScaleFactor,w===big ? .36 : .5);
  assert.deepEqual(w.viewport,w===big?{width:1280,height:840}:{width:960,height:540});
  assert.deepEqual(w.layout.viewport,[w.viewport.width,w.viewport.height,Math.fround(w.deviceScaleFactor)]);
  assert.deepEqual(frames(w),frames(w).sort((a,b)=>a-b));
  assert(w.trace.events.length && w.trace.events.every((e,i,list)=>e.at(-1)===true &&
    (!i || (e[0]>=list[i-1][0] && e[1]>=list[i-1][1]))));
  assert(w.observations.length && w.observations.at(-1).frame<=w.trace.frame);
  if(w===baseline)continue;
  assert.equal(w.style,src.style[1]);
  assert.equal(w.manifest,src.manifest);
  assert.equal(w.driver,sha(w===seat?'touch-seat.mjs':'touch-actions.mjs'));
  const entries=Object.entries(w.layout.items);
  assert.equal(entries.length,20);
  assert.deepEqual(Object.keys(w.layout.items).sort(),Object.keys(oldHits).sort());
  for (const [id,t] of entries){
    assert(t.self && !t.overlap && t.owned===t.pixels && t.pixels>0,id);
    if(controls.includes(id)||'enabled' in t)assert.deepEqual(t.rect.slice(2),oldHits[id].rect.slice(2));
    if('enabled' in t)assert(t.rect[2]>=46&&t.rect[3]>=46 && t.enabled===oldHits[id].enabled);
    else if(w!==big)assert.deepEqual(t.rect,oldHits[id].rect);
  }
}
for(const w of [small,big]){
  assert.equal(w.state,'PASS_WEB_TOUCH');
  assert.equal(w.diagnostics.length,2);assert(w.diagnostics.every(b=>b.self && b.rect[2]>=46 && b.rect[3]>=46));
  const obs=w.observations;
  assert.deepEqual(obs.slice(0,6).map(s=>s.anim),['idle','charge','charge','idle','lunge','idle']);
  assert(obs[2].frame-obs[1].frame>=24);
  assert(w.steeringXZ[0]>.005 && w.driveXZ[0]>.2 && w.rightDot>.9);
  assert.equal(w.rightDot,round(w.driveXZ[0]/distance(w.driveXZ)));
  assert(obs[1].charge>0 && obs[2].charge>=obs[1].charge && obs[3].charge===0);
  assert(w.restDriftM<.01 && obs[6].frame-obs[5].frame>=24 && obs[6].anim==='idle');
  const events=steps(w);
  assert.deepEqual(events.slice(0,3).map(e=>e[4]),['attack','stick','Q']);
  for(const e of events.slice(0,3)){
    const [x,y]=w.layout.items[e[4]].centre;
    assert(Math.abs(e[5]-x-(e[4]==='stick' ? .3*.355*110 : 0))<1 && Math.abs(e[6]-y)<1);
  }
}
// Recheck all ownership transitions against the raw trusted events.
const trio=steps(small).slice(3,6);
assert.equal(small.distinctOwners,3);
assert.equal(new Set(trio.map(e=>e[3])).size,3);
for(const [,,,id,owner] of trio) {
  const stream=small.trace.events.filter(e=>e[3]===id);
  assert(stream.every(e=>e[4]===owner));
  assert.deepEqual(stream.filter(e=>e[2]!=='pointermove').map(e=>e[2]),
    ['pointerdown','gotpointercapture','pointercancel','lostpointercapture']);
}
const moved=owner=>small.trace.events.filter(e=>e[3]===trio.find(d=>d[4]===owner)[3] && e[2]==='pointermove');
assert.deepEqual(moved('attack').at(-1).slice(5,7),small.layout.items.Q.centre);
assert.deepEqual(moved('world').map(e=>e[5]-trio[2][5]),[40,80,120]);
assert(moved('stick').at(-1)[5]<trio[1][5]);
const end3=steps(small)[6][0];
const during3=small.trace.actions.filter(([f])=>f>=trio[0][0] && f<end3);
assert(during3.some(([,s])=>s.startsWith('charge/')));
assert(during3.every(([,s])=>/^(charge|idle)\//.test(s)));
assert.deepEqual(small.trace.events.filter(e=>e[2]==='click').map(e=>e[4]),['Q','attack','jump','E','settings','close']);
assert(small.cameraOnlyDriftM<.01 && small.cancelDriftM<.01);
const [x,z]=small.orbitXZ;
assert(z<0 && small.orbitDot>.99 && small.expectedYawRad===.6);
assert.equal(small.orbitDot,round((-Math.cos(.6)*x-Math.sin(.6)*z)/distance(small.orbitXZ)));
assert.deepEqual(steps(small).slice(3).map(e=>e[4]),['attack','stick','world','attack','jump','E','settings','close']);
for (const name of ['slash1','jump','riser'])assert(small.observations.some(s=>s.anim===name));
assert.deepEqual(small.resize.map(r=>r.viewport.slice(0,2)),
  [[850,470],[740,360],[667,375],[640,360],[568,320],[520,320],[480,320],[960,540]]);
assert(small.settingsRoundTrip && small.resize.every(r=>r.cameraClear && r.diagnostics && r.centres===20 && !r.missed.length && r.centre==='world'));
assert.equal(seat.state,'PASS_WEB_YARD_UI');
assert.deepEqual(seat.approach,{moving:true,closed:true,protected:true});
assert(seat.standDriftM<.01 && seat.seatDriftM<.01);
assert(seat.station.every(s=>s.stable && s.stationary && !s.blockedRetraction));
const guard=seat.observations.find(s=>s.name==='seated input guard');
assert(guard.busy && guard.anim==='idle' && !guard.charge);
assert(seat.station[1].solid && seat.station[2].cabin && seat.station[4].cabin && !seat.station[5].cabin);
assert(!seat.station[3].buttons.some(b=>b==='park'||b==='retract'));
assert.deepEqual(steps(seat).map(e=>e[4]),['call','deploy','stick','sit','attack','stick','stand','stick']);
assert.deepEqual(seat.station.map(s=>s.name),['arrived','ramp','entered on foot','seated','stood','back on deck']);
assert.deepEqual(seat.station.map(s=>s.busy),[false,false,false,true,false,false]);
assert(seat.station[3].buttons.includes('stand') && !seat.station[3].seat.capsule);
assert(seat.station[4].seat.capsule && seat.station.at(-1).onDeck);
const touches=steps(seat),clicked=seat.trace.events.filter(e=>e[2]==='click');
for(const click of clicked) {
  const owner=touches.findIndex(d=>d[3]===click[3] && d[4]===click[4]);
  assert([0,1,2,3,6,7].includes(owner));
  assert(seat.trace.events.some(e=>e[2]==='pointerup' && e[3]===click[3] && e[4]===click[4] && e[1]<=click[1]));
}
assert.deepEqual(clicked.filter(e=>e[4]!=='stick').map(e=>e[4]),seat.stationClicks);
assert.deepEqual(seat.stationClicks,['call','deploy','sit','stand']);
const counts=w=>Object.values(w.layout.items).filter(t=>t.self).length;
const pixels=w=>controls.reduce(([a,b],k)=>[a+w.layout.items[k].owned,b+w.layout.items[k].pixels],[0,0]);
console.log(JSON.stringify({
  status:'PASS_WEB_TOUCH_ONLY',overall:'HOLD',centresOf20:[baseline,small,big].map(counts),
  controlSamples:[baseline,small,big].map(pixels),rightDots:[small.rightDot,big.rightDot],
  threeFingerDot:small.orbitDot,restM:[small.restDriftM,big.restDriftM],
  cameraOnlyM:small.cameraOnlyDriftM,cancelM:small.cancelDriftM,distinctOwners:small.distinctOwners,
  extraGeometry:small.resize.length-1,settingsRoundTrip:small.settingsRoundTrip,
  seatStates:seat.station.map(s=>s.name),seatedM:seat.seatDriftM,standingM:seat.standDriftM,
  skills:[skills.pass,skills.total],
  outstanding:['air 10/12','yard retraction at step 1272','38-step partial-charge travel'],
  android:'NOT RUN',signing:'NOT RUN'
},null,2));
