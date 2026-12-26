// Offline archive integrity. Does not execute the private game or load its resources.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=f=>readFileSync(new URL(f,import.meta.url));
const json=f=>JSON.parse(read(f+'.json'));
const expected={
  "static60.patch": "aa80d848dbb5fdd7b9248f979a9c9ad75eca11452fda4e959f37fbc1b72005db",
  "audit.mjs": "5c32317b07758c0b4a539cdc224dd2bd0ed5c9bbf6765112aff1bb9ed269f8fe",
  "compare.mjs": "45e64edc979aacb98842c277148e84bd70ff7c7f220543df65c6bc9e8fc36f46",
  "inventory.mjs": "cad96101ca192c3cf7f9667301762f63e07bcffe4603ef2e88ea806cd1a22d3e",
  "peak.mjs": "2c5ce316b73dc26c06b1c5e2f4dd11c36b900c3be74750f4516a1a328fddc542",
  "prepare.mjs": "b8e74fd40ef4ac26e1d02ef6a36b53a207546149c8730390866af94ee88134b2",
  "proof.mjs": "3af7432b144d346d6d2b37ad1596d216f05f7a20554dde683ab72b5e5718fbdd",
  "telemetry.mjs": "ebd06fa032df1c1ae5e48179fc1cc9186d42fe32fc0f6aa4d6e193896a9f2e85",
  "census.json": "989b2bc63afb7cce9e24af9175679ffcde0adab532ac4b676355f6c8892d0614",
  "gameplay.json": "983c9d30a2f1847961418082f10b1072310b739d504aae34b5a3c91ba1870612",
  "overlay.json": "f70203750122d6758c0dc53074fa4a9567f47091d2354a3563c574e2e2b5277b",
  "proof.json": "b6b388c62fc11baab07c01a4217e86a2908db6e5e814a71cc27b203e269ca2a0",
  "telemetry.json": "8b10531b0eeaeed1d90c98d682976fceea91e3d5c4376fa91fa7954858739fa4",
  "timing.json": "fcdee2bdbb566688e0a0419d415b5707604e7dda2f761485244eb3dd35ae594f",
  "bench.sh": "05a8026a2ebe25992816852409fd04bdb90d85121965a752f2a77cc5157b6148",
  "replay.sh": "4b36d02caf265f308e89ebb00e00acd4554ff74d02842ebd390b18b64cf6563a"
};
for(const [file,id] of Object.entries(expected))assert.equal(createHash('sha256').update(read(file)).digest('hex'),id,file);
const p=json('overlay'),s=json('proof'),g=json('gameplay'),c=json('census'),t=json('timing');
assert.equal(p.patchSHA,expected['static60.patch']);assert.equal(read('static60.patch').length,p.bytes);
assert(p.bytes===8346&&p.changed.length===4&&p.sourceCount===845&&p.reverse&&p.replay&&p.inputsUnchanged);
assert(p.typecheck.strict&&!p.typecheck.emit&&!p.typecheck.diagnostics&&p.typecheck.roots===328);
assert.equal(p.before,'bc7a57f7d739273a75e8987e0f77e56352bf1e166947f25d6e364172efaad3c8');
assert(c.source===p.before&&g.from===p.before&&t.from===p.before);
assert.equal(c.total,21792);assert.equal(Object.values(c.byKind).reduce((a,b)=>a+b),c.total);
assert.equal(c.byKind.outside,2999);
const z=json('telemetry');
assert(s.candidate===p.candidate&&z.final===p.candidate&&g.to===z.timed&&t.to===z.timed&&g.web===p.webReference);
assert(z.otherCodeIdentical&&z.on.allNonTimingReadsEqual&&z.off.allNonTimingReadsEqual);
assert(z.on.trace===g.surface.trace&&z.off.trace===g.surface.trace&&z.on.comparisons===407000);
assert(z.observed.observedPeak===7010&&z.observed.firstFallback===25&&z.observed.trace===g.fault.trace);
assert(s.on.stats.peak===3&&s.off.stats.peak===1);
assert(s.rapier==='0.17.3'&&s.on.steps===22&&s.off.steps===22&&s.on.stats.static60.revoked===8);
assert.equal(g.uniqueGameplaySteps,6006);
for(const r of [g.surface,g.underground,g.coach,g.audit,g.fault])assert(r.maxDeltaM===0&&r.healthMin===100);
assert(g.surface.last.registered===1133&&g.surface.last.blocks===395&&g.surface.firstRetire===131);
assert.equal(g.surface.trace,g.audit.trace);
assert.equal(g.audit.checks,407000);assert.equal(g.audit.samples.length,13);assert(g.audit.remoteHit);
for(const x of g.audit.samples){
  assert(x.enabledOff-x.enabledOn===x.extra&&x.enabledOff+x.old===x.restored);
  assert.equal(x.checks,x.extra*44);
}
assert.deepEqual(g.underground.offGround,[599,600]);assert.equal(g.underground.groundRestored,601);
assert(g.underground.exitRestorable&&g.underground.continuousGround==='HOLD'&&g.underground.firstFallback===null);
assert(g.coach.steps===5037&&g.coach.firstFallback.tick===1379&&g.coach.firstFallback.why==='dock55-owner');
assert(g.coach.markers['ordinary-reload']===5037&&g.coach.peakGap===0&&g.coach.occupiedM>37.47);
assert(g.fault.firstFallback.tick===25&&g.fault.firstFallback.why==='query56-player-edit');
assert(t.order.length===8&&t.serial.dash.on.n===150&&t.serial.slopeMovement.on.n===1336);
for(const w of Object.values(t.serial)){
  assert.equal(w.base.n,w.on.n);
  for(const a of [w.base,w.on])for(const k of ['worldStep','solver','simulation']){
    const [p50,p95,max,tick,run]=a[k];
    assert(0<p50&&p50<=p95&&p95<=max&&tick>=w.ticks[0]&&tick<=w.ticks[1]&&[1,2].includes(run));
  }
}
console.log(JSON.stringify({verified:Object.keys(expected).length,source:p.candidate,privateReplay:false,
  gameplaySteps:g.uniqueGameplaySteps,overlapTests:g.audit.checks,deviceFPS:null}));
