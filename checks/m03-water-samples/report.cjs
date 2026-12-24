// Verify the actual origin, physical summaries, original camera, pass counts, matrices and pixels.
// The public file contains only numeric/hardware observations, no user data, images or game assets.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const d=__dirname,priv=path.join(d,'private'),checks=path.join(priv,'host/checks/p0');
const read=f=>fs.readFileSync(f),json=f=>JSON.parse(read(f)),sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const tag=process.argv[2];assert(/^[a-z][a-z0-9-]{0,18}$/.test(tag));
const file=path.join(checks,tag+'.web.json'),r=json(file);
assert.equal(r.status,'PASS');assert(!r.p0Conflict&&!r.timeout&&r.cases.length===1);
const row=r.cases[0],f=row.frame,c=f.checks,p=f.points.paired;
const prior=json(path.resolve('checks/m03-render-batch/screen.json')).frames.find(v=>v.quality===1);
assert.equal(row.status,'PASS');assert.equal(row.entry,'paired/meadow/1');assert.equal(f.quality,1);
assert.deepEqual(row.source,json(path.join(d,'paired.json')).result);
assert.equal(row.errors.length+row.faults.length,0);
assert.equal(row.oldAfter.hashes.length,8);assert.equal(row.after.owners.length,3);
assert(row.warnings.every(w=>String(w).startsWith('using deprecated parameters for the initialization function')));
assert.equal(f.sync.steps,prior.step);assert.deepEqual(f.camera,prior.camera);assert.deepEqual(f.quaternion,prior.rotation);
assert.deepEqual(f.viewport,prior.viewport);assert.deepEqual(p.viewport,f.viewport);
assert.deepEqual(f.points.sampling.actual,[0,0,...f.viewport]);
const reference=json(path.resolve('checks/m03-frame-matrices/measurements.json'));
assert.deepEqual(reference.paired.front.candidate,prior.actual);
assert.deepEqual(p.target,[512,320]);assert.deepEqual(p.shadowSize,[1024,1024]);
assert.deepEqual(f.counts.shadow,reference.passes.shadow);assert.deepEqual(f.counts.main,reference.passes.main);
assert.equal(f.points.sampling.omitted,1434);assert.equal(f.points.sampling.samples,0);
assert.equal(f.points.sampling.corners,11472);
assert.deepEqual({calls:f.draw,tri:f.tri},p.front.candidate);assert.deepEqual(f.points.repeated,p.front.candidate);
assert(f.visibility.every(v=>v.ok&&v.missing===0&&v.unexpected===0));
assert.equal(p.offCount,1);assert.equal(p.onCount,1);
assert(p.turnChanged>0);
const zero=(record,[w,h])=>{assert.equal(record.pixels,w*h);assert.equal(record.different,0);assert.equal(record.max,0);assert.equal(record.mae,0)};
for(const view of [p.front,p.turn,p.back]){
  zero(view.image,p.viewport);zero(view.reflection,p.target);zero(view.shadow,p.shadowSize);assert.equal(view.shadow.alpha,0);
  assert.equal(view.off.omitted,0);assert.deepEqual(view.off.camera,view.on.camera);
  assert.equal(view.on.fov,view.off.fov);
  for(const test of [view.off,view.on]){
    assert.deepEqual(test.view,[0,0,512,320]);assert.equal(test.targetSamples,0);
    assert.equal(test.samplesGL+test.buffers,0);assert(test.subpixelBits>=4);assert.equal(test.cast,0);
    assert.equal(test.samples,0);assert.equal(test.corners,8*test.omitted);if(test.omitted)assert(test.minGap>=.10);
  }
  assert.equal(view.control.calls-view.candidate.calls,view.on.inView);
  assert.equal(view.control.tri-view.candidate.tri,12*view.on.inView);
}
assert.deepEqual(p.front.control,prior.actual);assert.deepEqual(p.back.candidate,p.front.candidate);
assert.deepEqual(p.turn.control,reference.paired.turn.control);
assert.equal(reference.passes.reflection.calls-f.counts.reflection.calls,p.front.on.inView);
assert.equal(reference.passes.reflection.tri-f.counts.reflection.tri,12*p.front.on.inView);
assert(p.front.on.inView>0);assert.deepEqual(p.front.on,p.back.on);
zero(p.realShadow,p.shadowSize);assert.equal(p.realShadow.alpha,0);
for(const image of [p.real,f.points.actualVsRepeat,f.points.actualVsUnpooled])zero(image,p.viewport);
zero(p.realReflection,p.target);
const hashes={};
for(const k of ['handles','statics','blockerHash','probeHash']){assert.equal(c[k],prior[k]);hashes[k]=c[k]}
assert.equal(c.total,prior.colliders);assert.equal(c.bodies,prior.bodies);assert.equal(c.probes.length,81);
assert.deepEqual(c.buffers.map(b=>b.active),[true,true]);assert(c.capsule);
const segments=f.points.aligned.reduce((s,v)=>s+v.checked,0);assert.equal(segments,1182);
const rows=p.rows,gpu=f.gpu;
assert.equal(rows.length,40);assert.equal(p.warmup,4);
if(gpu.status==='MEASURED')assert(gpu.ms.length===rows.length&&gpu.ms.every(v=>Number.isFinite(v)&&v>0));
for(const [i,v] of rows.entries()){
  const b=Math.floor(i/4);assert.equal(v.block,b);
  assert.equal(v.enabled,(b%2?[true,false,false,true]:[false,true,true,false])[i%4]);
  const expected=v.enabled?p.front.candidate:p.front.control;assert.equal(v.calls,expected.calls);assert.equal(v.tri,expected.tri);
  assert(Number.isFinite(v.cpu)&&v.cpu>0&&Number.isFinite(v.throughReadback)&&v.throughReadback>=v.cpu);
}
const stats=values=>{
  assert.equal(values.length,20);const a=values.slice().sort((x,y)=>x-y);
  return {n:a.length,p50:a[Math.ceil(.50*a.length)-1],p95:a[Math.ceil(.95*a.length)-1]};
};
function metric(all){
  const group=enabled=>stats(all.filter((v,i)=>rows[i].enabled===enabled));
  const off=group(false),on=group(true),pairDeltas=[],blockDeltas=[];
  for(let i=0;i<all.length;i+=2){
    pairDeltas.push((rows[i].enabled?1:-1)*(all[i]-all[i+1]));
    if(i%4)blockDeltas.push((pairDeltas.at(-2)+pairDeltas.at(-1))/2);
  }
  return {off,on,deltaP50:on.p50-off.p50,deltaP95:on.p95-off.p95,fasterPairs:pairDeltas.filter(n=>n<0).length,
    fasterBlocks:blockDeltas.filter(n=>n<0).length,meanDelta:pairDeltas.reduce((s,n)=>s+n,0)/pairDeltas.length};
}
const summary={cpu:metric(rows.map(v=>v.cpu)),throughReadback:metric(rows.map(v=>v.throughReadback)),
  gpu:gpu.status==='MEASURED'?metric(gpu.ms):gpu.status};
const result={base:json(path.join(d,'before.json')).revision,patch:sha(read(path.join(d,'runtime.patch'))),
  raw:sha(read(file)),script:r.script,fixture:r.fixture,bench:sha(read(path.join(d,'paired.mjs'))),
  scope:'One isolated Q1 meadow WebGL2 frame. Synthetic v2, exact same step. Replays exclude game loop, simulation and presentation. No FPS inference.',
  timing:'Milliseconds. CPU wall clock for both passes. One pixel synchronous read outside CPU measurement. GPU EXT_disjoint_timer_query_webgl2 where valid. Paired deltas ON minus OFF. Nearest-rank percentiles.',
  browser:r.browser,device:row.boot.gpu,entry:row.entry,source:row.source,bootMs:row.bootMs,
  errors:row.errors.length,blocked:row.faults.length,warnings:row.warnings.length,initializationDeprecations:row.warnings.length,
  step:f.sync.steps,camera:f.camera,rotation:f.quaternion,passes:f.counts,priorPasses:reference.passes,primarySamples:f.points.sampling,visibility:f.visibility.map(v=>[v.pass,v.ok]),
  repeat:f.points.actualVsRepeat,unpooled:f.points.actualVsUnpooled,segments,colliders:c.total,bodies:c.bodies,hashes,
  probes:c.probes.length,buffers:c.buffers.map(b=>b.active),keys:row.oldAfter.hashes.length,owners:row.after.owners.length,
  paired:p,gpu,summary};
fs.writeFileSync(path.join(priv,'measurements.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log('PASS',f.draw,f.tri,summary);
