// Public evidence verifier. Recompute percentile pairs from portable samples.
// Actor poses, synthetic save contents and private asset payloads are omitted.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const here=dirname(fileURLToPath(import.meta.url)),root=resolve(process.argv[2]??here);
const read=k=>JSON.parse(readFileSync(resolve(root,k+'.json')));
const sha=k=>createHash('sha256').update(readFileSync(resolve(here,k),'utf8').replace(/\r\n/g,'\n')).digest('hex');
const modes=[53,54,55],gates=read('gates'),source=read('source'),types=read('types'),tiles=read('tiles');
assert.equal(source.source,'5fcf8b23357958b9d89dd1c897358a4b7b6500cf6c1c034c9e6e21048f075381');
assert.equal(source.parentCandidate,'4c2ac86149312fe31afb72d10bbd83eaec6e2ca683685f6e3557b2a1fef0d325');
assert.equal(source.patch,sha('owner55.patch'));assert.equal(source.candidate,types.candidate);
assert.equal(source.changed,20);assert.equal(types.checkedDeltas,source.changed);
assert.equal(source.inputs,829);assert(types.strict&&types.exit===0&&!types.outputBytes);
assert.equal(types.versions['@dimforge/rapier3d-compat'],'0.17.3');
assert.deepEqual(tiles.before,tiles.off);assert.deepEqual(tiles.before,{...tiles.after,colliders:52211});
assert.equal(tiles.after.parts,52211);assert.equal(tiles.after.tiles,438);assert.equal(tiles.after.pins,2);
assert.equal(tiles.after.colliders,7784);
assert.equal(gates.originalDriver,'29b3a48fbec2b9386c4b0e6e6206e9cdba69a1a1');
assert.deepEqual(gates.off.owners,gates.baseline.owners);assert.equal(gates.staticIdentical,70);
assert.deepEqual(gates.off.owners,{legacy:1,sealed:0,guarded:0,trace:0});
assert.equal(gates.baseline.manifest.sha256,'72eaf861ab7037f0e7b4f7d47fc77b2d1f3f3343cebc7b6fa0c3bdb29be5e98d');
const pct=(a,f)=>[...a].sort((x,y)=>x-y)[Math.ceil(a.length*f)-1];
function browser(mode){
  const run=read('web-'+mode),build=gates.modes.find(x=>x.mode===mode);
  const keys=['SEALED_CELLS','FINE_SEALED','SOLVER_REGIONS','LOCAL_INDEX','LOCAL_RAYS',
    'DOCK_SWEEP','DOCK_LEAVES','FORGE_51','FORGE_52','BENCH55'];
  if(mode>=54)keys.push('FORGE_54');
  if(mode===55)keys.push('FORGE_55');
  assert.deepEqual(build.keys,keys);
  assert.deepEqual(build.owners,{legacy:0,sealed:1,guarded:1,trace:1});
  assert.equal(run.state,'PASS_R8_WEB_'+mode);assert.equal(Number(run.mode),mode);
  assert.equal(run.harness,sha('web.mjs'));assert.equal(run.staticIdentical,70);
  assert.deepEqual(run.manifest,build.manifest);assert.deepEqual(run.receipt,build.receipt);
  assert.deepEqual(run.baseline,gates.baseline.manifest);
  assert(run.gpu.includes('SwiftShader')&&!run.faults.length&&!run.blocked&&run.loadedOwner===1&&run.loadedModel);
  assert.equal(run.owner,'sealed-cells');assert.equal(run.deviceScaleFactor,.36);
  assert.deepEqual(run.viewport,{width:1280,height:840});
  assert.equal(run.seed,'c64ae69d60628d943c991247f6f513e050419756c9abcebb6309933e3f856ed0');
  assert(Math.abs(run.callMetres-16.886921)<.001);
  assert.deepEqual(run.waypoints,Array.from({length:24},(_,i)=>{
    const k=(i+1)%12;return (k<=3?k:k<=9?6-k:k-12)*36;
  }));
  const observations=run.observations;
  assert.deepEqual(observations.map(q=>q.name),['boot','idle','turn','arrived','open-1','open-idle','close-1','closed-idle','open-2','close-2','final']);
  const epochs=[0,0,0,0,1,1,2,2,3,4,4];
  for(const [i,q] of observations.entries()){
    const e=epochs[i],opened=e%2===1,full=i>=4&&mode!==55;
    assert(q.mode===mode&&q.retirement===(mode>=54)&&q.quality===0&&!q.adaptive);
    assert.deepEqual(q.size,[460,302]);
    assert(q.grounded&&q.rendered&&q.closed&&!q.busy&&!q.legacy&&q.owners===3&&q.nativeOnly);
    assert(q.parts===52211&&q.buffers===2&&q.regions===10&&!q.routable&&q.protectedKeys===6&&q.clips===28&&q.bones===65);
    assert(q.total===7784&&q.guard.total===7784&&q.guard.vehicles===5&&q.guard.lifts===2&&q.guard.bodies===q.bodies);
    assert(q.pins.length===2&&q.pins.every(Boolean)&&!q.guard.fallbacks&&q.guard.epoch===1);
    assert.equal(q.colliders,21793+9*Number(opened));assert.equal(q.active,full?7784:106);
    assert.equal(q.fallback,full?'shape-change:setShape':'');
    if(mode===55){
      assert(q.dock&&q.dock.epoch===e&&q.dock.rebinds===e&&q.dock.open===opened&&q.guard.checks>q.steps);
      assert(q.dock.parts===(opened?8:0)&&q.dock.count===(opened?9:1)&&!q.dock.transition);
    }else assert(!q.dock);
    assert(q.yard.fixed===opened&&q.yard.solid===opened&&q.yard.open===opened&&!q.yard.moving&&!q.yard.v&&!q.yard.blocked);
    if(opened)assert(q.yard.parkDisabled&&q.yard.bench&&q.yard.standingClear);
    if(i>=6&&!opened)assert(!q.yard.parkDisabled);
    if(i)assert(q.steps>observations[i-1].steps&&q.fullIndexes>=observations[i-1].fullIndexes);
  }
  assert.equal(observations[0].active,106);
  assert(observations.at(-1).steps-observations[4].steps>110);
  assert.deepEqual(run.phases.map(p=>p.label),['idle','turn','open-idle','closed-idle']);
  const phases=run.phases.map(p=>{
    const moving=p.label==='turn',opened=p.label==='open-idle',full=mode!==55&&(opened||p.label==='closed-idle');
    assert.equal(p.n,24);assert.equal(p.samples.length,p.n);
    assert.equal(p.fallback,full?'shape-change:setShape':'');
    assert.deepEqual(p.active,full?[7784,7784]:[106,106]);
    const rows=p.samples.map(vals=>{
      assert(vals.every(Number.isFinite)&&vals.length===run.columns.length);
      return Object.fromEntries(run.columns.map((k,i)=>[k,vals[i]]));
    });
    assert.equal(rows.at(-1).serial,p.fromSerial+p.span);
    if(!moving)assert.equal(p.span,p.n);
    for(const [i,r] of rows.entries()){
      assert(r.serial>(i?rows[i-1].serial:p.fromSerial));
      assert(r.frame>0&&r.raf>0&&r.sim>0&&r.render>=0&&r.reads>0&&r.readMs>=0&&r.steps===r.fixed&&r.steps>0);
      assert(r.draw>0&&r.tri>0&&r.active===p.active[0]&&r.colliders===21793+9*Number(opened));
      assert(moving?r.cameraMoves>0:r.cameraMoves===0);
      if(i&&!moving){
        assert.equal(r.ownerSteps-rows[i-1].ownerSteps,r.steps);
        assert.equal(r.fullIndexes-rows[i-1].fullIndexes,r.queryStepCalls+r.queryOtherCalls);
      }
    }
    for(const key of ['raf','frame','sim','rapier','solver','refresh','readMs','render','fixed','reads','draw','tri']){
      const values=rows.map(r=>key==='refresh'?r.queryStep+r.queryOther:r[key]);
      for(const [j,f] of [.5,.95].entries())assert(Math.abs(pct(values,f)-p.pairs[key][j])<=.002,key);
    }
    const steps=rows.reduce((n,r)=>n+r.steps,0),nativeUpdates=rows.reduce((n,r)=>n+r.queryStepCalls+r.queryOtherCalls,0);
    if(!moving){assert.equal(steps,p.steps);assert.equal(nativeUpdates,p.fullIndexes)}
    return {label:p.label,n:p.n,span:p.span,steps,nativeUpdates,active:p.active[1],fallback:p.fallback,epoch:p.epoch,...p.pairs};
  });
  return {mode,chromium:run.chromium,steps:observations.at(-1).steps,arrivalMetres:run.callMetres,
    firstOpen:observations[4].active,final:observations.at(-1).active,epochs:observations.at(-1).dock?.epoch??null,
    finalRefreshes:observations.at(-1).fullIndexes,phases};
}


const prior=k=>JSON.parse(readFileSync(resolve(here,'..',k+'.json')));
const before=prior('54-retirement/retirement');
const main=read('safety-main'), faults=read('safety-faults'), dock=read('safety-dock'),route=read('safety-route');
for(const result of [main,faults,dock,route]){
  assert.equal(result.status,'PASS');assert.equal(result.version,'0.17.3');
  for(const k of ['src/world/p0-dock55.ts','src/world/sealed-cells.ts','src/world/p0-owner53.ts'])
    assert.equal(result.sources[k],source.files[k]);
  for(const [k,v] of Object.entries(result.sources))if(source.files[k])assert.equal(v,source.files[k]);
  for(const f of result.faults)assert(f.reason&&f.initial===7784&&f.after110===7784);
}
assert(main.gates.allEnabled&&main.gates.blocked.length===8&&main.gates.blocked.includes('VITE_WS_PRIVATE_P0_FORGE_55'));
assert.equal(faults.faults.length,27);assert.equal(dock.faults.length,25);
assert.deepEqual(faults.faults.map(f=>f.mode),before.faults.map(f=>f.mode));
for(const [i,f] of faults.faults.entries()){
  assert.equal(f.reason,f.mode==='bodyType'?'dock55-unexpected-rbSetBodyType':before.faults[i].reason);
}
assert.equal(new Set([...faults.faults,...dock.faults].map(f=>f.mode)).size,52);
const by=(d,key)=>d.runs.find(z=>z.mode===key);
const positive=[...main.runs,...route.runs];
assert.deepEqual(positive.map(r=>r.mode),['queries','motion','retire','lift','coarse','visit53','visit54','route']);
for(const r of positive){
  const previous=by(before,r.mode);
  assert(r.guard.epoch===1&&!r.guard.reason&&!r.guard.fallbacks&&!r.sealed.fallback);
  assert.equal(r.sealed.dockMode,r.mode!=='visit53');assert.equal(r.pins,2);
  assert(r.registered===7784&&r.visuals===52211&&!r.fullFallbackReads&&r.sampleCount>0);
  for(const k of ['drive','bufferRays','endCoverage','walk','shaft','path','parity','audit','quiet','support','holdSteps'])
    assert.deepEqual(r[k],previous[k],r.mode+' / '+k);
}
const visit=by(main,'visit54'),other=by(main,'visit53'),queries=by(main,'queries');
assert.equal(queries.parity.passes,34);assert.equal(queries.parity.summary.length,17);
assert.equal(visit.audit.missing,0);assert.equal(visit.audit.required,99942);
assert.equal(visit.quiet.builds,10);assert.equal(other.quiet.builds,600);
const r=route.runs[0];
const route54=by(before,'route');
for(const k of ['steps','queries','retireBatches','wokenHandles','retiredHandles'])
  assert.equal(r.sealed[k],route54.sealed[k],k);
assert.deepEqual([route54.sealed.fullIndexes,r.sealed.fullIndexes],[996,580]);
assert.equal(r.sealed.reusedWakeIndexes,772);assert.equal(r.sealed.active,2);
assert.deepEqual([route54.index.why.periodic,r.index.why.periodic],[218,574]);
assert.equal(r.sealed.steps,34672);assert(!r.path.back.probes.failures.length);
assert(r.drive[0].passed&&!r.drive[0].stats.failures.length&&r.drive[0].final[3]==='BRAKE');
assert(r.walk.grounded===40&&r.walk.steps===40);
const warm=by(dock,'dock/warm'),stale=by(dock,'dock/stale');
for(const t of [warm,by(dock,'dock/cycle')]){
  assert(t.dock.epoch===8&&t.dock.rebinds===8&&t.dock.refusals===1&&t.dock.parts===0&&t.pins===2);
  assert.deepEqual(t.traces.map(x=>x[0]),[2,4,6,8]);
}
assert(warm.dock.woken===38&&warm.awake===208&&warm.departed.protected===208&&warm.departed.grace>=208&&warm.departed.after===2);
assert(stale.to>stale.from&&stale.builds===1&&Math.abs(stale.hit-.65)<.001);
const safety={latchedFaults:52,queries:queries.parity.passes,walk:r.walk,routeDrive:r.drive[0].final,
  reverseProbes:r.path.back.probes,routeSteps:r.sealed.steps,routeQueries:r.sealed.queries,
  routeBuilds:[route54.sealed.fullIndexes,r.sealed.fullIndexes],strictCoverage:visit.audit,
  coldBefore:warm.initial,preheated:warm.awake,after:warm.departed.after,dirtyRefresh:stale.builds};


const clean=read('native-clean'),a=read('native-53'),b=read('native-54'),c=read('native-55');
const raw=read('native-raw55'),oldRaw=prior('54-r8/native-raw54');
const frame=(r,label)=>r.ownership.find(x=>x.label===label);
assert.deepEqual(raw.events,oldRaw.events);assert.deepEqual(raw.contacts,oldRaw.contacts);
assert.equal(raw.error,oldRaw.error);assert.match(raw.error,/passenger accepted foot commands/);
assert.equal(raw.state,'HOLD');assert.equal(raw.main,source.files['src/main.ts']);
const stop=JSON.parse(readFileSync(resolve(here,'slope-hold.json')));
assert.equal(stop.state,'HOLD_YARD_ENTRY_FOR_SLOPE');assert.deepEqual(stop.review.map(x=>x.steps),[0,0,22]);
assert(stop.review.every(x=>x.state==='HOLD'&&x.main===raw.main));
assert.equal(raw.firstFallback.tick,1475);assert.equal(raw.ticks,1504);
assert(raw.ownership.every(x=>x.tick<1475?!x.fallback&&x.actual<7784:
  x.fallback==='out-of-domain-or-motion'&&x.actual===7784&&x.dock.epoch===1));
assert.equal(frame(raw,'seated').actual,203);assert.deepEqual(raw.contacts,['lunge']);
assert.equal(frame(raw,'stood').dock.epoch,1);
assert.equal(clean.version,'clean');assert.equal(clean.events[0].colliders,66100);
assert.equal(clean.state,'PASS_NATIVE_YARD');assert.equal(clean.ticks,1406);
assert.equal(clean.events[0].colliders-a.events[0].colliders,52211-7784);
assert.deepEqual(clean.events,a.events.map((row,i)=>i===0?{...row,colliders:66100}:i===1?row:{...row,tick:row.tick-412}));
assert.deepEqual(clean.retraction,a.retraction.map(row=>({...row,tick:row.tick-412})));
assert.deepEqual(clean.contacts,a.contacts);
const controls=[a,b,c];
assert.equal(a.ticks,1818);assert.equal(a.ticks,b.ticks);
for(const v of [a,b]){
  const reference=prior('54-r8/native-'+v.version);
  for(const k of ['inputs','events','contacts','streaming','retraction','traversal','main','ticks','control'])
    assert.deepEqual(v[k],reference[k]);
  assert.deepEqual(v.ownership.map(x=>[x.tick,x.fullIndexes,x.actual,x.fallback]),
    reference.ownership.map(x=>[x.tick,x.fullIndexes,x.actual,x.fallback]));
}
for(const [i,r] of controls.entries()){
  assert.equal(r.version,String(modes[i]));
  assert.equal(r.state,'PASS_NATIVE_YARD');assert.equal(r.roster.owned,7784);
  assert.equal(r.roster.vehicles,5);assert.equal(r.roster.lifts,2);
  assert.equal(r.inputs.manifest,gates.baseline.manifest.sha256);
  assert.deepEqual(r.inputs,clean.inputs);assert.equal(r.main,a.main);assert.notEqual(r.main,raw.main);
  assert.equal(r.control,clean.control);assert(r.control.startsWith('C03 input-ownership'));
  assert.deepEqual(r.events,a.events);assert.deepEqual(r.retraction,a.retraction);assert.deepEqual(r.contacts,['slash1']);
  assert.deepEqual(r.streaming,a.streaming);assert.equal(r.streaming.loaded-r.streaming.newChunks,r.streaming.unchangedOther);
  assert.equal(r.streaming.mounted-r.streaming.oldChunks,r.streaming.unchangedOther);
  assert.equal(r.streaming.mounted,21673);assert.equal(r.streaming.loaded,21658);
  const t=r.traversal;
  assert.equal(t.rayPairs,350);assert.equal(t.pinHits,4);
  assert(t.maxError<.024&&t.minNormalY>.92&&Math.abs(t.metres-1040.450733)<.000001);
  assert.equal(t.maxError,a.traversal.maxError);assert.equal(t.minNormalY,a.traversal.minNormalY);
  assert.equal(t.legs.length,2);
  for(const l of t.legs)assert(l.awake===7622&&l.protectedWindow>=l.awake&&l.rested===(i===0?7622:203));
  assert.equal(t.revisit.s,25.35);assert.deepEqual(t.revisit.was,[!i,!i]);
  assert.deepEqual(t.revisit.now,[true,true]);assert.deepEqual(t.revisit.rest,t.revisit.was);
  assert.equal(frame(r,'arrived').actual,i===0?7622:203);
  assert.equal(frame(r,'arrived').tick,1126);assert.equal(frame(r,'fresh-attack-and-copy').tick,1818);
  for(const x of r.ownership){
    const latched=i<2&&x.tick>1126;
    if(latched)assert(x.fallback==='shape-change:setShape'&&x.actual===7784);
    else assert(!x.fallback&&x.actual<7784);
    if(x.tick>=1126&&i===2)assert(x.actual===203&&!x.guardReason&&x.epoch===1);
  }
  if(i<2)assert.equal(r.firstFallback.tick,1127);
}
assert.deepEqual(c.traversal,b.traversal);assert.deepEqual(raw.traversal,c.traversal);
const stood=c.events.find(e=>e.s==='stood'),saved=c.events.at(-1);
assert(stood.grounded&&stood.movedM<.005&&stood.seatQueue.length===0);
assert(saved.unchanged&&saved.copyReopened&&saved.protectedKeys===6&&saved.saves===2&&!saved.publicRoute);
const [near,far]=c.retraction;
assert(!near.closed&&near.solid&&near.refused===1&&near.parkDisabled&&far.edgeOffset<near.edgeOffset);
assert.deepEqual(near.hits,['avatar']);assert.deepEqual(far.hits,['clear','clear']);
assert(far.closed&&!far.solid&&!far.refused&&!far.parkDisabled);
for(const label of ['ramp-open','walked-in','seated','stood']){
  const row=frame(c,label);
  assert(row.dock.open&&row.dock.fixed&&row.dock.parts===8&&row.dock.count===9&&row.dock.epoch===1);
}
const end55=frame(c,'fresh-attack-and-copy');
assert(!c.firstFallback&&end55.dock.epoch===2&&end55.dock.refusals===1&&!end55.dock.open&&!end55.dock.fixed);
assert.equal(end55.fullIndexes,1270);assert.equal(end55.dock.parts,0);assert.equal(end55.dock.count,1);assert(end55.reusedWakeIndexes>0);
assert(frame(c,'arrived').fullIndexes<frame(a,'arrived').fullIndexes);
assert(end55.fullIndexes<frame(b,'fresh-attack-and-copy').fullIndexes);
assert.deepEqual(c.secondTrip.map(q=>q.command),['park','call']);
for(const z of c.secondTrip)assert(z.metres>16&&z.maxStep<.07&&z.atRest&&z.movingSteps>100&&z.unchangedOtherTrain);
assert.equal(c.ticks,3542);assert.equal(c.ownership.at(-1).dock.epoch,6);assert.equal(c.ownership.at(-1).dock.refusals,1);
for(const r of [clean,...controls]){
  const m=r.measurements;
  assert.equal(m.reduce((s,x)=>s+x.count,0),r.ticks);
  for(const q of m){
    assert(q.rss>0&&q.heapUsed>0&&q.external>0);
    if(q.count)assert(q.sim[0]>0&&q.sim[1]>=q.sim[0]&&q.solver[0]>=0&&q.refresh[0]>=0);
  }
  assert.equal(m.find(q=>q.label==='arrived').count,692);
}
const labels=['revisit-rest','arrived','ramp-open','walked-out','fresh-attack-and-copy'];
const native=controls.map(r=>({version:r.version,rows:labels.map(label=>{
  const q=frame(r,label);return [label,q.tick,q.actual,q.fullIndexes,q.fallback];
})}));
const hostMemory=[clean,...controls].map(r=>({version:r.version,
  rssMiB:r.measurements.filter(m=>['world-restored','arrived','fresh-attack-and-copy'].includes(m.label))
    .map(m=>[m.label,+(m.rss/1048576).toFixed(1)])}));


const cause=read('cause');
assert.equal(cause.harness,sha('native.mjs'));assert.equal(cause.reference,raw.test);
assert.notEqual(cause.observer,cause.reference);assert(cause.sameTrace&&cause.status==='HOLD');
assert.equal(cause.tick,raw.firstFallback.tick);assert.equal(cause.reason,raw.firstFallback.fallback);
assert.equal(cause.actionAtGuard,'lunge');
const denied=cause.denial;
assert(denied.valid&&denied.inside&&denied.player&&denied.role==='player'&&denied.rejectedCells);
assert(denied.motions<denied.maxMotions&&denied.cellM===6&&denied.cells===17576&&denied.maxCells===8192);
assert.equal(denied.span.reduce((n,v)=>n*v,1),denied.cells);

const slopeA=read('slope-clean'),slopeB=read('slope-55');
for(const [i,x] of [slopeA,slopeB].entries()){
  assert.equal(x.version,i?'55':'clean');assert.equal(x.state,'PASS_R8_SLOPE');
  assert.deepEqual(x.field,{onYardDeck:false,grounded:true,air:false,enabled:true});
  assert.equal(x.inputs.seed,stop.review.at(-1).synthetic);
  assert(!x.control);assert.equal(x.templateSeed,clean.inputs.seed);assert.notEqual(x.inputs.seed,x.templateSeed);
  assert.deepEqual(x.inputs,slopeA.inputs);assert.deepEqual({...x.inputs,seed:x.templateSeed},clean.inputs);assert.equal(x.main,i?raw.main:prior('54-r8/native-clean').main);
  const q=x.slope;
  assert(q.reference.includes('623c5917cec5bb4198b9bd4c76a42d80ef806a7d'));
  assert.equal(q.spawn.layer,'L-2');assert.equal(q.finish.layer,'L-1');
  assert.equal(q.anchors.length,3);assert(q.anchors.every(a=>a.errorM<.18));
  assert(q.strictGround==='HOLD'&&q.air===2&&q.offGround.length===2&&q.wet===0&&q.minHP===100&&q.maxDrop<.05&&q.maxStep<.18&&q.rise>16&&q.exitRestorable);
  assert(q.checked===x.ticks-q.spawn.tick&&q.finish.tick===x.ticks);
  assert(x.events.at(-1).unchanged&&x.events.at(-1).protectedKeys===6&&!x.events.at(-1).publicRoute);
}
const sx=slopeA.slope,sy=slopeB.slope;
assert(sx.spawn.enabled===2&&sx.firstFallback?.fallback==='character-near-before-controller'&&sx.finish.enabled===52211);
assert(!sy.firstFallback&&sy.high<7784&&!sy.finish.fallback&&sy.afterRestoreCheck.enabled<7784);
assert.equal(sx.path,sy.path);assert.equal(sx.checked,sy.checked);
assert.deepEqual(sx.offGround,sy.offGround);
assert(sy.offGround.every(x=>x.recovered>x.tick&&x.recovered-x.tick<=2));
const firstField=JSON.parse(readFileSync(resolve(here,'slope-first.json')));
assert.equal(firstField.state,'HOLD');assert.equal(firstField.path,sy.path);assert.equal(firstField.checked,sy.checked);
assert.equal(firstField.air,sy.air);assert.equal(firstField.seed,slopeB.inputs.seed);
const blocks=[slopeA,slopeB].map(q=>q.measurements.filter(m=>m.label.startsWith('slope-')));
for(const list of blocks)assert.deepEqual(list.map(m=>m.count),[60,60,120,120,120,120,68]);
for(const path of [sx,sy]){
  assert.deepEqual(path.anchors.slice(0,2).map(a=>a.at),[[-106.00518,-23.54629,-150.67496],[-106.0062,-20.13007,-143.12981]]);
  assert.deepEqual(path.anchors.slice(0,2).map(a=>a.tick),[113,233]);
  assert(path.anchors.slice(0,2).every(a=>a.errorM<.02));
}
assert.equal(sx.firstFallback.tick,130);assert.equal(sy.finish.tick,690);
assert.deepEqual(sx.anchors.map(a=>a.enabled),[2,52211,52211]);
assert.deepEqual(sy.anchors.map(a=>a.enabled),[342,342,342]);
const slope={updates:blocks.map(v=>v.reduce((n,t)=>n+t.rebuilds,0)),steps:sy.checked,metres:+sy.metres.toFixed(4),rise:sy.rise,trajectory:sy.path,
  maxStep:+sy.maxStep.toFixed(5),maxDrop:+sy.maxDrop.toFixed(6),strictGround:sy.strictGround,offGround:sy.offGround,air:sy.air,wet:sy.wet,hp:sy.minHP,baseline:sx.firstFallback,
  candidateRange:[sy.low,sy.high],candidateFinish:sy.finish,near:sy.anchors.map(a=>+a.errorM.toFixed(5))};

const attribution=read('index');
assert.equal(attribution.harness,sha('native.mjs'));assert.equal(attribution.status,'PASS');
assert.equal(attribution.reference,c.test);assert.notEqual(attribution.observer,c.test);
assert(attribution.sameTrace&&attribution.ticks===c.ticks);
assert.equal(attribution.rows.length,c.ownership.length);
let builds=1,steps=0;
for(const [i,row] of attribution.rows.entries()){
  assert.equal(Object.values(row.calls).reduce((s,n)=>s+n,0),row.reasons.intersectionWithShape??0);
  assert.equal(row.label,c.ownership[i].label);assert.equal(row.steps,row.deferred+row.postSolve);
  assert.equal(row.total,row.postSolve+row.demand+row.direct);
  assert.equal(row.postSolve+row.demand,Object.values(row.reasons).reduce((n,v)=>n+v,0));
  builds+=row.total;steps+=row.steps;
  assert.equal(builds,c.ownership[i].fullIndexes);assert.equal(steps,c.ownership[i].steps);
}
const blockedBy=(label,kind)=>Object.entries(attribution.rows.find(r=>r.label===label).calls)
  .reduce((s,[key,n])=>s+(key.endsWith('/'+kind)?n:0),0);
assert.equal(blockedBy('arrived','mine'),634);
for(const k of ['restored-2','restored-3'])assert.equal(blockedBy(k,'player'),115);
const indexDetail=attribution.rows.filter(r=>['arrived','stored','recalled','held-2','restored-2','held-3','restored-3'].includes(r.label));

const walkRef=read('web-55');
const walks=['original','off','55'].map((k,i)=>{
  const w=read('walk-'+k),expected=[gates.baseline,gates.off,gates.modes[2]][i];
  for(const key of ['chromium','gpu','playwright','seed','viewport','deviceScaleFactor'])assert.deepEqual(w[key],walkRef[key]);
  assert.equal(w.state,'PASS_R8_WEB');assert.equal(w.harness,sha('../54-r8/web.mjs'));
  assert.deepEqual(w.manifest,expected.manifest);assert.equal(w.receipt,expected.receipt);
  assert.deepEqual(w.baseline,gates.baseline.manifest);assert.equal(w.staticIdentical,70);
  assert(w.loadedOwner===1&&w.loadedModel&&!w.blocked&&!w.faults.length&&w.gpu.includes('SwiftShader'));
  assert.equal(w.owner,i<2?'cold-cohort':'sealed-cells');assert(w.movedM>.02&&Math.abs(w.deltaHeightM)<.12);
  assert.deepEqual(w.observations.map(q=>q.name),['ready','stick','settled']);
  assert.deepEqual(w.observations.map(q=>q.anim),['idle','walk','idle']);
  for(const q of w.observations){
    assert(q.bones===65&&q.clips===28&&q.regions===10);
    assert(q.grounded&&q.rendered&&!q.busy&&!q.seated&&q.closed&&q.protectedKeys===6);
    assert(q.parts===52211&&q.buffers===2&&!q.routable&&q.nativeOnly&&q.owners===3);
    assert.equal(q.colliders,i<2?66220:21793);
    if(i<2)assert(q.legacyOwner.armed&&q.legacyOwner.cold&&q.legacyOwner.total===52211&&q.legacyOwner.active===2&&!q.guard&&!q.sealed);
    else assert(!q.legacyOwner&&q.sealed.dockMode&&q.sealed.retirement&&q.sealed.total===7784&&
      q.sealed.active===106&&!q.sealed.fallback&&q.sealed.buffers.every(Boolean)&&!q.guard.fallbacks&&q.guard.epoch===1);
  }
  const last=w.observations.at(-1);
  return {mode:k,colliders:last.colliders,active:last.sealed?.active??last.legacyOwner?.active,movedM:w.movedM,deltaHeightM:w.deltaHeightM};
});
assert.equal(walks[0].colliders-walks[2].colliders,tiles.before.colliders-tiles.after.colliders);

const attributionCases=modes.map(mode=>read('reads-'+mode));
const traceCounts=attributionCases.map((d,i)=>{
  assert.equal(d.version,String(modes[i]));assert.equal(d.harness,sha('native.mjs'));
  assert.equal(d.state,'PASS_DOCK_QUERY_WINDOW');assert.equal(d.main,raw.main);
  assert.deepEqual(d.events,attributionCases[0].events);assert.deepEqual(d.inputs,raw.inputs);
  assert.deepEqual(d.readWindows.map(q=>q.label),['idle','open','closed']);
  assert.equal(d.ticks,1152);
  assert.deepEqual(d.readWindows.map(q=>q.start),[22,861,1008]);
  assert.equal(d.events.find(e=>e.s==='arrived').metres,16.886921);
  const rows=d.readWindows.map((q,j)=>{
    const {steps,active,epoch,tagged,total,calls,grounded,fallback,updates}=q;
    const full=i!==2&&j!==0;
    assert(grounded&&steps===144&&active===(full?7784:106)&&epoch===(i===2?j:null));
    assert.equal(fallback,full?'shape-change:setShape':'');
    const byOwner=Object.entries(calls).filter(([k])=>!k.startsWith('outside/'));
    assert.equal(byOwner.reduce((n,[,v])=>n+v,0),tagged);
    assert.equal(Object.values(calls).reduce((n,v)=>n+v,0),total);
    assert(tagged%steps===0&&(!full||!tagged));
    assert(byOwner.every(([k])=>['roster-services/castRay','service-4/castRay'].includes(k)));
    const services=calls['roster-services/castRay']??0,forecast=calls['service-4/castRay']??0;
    assert.equal(services,steps*(full||i===0?0:18));assert.equal(forecast,steps*(full?0:12));
    return {services,forecast,label:q.label,steps,total,tagged,perStep:tagged/steps,other:total-tagged,updates};
  });
  assert.equal(d.ticks,d.readWindows.at(-1).start+144);
  return {mode:modes[i],rows};
});
for(const idx of [0,1,2]){
  const [a,b,c]=traceCounts.map(t=>t.rows[idx]);
  assert.equal(b.other,c.other);
  assert.equal(c.total-b.total,idx===0?0:4320);
}
const outside=(trial,j)=>Object.fromEntries(Object.entries(trial.readWindows[j].calls).filter(([k])=>k.startsWith('outside/')));
for(let j=0;j<3;j++){
  assert.deepEqual(outside(attributionCases[1],j),outside(attributionCases[2],j));
  assert.deepEqual(outside(attributionCases[0],j),outside(attributionCases[2],j));
}
assert.deepEqual(attributionCases[0].readWindows.map(q=>q.updates),[24,144,144]);
assert.deepEqual(attributionCases[1].readWindows.map(q=>q.updates),[24,144,144]);
assert.deepEqual(attributionCases[2].readWindows.map(q=>q.updates),[24,2,2]);

const web=modes.map(browser);
const sessions=modes.map(x=>read('web-'+x));
for(const s of sessions){
  for(const k of ['chromium','gpu','playwright','seed','viewport','deviceScaleFactor','waypoints','baseline','columns','callMetres'])
    assert.deepEqual(s[k],sessions[0][k],k);
  assert.equal(s.observations.at(-1).fallback,s.mode==='55'?'':'shape-change:setShape');
}
for(const p of [2,3]){
  const cases=web.map(w=>w.phases[p]);
  assert(cases.every(q=>q.n===24&&q.fixed[0]>0));
  assert(cases[0].nativeUpdates>=cases[0].steps&&cases[1].nativeUpdates>=cases[1].steps);
  assert(cases[2].nativeUpdates<cases[2].steps&&cases[2].active===106&&!cases[2].fallback);
}
const measured=web.map(m=>m.phases.reduce((n,p)=>n+p.n,0));
assert.deepEqual(measured,[96,96,96]);
const warmWindow=web.map(m=>m.phases.slice(-2).reduce((q,p)=>({steps:q.steps+p.steps,updates:q.updates+p.nativeUpdates}),{steps:0,updates:0}));
// Check submitted GPU workload and query counts separately from elapsed time.
// Keep transient particles and animation timing visible in fresh replays.
const metric=(s,r,k)=>r[s.columns.indexOf(k)];
const workload=web[0].phases.map((p,i)=>{
  const sampled=sessions.map(s=>s.phases[i].samples);
  const spread=(a,b,k)=>Math.max(...sampled[a].map((r,j)=>Math.abs(
    metric(sessions[a],r,k)-metric(sessions[b],sampled[b][j],k))));
  const reads=sampled.map((rows,m)=>rows.reduce((n,r)=>n+metric(sessions[m],r,'reads'),0));
  const draw=web.map(r=>r.phases[i].draw);
  const maxDelta=(a,b)=>({draw:spread(a,b,'draw'),tri:spread(a,b,'tri'),camera:spread(a,b,'cameraMoves')});
  return {label:p.label,reads,draw,delta53to54:maxDelta(0,1),delta54to55:maxDelta(1,2)};
});
if(root===here){
  assert.deepEqual(workload.map(q=>q.reads),[[51816,54408,54408],[51816,54408,54408],
    [3867,3864,8184],[50232,50232,54552]]);
  assert(workload.every(q=>q.delta54to55.draw===0&&q.delta54to55.camera===0&&q.delta53to54.camera===0));
  assert.deepEqual(workload.map(q=>q.delta54to55.tri),[0,36,36,72]);
  assert.deepEqual(workload.map(q=>q.delta53to54.draw),[1,0,0,0]);
}
const fixed=[clean,...controls].map(r=>({version:r.version,arrival:r.measurements.find(m=>m.label==='arrived')}));
const evidence=['prepare.mjs','owner55.patch','types.mjs','build.mjs','gates.mjs','web.mjs','native.mjs','cause.mjs','field.mjs','slope.mjs','safety.mjs','index.mjs','reads.mjs','replay.sh','review.mjs'];
console.log(JSON.stringify({
  status:'PASS isolated R8 owner 55. HOLD stock passenger input, uninterrupted ground at every tick, hardware and net performance.',
  source:source.candidate,tools:Object.fromEntries(evidence.map(k=>[k,sha(k)])),
  webOrder:[55,53,54],walks,units:'P50/P95 milliseconds, nearest rank. Timers overlap. Index and step counts are integers.',
  web,workload,openAndClosedWindows:warmWindow,native,hostMemory,fixed,round:c.secondTrip,
  unpatched:{trigger:{tick:cause.tick,action:cause.actionAtGuard,reason:cause.reason,...denied},state:raw.state,tick:raw.ticks,contacts:raw.contacts,reason:raw.error.split('\n')[0]},
  slope,indexDetail,traceCounts,safety
},null,2));
