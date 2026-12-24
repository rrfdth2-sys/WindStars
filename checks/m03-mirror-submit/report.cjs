// Inspect only the isolated P0 fixture. Publish hashes, frame counters and numeric comparisons.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const d=__dirname,priv=path.join(d,'private'),checks=path.join(priv,'host/checks/p0');
const read=f=>fs.readFileSync(f),json=f=>JSON.parse(read(f)),sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const [kind,tag]=process.argv.slice(2);
assert(['screen','timing'].includes(kind)&&/^[a-z][a-z0-9-]{0,18}$/.test(tag));
const file=path.join(checks,tag+'.web.json'),r=json(file);
assert(r.status==='PASS'&&!r.p0Conflict&&!r.timeout);
const report={base:json(path.join(d,'before.json')).revision,patch:sha(read(path.join(d,'runtime.patch'))),
 raw:sha(read(file)),script:r.script,fixture:r.fixture,browser:r.browser,qualifier:'Q1 meadow, same local machine, synthetic v2, no Android',records:[]};
const stock=json(path.resolve('checks/m03-render-batch/screen.json')).frames.find(f=>f.quality===1);
for(const [i,row] of r.cases.entries()){
 const {entry,source,bootMs,boot,perf,frame:f}=row;
 const receipt=json(path.join(d,(kind==='screen'?'audit':i?'on':'off')+'.json'));
 assert.deepEqual(source,receipt.result);
 assert.equal(row.status,'PASS');assert.equal(row.errors.length+row.faults.length,0);
 assert.equal(row.oldAfter.hashes.length,8);assert.equal(row.after.owners.length,3);
 const item={entry,source,bootMs,gpu:boot.gpu,keys:row.oldAfter.hashes.length,owners:row.after.owners.length,
   pageErrors:row.errors.length,blockedRequests:row.faults.length};
 assert(entry.endsWith('/meadow/1'));
 if(kind==='screen'){
   const point=f.points,c=f.checks,frames={calls:f.draw,tri:f.tri};
   const boxes='reflection/m02.ridge-tide.exchange.physical-lab / MeshLambertMaterial / BoxGeometry';
   const direct=f.subjects[boxes],instances=f.subjects['reflection/m03.static-submit / MeshLambertMaterial / BoxGeometry'];
   const prior=json(path.join(d,'before.json')).q1.top.find(([k])=>k===boxes)[1];
   assert.deepEqual(f.camera,stock.camera);assert.deepEqual(f.quaternion,stock.rotation);
   assert.deepEqual(f.viewport,stock.viewport);assert.equal(f.sync.steps,stock.step);
   assert.deepEqual(point.control,stock.actual);assert.deepEqual(point.repeated,frames);
   assert.equal(point.vsControl.pixels,f.viewport[0]*f.viewport[1]);
   assert.equal(point.water.vsControl.pixels,point.water.width*point.water.height);
   for(const x of [point.vsControl,point.actualVsRepeat,point.water.vsControl,point.water.vsRepeat]){
     assert(x.pixels>0&&x.different===0&&x.max===0);
   }
   assert.deepEqual(f.counts.shadow,stock.passes.shadow);assert.deepEqual(f.counts.main,stock.passes.main);
   assert.equal(f.counts.reflection.tri,stock.passes.reflection.tri);assert.equal(f.tri,point.control.tri);
   assert.equal(direct.tri+instances.tri,prior.tri);
   const saved=point.control.calls-frames.calls;
   assert(saved>0&&saved===prior.calls-direct.calls-instances.calls);
   assert.equal(saved,instances.tri/12-instances.calls);
   const hashes={};for(const key of ['handles','statics','blockerHash','probeHash']){
     assert.equal(c[key],stock[key]);hashes[key]=c[key];
   }
   assert.equal(c.total,stock.colliders);assert.equal(c.bodies,stock.bodies);
   assert.equal(c.probes.length,81);assert.deepEqual(c.buffers.map(b=>b.active),[true,true]);
   Object.assign(item,{step:f.sync.steps,viewport:f.viewport,glViewport:point.sampling.actual,camera:f.camera,rotation:f.quaternion,
     control:point.control,actual:frames,repeat:point.repeated,vsControl:point.vsControl,vsRepeat:point.actualVsRepeat,water:point.water,
     passes:f.counts,priorPasses:stock.passes,prior,direct,instances,saved,colliders:c.total,bodies:c.bodies,
     probes:c.probes.length,hashes,buffers:c.buffers.map(b=>b.active),segments:point.aligned.reduce((n,a)=>n+a.checked,0)});
   assert.equal(item.segments,1182);console.log({saved,frames,water:point.water,vsControl:point.vsControl});
 }else{
   assert.equal(perf.status,'complete');
   assert.equal(perf.captureMs,10000);
   assert(perf.frames.length>0&&perf.frames.every(f=>f.steps===f.solverCalls&&f.fixed===f.steps&&f.queryStepCalls===f.fixed));
   const sum=k=>perf.frames.reduce((n,s)=>n+s[k],0);
   Object.assign(item,{stats:perf.stats,steps:sum('steps'),solverCalls:sum('solverCalls'),stepQueries:sum('queryStepCalls'),
      rapierPercent:100*sum('rapier')/sum('frame'),resolution:perf.resolution,scale:perf.renderScale,dpr:perf.dpr,
      captureMs:perf.captureMs,frames:perf.frames});
   console.log(entry,perf.stats.n,perf.stats.fps,perf.stats.render.p50,perf.stats.raf.p50);
 }
 report.records.push(item);
}
assert.equal(report.records.length,kind==='screen'?1:2);
if(kind==='timing')for(const k of ['gpu','resolution','dpr','scale'])assert.deepEqual(report.records[0][k],report.records[1][k]);
fs.writeFileSync(path.join(priv,kind+'.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
