// Minimize the one timed-out run to nonidentifying values. Never publish actual saves or images.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');
const d=__dirname,h=path.join(d,'private/host'),checks=path.join(h,'checks/p0'),read=f=>fs.readFileSync(f);
const file=path.join(checks,'water.web.json'),r=JSON.parse(read(file)),c=r.cases[0],boot=c.boot;
assert.equal(r.status,'HOLD');assert.equal(r.timeout,true);assert.equal(r.cases.length,1);
assert(!r.p0Conflict&&!c.frame&&!fs.existsSync(path.join(checks,'work/p0-browser.lock')));
assert.equal(sha(read(path.join(h,'tests/m03-water-check.mjs'))),r.script);
assert.equal(sha(read(path.join(h,'tests/m03-score-fixture.mjs'))),r.fixture);
assert.equal(c.source.sha256,require('./builds.json').bundles.paired.result.sha256);
assert.equal(c.entry,'paired/meadow/1');assert.equal(boot.ready,'1');assert.equal(boot.sealed.parts,52211);
assert.equal(boot.owners.length,3);assert.deepEqual(boot.physical.buffers,[true,true]);assert.equal(c.oldAtBoot.hashes.length,8);
assert(boot.yard.receiver.closed&&boot.yard.receiver.bufferSolid&&!boot.yard.receiver.authority&&!boot.yard.grant);
assert(boot.shaft.noPublicRouting&&!boot.jade);
assert.equal(c.errors.length+c.faults.length,0);
const line=c.problem.split('\n')[0];
assert.equal(line,'page.waitForFunction: Target page, context or browser has been closed');
const driver='GPU stall due to ReadPixels';
const summary={base:require('./revision.json').base,patch:require('./revision.json').patch.sha256,
 raw:sha(read(file)),script:r.script,fixture:r.fixture,originalEntry:require('./revision.json').entry,entry:c.entry,
 utc:r.utc,end:r.end,browser:r.browser,renderer:boot.gpu,scope:r.scope,auditBuild:c.source,timeout:r.timeout,watchdogSeconds:410,
 boot:{status:'PASS',ms:c.bootMs,res:boot.res,parts:boot.sealed.parts,regions:boot.sealed.regions,owners:boot.owners.length,
  buffers:boot.physical.buffers,closedReceiver:boot.yard.receiver,noPublicRouting:boot.shaft.noPublicRouting,
  syntheticOldKeysAtBoot:c.oldAtBoot.hashes.length,errorsAtLastFlush:c.errors.length,blockedAtLastFlush:c.faults.length},
 status:r.status,waitingFor:'__p0Snapshot capture',problem:line,driverLog:String(r.problem).includes(driver)?driver:'not present in saved report',
 frameReceived:false,fullFramePixels:'HOLD',draws:'HOLD',triangles:'HOLD',p50:'HOLD',p95:'HOLD',gpuTime:'HOLD',
 fps:'NOT RUN',windowsDevice:'NOT RUN',android:'NOT RUN',archiveAccess:false,signing:'NOT RUN'};
fs.writeFileSync(path.join(d,'cloud-web-hold.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx'});
console.log('HOLD',summary.entry,summary.status,summary.raw,summary.driverLog);
