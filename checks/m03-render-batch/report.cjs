// Export only timings, frame counters, digests, guard outcomes and numeric pixel errors.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const hash=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const d=__dirname,local=path.join(d,'private'),checks=path.join(local,'host/checks/p0');
const src='../P0-Performance/checks/p0/',read=f=>fs.readFileSync(f),json=f=>JSON.parse(read(f));
const output=(f,r)=>fs.writeFileSync(path.join(local,f+'.json'),JSON.stringify(r,null,2)+'\n',{flag:'wx'});
const [audit,timing]=process.argv.slice(2);assert(/^[a-z0-9-]+$/.test(audit||''));
function frameData(name,strict){
 const file=path.join(checks,name+'.web.json'),r=json(file);
 const report={tag:name,status:r.status,script:r.script,fixture:r.fixture,browser:r.browser,rawSHA256:hash(read(file)),frames:[]};
 if(strict)assert(r.status==='PASS'&&!r.p0Conflict);
 for(const row of r.cases){
  const a=row.frame;if(!a)continue;
  const q=a.quality,f=a.points,refFile=src+(q?'samples-reflect.web.json':'samples-travel.web.json'),
    ref=json(refFile).cases.find(x=>x.entry==='samples-b/meadow/'+q).frame;
  const lab='main/m02.ridge-tide.exchange.physical-lab / MeshLambertMaterial / BoxGeometry';
  const batch='main/m03.static-submit / MeshLambertMaterial / BoxGeometry';
  const counts={direct:a.subjects[lab],instanced:a.subjects[batch]??{calls:0,tri:0}};
  const samePhysics=['handles','statics','blockerHash','probeHash','total','bodies','sensors','staticCount'].every(k=>a.checks[k]===ref.checks[k]);
  const item={entry:row.entry,build:row.source,bootMs:row.bootMs,gpu:row.boot.gpu,quality:q,
   viewport:a.viewport,glViewport:f.sampling.actual,camera:a.camera,rotation:a.quaternion,step:a.sync.steps,
   P014:f.p014??f.repeated,actual:{calls:a.draw,tri:a.tri},repeat:f.p014?f.repeated:null,
   RGB:f.actualVsP014??f.actualVsRepeat,repeatRGB:f.p014?f.actualVsRepeat:null,
   passes:a.counts,stockPasses:ref.counts,stockBoxes:ref.subjects[lab],boxes:counts,
   colliders:a.checks.total,bodies:a.checks.bodies,rays:a.checks.probes.length,
   handles:a.checks.handles,statics:a.checks.statics,blockerHash:a.checks.blockerHash,probeHash:a.checks.probeHash,
   samePhysics,oldKeys:row.oldAfter?.hashes.length??null,owners:row.after?.owners?.length??null,
   buffers:a.checks.buffers.map(b=>b.active),turnedSegments:f.aligned.reduce((n,e)=>n+e.checked,0),
   errors:row.errors.length,blockedRequests:row.faults.length,caseStatus:row.status};
  report.frames.push(item);
  if(strict){
   assert.equal(item.caseStatus,'PASS');
   for(const key of ['camera','quaternion','viewport'])assert.deepEqual(a[key],ref[key]);
   assert.equal(item.step,31);assert.deepEqual(f.p014,{calls:ref.draw,tri:ref.tri});
   assert.deepEqual(item.actual,item.repeat);assert.equal(a.tri,ref.tri);
   assert.equal(item.RGB.different,0);assert.equal(item.repeatRGB.different,0);
   assert.equal(item.RGB.pixels,a.viewport[0]*a.viewport[1]);
   assert.deepEqual(a.counts.reflection,ref.counts.reflection);assert.deepEqual(a.counts.shadow,ref.counts.shadow);
   assert.equal(counts.direct.tri+counts.instanced.tri,ref.subjects[lab].tri);
   assert.equal(ref.draw-a.draw,counts.instanced.tri/12-counts.instanced.calls);
   assert(samePhysics&&item.rays===81&&item.oldKeys===8&&item.owners===3&&item.buffers.every(Boolean));
   assert.equal(item.turnedSegments,1182);assert.equal(item.errors+item.blockedRequests,0);
  }
 }
 return report;
}
if(audit==='prior'){
 const diagnostic=frameData('same',false);
 assert.equal(diagnostic.status,'HOLD');
 const first=frameData('actual',false);
 assert.equal(first.frames.find(f=>f.quality===1).RGB.different,1);
 output('prior',{revision:'b64325216da24dcafa3d8162fcbe90e4701d823c',diagnostic,
  reason:'First harness assumed P0-14 unbatched replay should have the same draw count. Retained its assertion for the batched repeat, added the original replay separately.',
  first,decision:'HOLD due to one different pixel at Q1. Superseded by original depth and object ID order.'});
 process.exit(0);
}
if(audit!=='timing'){
 const screens=frameData(audit,true);
 assert.equal(screens.frames.length,2);
 const [q0,q1]=screens.frames.slice().sort((a,b)=>a.quality-b.quality);
 assert.equal(q0.quality,0);assert.equal(q1.quality,1);
 assert(q0.actual.calls<q0.P014.calls&&q1.actual.calls<q1.P014.calls);
 screens.scope='Same fixed camera, original P0-14 sampled replay and new primary draw. RGB only, no game ticks between passes.';
 output('screen',screens);
 for(const v of screens.frames)console.log(v.quality,v.P014,v.actual,v.RGB);
}
if(timing){
 assert(/^[a-z0-9-]+$/.test(timing));
 const file=path.join(checks,timing+'.web.json'),r=json(file);
 assert(r.status==='PASS'&&!r.p0Conflict&&r.cases.length===2);
 const report={source:hash(read(file)),script:r.script,fixture:r.fixture,browser:r.browser,
  scope:'Original clean performance panel. Single sequential pair, no renderer audit, cold starts and variable CPU load. No GPU timer.',records:[]};
 for(const [i,v] of r.cases.entries()){
  const {entry,source,bootMs,boot,perf,oldAfter}=v;
  const tag=entry.split('/')[0],receipt=json(path.join(local,tag+'.json'));
  assert.equal(receipt.mode,i?'on':'off');assert.deepEqual(source,receipt.result);
  assert.equal(v.status,'PASS');assert.equal(v.errors.length+v.faults.length,0);
  assert.equal(perf.status,'complete');assert(perf.frames.every(s=>s.steps===s.solverCalls&&s.fixed===s.steps&&s.queryStepCalls===s.fixed));
  assert.equal(oldAfter.hashes.length,8);
  const sum=k=>perf.frames.reduce((n,s)=>n+s[k],0);
  report.records.push({entry,source,bootMs,gpu:boot.gpu,keys:oldAfter.hashes.length,stats:perf.stats,
    steps:sum('steps'),solverCalls:sum('solverCalls'),stepQueries:sum('queryStepCalls'),rapierPercent:100*sum('rapier')/sum('frame'),
    resolution:perf.resolution,scale:perf.renderScale,dpr:perf.dpr,captureMs:perf.captureMs,frames:perf.frames});
  console.log(entry,perf.stats.n,perf.stats.fps,perf.stats.render.p50,perf.stats.raf.p50);
 }
 const [off,on]=report.records;for(const key of ['resolution','scale','dpr','gpu'])assert.deepEqual(off[key],on[key]);
 output('timing',report);
}
