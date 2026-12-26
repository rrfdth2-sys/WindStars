// Public receipt consistency and integrity only. Replaying gameplay needs the private inputs.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const raw=name=>readFileSync(new URL(name,import.meta.url));
const sha=name=>createHash('sha256').update(raw(name)).digest('hex');
const get=name=>JSON.parse(raw(name+'.json'));
const expected={
  "cause-dash.json": "aaef67596272a4014700f29e34348b36c630ce5bba424f3e178a78a86342b1ba",
  "cause-spawn.json": "5d8e72ca67ead8b50bcf09bc10169706cf64154533481c4390d087f8be95616f",
  "gameplay.json": "53d1e6aa80890b49ccfed5a214dcf8aed77ab4079196211a9a24c73f6a0ba89a",
  "native.json": "a8a5a739fcc1bee4db8457d052c57a3b5f3ab651709742938477c1c8ffbc0cfd",
  "overlay-58.1.json": "1c424d616b34b140df97c4fc6f2786222e75d9c573b1f5d424a3da554093157e",
  "overlay.json": "c1486c16e5c5f00942d20f969a5624ad68aaa962d4f91fdb22c095a75ec7fdfd",
  "q-tail.json": "63dfae0783f1664226686852bed41440f78192839d5224af3464855f55de90da",
  "regions.json": "bb5e9dc4bcd04bdb1a0089408842fa822834c0ca3f5e46b84ff5f8817f6c3ba8",
  "safety.json": "d133eebd01ef83f6a8aa7bcba5a722619b256cb570dd3bb4dca165c2fb1dc28e",
  "timing.json": "8a675e91703cbb63825663bb8e4c9de0b25152c1eb51a6c49e936c417090dab2",
  "player58.1.patch": "0d94e9dee6f09b383b88cec31c847a8987c669ac977469241797a9bcfc30a7ff",
  "player58.patch": "ed12f4a1baffa33c3ddea9077e98584c68a5da8d6243bbad9583a64ffe14b623",
  "regions-only.patch": "dc9676d4a81fb8f6ed594c99d9c56507208d3aa3fb984103d3fb7d6f1ed155c6",
  "cause.mjs": "3a939f85ed20c3a9b29953683abe31ec888dcf71fd38e806594b52fad80ee367",
  "compare.mjs": "2c00d85586cd8cd29b086dc3b0ce4ee62c7c5e481f5af7bfe6ddd42085b1fad3",
  "field.mjs": "b2480fd499dd25663754ba0e24dfbf44b2d15252406b142cb0357300d1657c0b",
  "host.mjs": "4099f4420a26fd040a8663fa4b5ae0368692c668edaeb9a65c2f9844d9b81666",
  "meter.mjs": "359cda78922c11a8a31a0df99ec60bb5d1001a9bd477716e8125134552e0e33f",
  "native.mjs": "27e590fddde8f89e95093ff621a3afe39180c1afb1399c5ad19f92f8fc96dd6b",
  "overlay.mjs": "613c35e6bc5657b9d2720176e788184f6fa50a76a26ef95a15d18b30f4116f07",
  "prepare-58.1.mjs": "db8d4ce7277581b1f62087ed02b1b1ce5317e2e07b9d30144af46b154e263887",
  "q-tail.mjs": "57c0ba777c726e39611782894c624ded0b9ee2735d0adbf312df3aa0d93a935e",
  "regions.mjs": "539d1209770223b5309ebf2e22f31628d5b0d7fcdba9ed3e044cd92c245b7b00",
  "review.mjs": "1e74b370626c26e323012a025166eb027bd69f65dacc593e671c9a66c5bdcb26",
  "safety.mjs": "24787ce92aa39a520b5479b2bde961f1712905cfc03f59c794b3a44d461f6b12",
  "short-58.1.mjs": "736cb3cc93542e3e65461dae1c9a393e01a31da03144c25f468a2bca5f5cfe19",
  "timing.mjs": "6be1c98a9326e128ac50e0bf58024b21decf519928c3fa2e4a7f8a31da9a9665",
  "bench.sh": "b34ee1691e65ff8058926f9ee878e02b1a83f95df632662f8e8d29aac3045fa6",
  "replay-58.1.sh": "5740205aae159e215bf92f3ca414c836b3e066c2f7085becc7d4e4f22e18ddf0",
  "replay.sh": "791f7cab7a8fd27b726192f87115bb36674ca5ef7c02b2aab3c4d5ae752b4907",
  "combined.json": "339ad1f0e197b22ea6a298300a801d8a3d5ab173802bf49df7c2c00c5416f2c4"
};
for(const [file,digest] of Object.entries(expected))assert.equal(sha(file),digest,file);
const overlay=get('overlay'),safety=get('safety'),native=get('native'),game=get('gameplay'),timing=get('timing');
assert(overlay.patchSHA===sha('player58.patch')&&overlay.reverse&&overlay.replay);
assert(overlay.sourceCount===845&&Object.keys(overlay.files).length===2);
assert(overlay.typecheck.strict&&overlay.typecheck.roots===328&&overlay.typecheck.diagnostics===0&&!overlay.typecheck.emit);
for(const obj of [native,game,timing]){
  assert.equal(obj.baseline,overlay.source);assert.equal(obj.candidate,overlay.candidate);assert.equal(obj.webReference,overlay.webReference);
}
assert.equal(overlay.candidate,safety.candidate);
assert(safety.gates.allEnabled&&safety.runs.length===15&&safety.faults.length===61);
assert.equal(new Set(safety.faults.map(f=>f.mode)).size,61);
for(const f of safety.faults)assert(f.reason&&f.initial===7784&&f.after110===7784);
for(const key of ['fastPlayer','domainPlayer','changedRate','lostPath']){
  assert(safety.faults.some(f=>f.mode===key&&f.reason==='out-of-domain-or-motion'));
}
const o=safety.oracle;
assert(o.cases===440&&o.wide===296&&o.equal+o.wide===o.cases&&o.compared===o.cases*7784);
assert(o.registry===932&&o.maxVolume>8192&&o.maxEffectiveCells<=o.registry&&o.negative===10&&o.halos.every(n=>n>0));
const matchup=c=>assert(c.unequal===0&&c.maxDeltaM===0&&c.endDeltaM===0&&c.noRescueWarp&&c.contactsEqual);
const count=r=>assert(r.updates===r.explicit+r.stepUpdates&&r.demand<=r.explicit&&r.peak<=7784&&r.peak>=r.end&&r.peak>=r.start);
const {dash,spawn}=native;
for(const [id,tick,volume,now] of [['dash',36,21952,1181],['spawn',45,8400,106]]){
  const row=native[id],ref=get('cause-'+id),c=ref.cause;
  assert(ref.source===overlay.source&&ref.manifest===overlay.webReference);
  assert(ref.allOriginalFieldsEqualExceptDriver&&ref.path===row.comparison.trace&&ref.replayTicks===row.comparison.ticks);
  assert(c.valid&&c.inside&&c.motions===0&&c.maxMotions===2048&&c.maxCells===8192&&c.occupied===932);
  assert(c.rejectedCells&&c.volume===volume&&c.volume===c.span.reduce((a,b)=>a*b,1)&&c.tick===tick);
  assert(c.before===106&&c.after===7784&&c.reason==='out-of-domain-or-motion'&&c.candidates===0);
  assert.equal(row.baseline.firstFallback.tick,tick);
  const point=row.points.find(e=>e.tick===tick);
  assert(point.baseline===7784&&point.candidate===now);
  assert.deepEqual(point.halos,c.halos);assert(row.points.every(e=>e.deltaM===0));
  matchup(row.comparison);
  for(const v of [row.baseline,row.candidate]){
    count(v);assert.equal(v.ticks,row.comparison.ticks);assert.equal(v.updatesWithRegistration,v.updates+1);
  }
  for(const z of Object.values(row.windows))for(const r of [z.baseline,z.candidate])count(r);
}
assert(!dash.candidate.firstFallback&&dash.candidate.peak===2119&&dash.candidate.updatesWithRegistration===12);
assert.deepEqual(dash.switchOff,dash.baseline);
assert(dash.originalR8.sameLegalDashEvent&&dash.originalR8.first35RoundedPositionsMatch&&dash.originalR8.finalDifferenceM===0);
assert.equal(dash.action.distanceM,2.831909);assert.deepEqual(dash.solverBypassTicks,[40]);
assert(spawn.bootstrap.buffers.every(Boolean)&&!spawn.bootstrap.publicRoute&&spawn.bootstrap.forgeCount===7784);
assert(spawn.candidate.firstFallback.tick===3667&&spawn.candidate.firstFallback.why==='dock55-owner'&&spawn.dock.epoch===0);
assert(spawn.windows.beforeDoor.candidate.all===0&&spawn.windows.fromDoor.candidate.all===3623);
assert.deepEqual(spawn.landings.map(x=>x.tick),[866,2255]);assert(spawn.landings.every(x=>x.grounded));
assert.deepEqual(spawn.backTo106,[361,931,2326]);
const {fault,raw:proto,brake,mine}=game.stock;
assert(fault.firstFallback.why==='shape-change:setRadius'&&proto.firstFallback.why==='query56-player-edit');
for(const f of [fault,proto])assert(f.firstFallback.tick===25&&f.end===7784);
assert(!brake.firstFallback&&brake.emergency.after===0&&brake.emergency.still===30);
assert(!mine.firstFallback&&mine.mine.every(e=>e.passengerDisabled));
assert.deepEqual(mine.mine.map(e=>[e.epoch,e.parts]),[[1,8],[2,0]]);
for(const x of Object.values(game.extensions)){
  matchup(x.comparison);assert(!x.candidate.firstFallback);
  for(const v of [x.baseline,x.candidate]){count(v);assert(v.observedActiveScans>0)}
}
const {wall,slope,lake,gallery,blocked}=game.extensions;
assert(wall.wall.clearance>.29&&wall.wall.held===120&&wall.wall.first===38&&wall.wall.grounded);
assert(slope.slope.checked===668&&slope.slope.strictGround==='HOLD'&&slope.slope.exitRestorable);
assert.deepEqual(slope.slope.offGround.map(x=>[x.tick,x.recovered]),[[599,601],[600,601]]);
for(const x of [lake,gallery])assert(x.water.dive>.5&&x.water.rise>.5&&x.water.restoreError===0);
assert(lake.water.swim>1&&lake.points.find(e=>e.s==='shore').grounded);
assert(gallery.water.reverse>1&&gallery.water.swim===.605713&&gallery.water.drift>.01);
const obstacle=blocked.obstruction;
assert(obstacle.decision==='brake-both'&&obstacle.firstHit===obstacle.when&&obstacle.held===60&&obstacle.stopSpeed===0);
assert(obstacle.realCart&&obstacle.realAvatar&&obstacle.otherTrainUnchanged&&obstacle.support.every(x=>x.raisedMiss));
assert.deepEqual(timing.order,['baseline1','candidate1','candidate2','baseline2']);
for(const [name,n] of [['cool',279],['wings',2335]]){
  const row=timing[name];matchup(row.comparison);
  assert.equal(row.comparison.ticks,n);
  for(const v of Object.values(row.scans)){
    assert(v.solids===7784&&v.inspected===7784*v.observations&&v.buffers===2);
    assert(v.samePrefixCounters===(name==='cool'?99:2335));
  }
  for(const [key,z] of Object.entries(row.windows)){
    for(const v of [z.baseline,z.candidate]){
      assert(v.runs.length===2&&v.n===(z.to-z.from+1)*2);
      for(const k of ['stepMs','simMs','solveMs','rebuildMs'])assert(v[k].mean>=0&&v[k].p50>=0&&v[k].p95>=v[k].p50);
    }
    const ref=(name==='cool'?dash:spawn).windows[key];
    if(ref){
      assert(z.from===ref.from&&z.to===ref.to);
      assert.deepEqual(z.updatesPerRun,[ref.baseline.updates,ref.candidate.updates]);
      assert.deepEqual(z.readsPerRun,[ref.baseline.reads,ref.candidate.reads]);
    }
    for(const [k,v] of Object.entries(z.reductionPct)){
      const observed=100*(1-z.candidate[k].p50/z.baseline[k].p50);
      assert(Math.abs(observed-v)<.000001);
    }
  }
  const key=name==='cool'?36:45;
  const active=v=>row.scans[v].checks.find(t=>t.tick===key).active;
  assert.equal(active('baseline'),7784);assert.equal(active('candidate'),name==='cool'?1181:106);
}
assert.deepEqual(timing.cool.candidateReturn,[136]);assert.deepEqual(timing.wings.candidateReturn,spawn.backTo106);
const tail=get('q-tail');
assert.equal(tail.sources.candidate,overlay.candidate);assert.equal(tail.sources.baseline,overlay.source);
for(const v of ['baseline','candidate']){
  const r=tail[v];
  assert(r.first.n===150&&r.repeat.n===150&&r.all.n===300&&r.focus.length===4);
  for(const k of ['simMs','stepMs','solveMs','rebuildMs'])for(const m of ['mean','p50','p95']){
    assert.equal(r.first[k][m],timing.cool.windows.action[v][k][m]);
  }
  for(const xs of r.focus){
    assert.deepEqual(xs.map(x=>x.tick),[36,37,38,39,40,41]);
    if(v==='baseline')assert(xs.every(x=>x.active===7784&&x.masked===0));
    else{
      assert.deepEqual(xs.map(x=>x.active),[1181,1181,1415,1880,2119,2119]);
      assert.deepEqual(xs.map(x=>x.bypass),[0,0,0,0,1,0]);
      assert.deepEqual(xs.map(x=>x.masked),[6189,5600,4998,4998,0,4998]);
    }
  }
}
const merged=get('combined'),proof=get('regions'),profile=get('overlay-58.1');
assert.equal(profile.source,overlay.source);assert.equal(profile.webReference,overlay.webReference);
assert.equal(profile.patchSHA,sha('player58.1.patch'));
assert(profile.reverse&&profile.replay&&profile.typecheck.diagnostics===0&&Object.keys(profile.files).length===4);
assert.equal(profile.candidate,merged.candidate);assert.equal(merged.baseline,overlay.source);
assert.equal(proof.candidate,profile.candidate);
assert.deepEqual(proof,merged.proof);
assert(proof.occupiedLimit===4096&&proof.boxes===523&&proof.checks===proof.boxes*4096&&proof.negative===11);
assert.deepEqual(proof.synthetic,{steps:6,bypass:4,restored:2});
assert(proof.box.tick===40&&proof.box.volume===5832&&proof.box.visited===188&&proof.box.live===328);
assert(proof.stockQ.masked40===proof.box.remaining-proof.box.live&&proof.stockQ.bypass===0);
assert.equal(proof.stockQ.trace,native.dash.comparison.trace);
for(const name of ['native','gameplay']){
  const fresh=get(name);fresh.candidate=profile.candidate;
  if(name==='native'){
    const d=fresh.dash;d.solverBypassTicks=[];
    for(const x of [d.candidate,d.windows.action.candidate,d.windows.afterTrigger.candidate]){
      assert.equal(x.solverBypass,1);x.solverBypass=0;
    }
  }
  const signature=createHash('sha256').update(JSON.stringify(fresh)).digest('hex');
  assert.equal(signature,merged.matched58[name+'.json']);
}
assert(merged.safety.normal===15&&merged.safety.retained===61&&merged.safety.identicalOutcomes);
matchup(merged.short.comparison);
assert.deepEqual(merged.short.order,['original','on','on','original']);
const {baseline,combined}=merged.short;
assert(baseline.at136===7784&&combined.at136===106&&combined.at279===106);
assert(baseline.updatesWithRegistration===72&&combined.updatesWithRegistration===12);
for(const v of [baseline,combined]){
  assert(v.pooled.n===150&&v.runs.every(r=>r.n===75));
  for(const k of ['stepMs','solveMs','simMs','rebuildMs']){
    assert(v.pooled[k].p50<=v.pooled[k].p95&&v.pooled[k].p95<=v.pooled[k].max);
    assert(Math.abs(v.pooled[k].mean-(v.runs[0][k].mean+v.runs[1][k].mean)/2)<.000002);
  }
}
for(const xs of combined.focus){
  assert.deepEqual(xs.map(s=>s.active),[1181,1181,1415,1880,2119,2119]);
  assert.deepEqual(xs.map(s=>s.masked),[6189,5600,4998,4998,4670,4670]);
}
console.log(JSON.stringify({files:Object.keys(expected).length,dash:dash.comparison.ticks,spawn:spawn.comparison.ticks,
  geometryChecks:o.compared,solverChecks:proof.checks,faults:safety.faults.length,doorFallback:spawn.candidate.firstFallback.tick,
  checked:'Public hashes and receipt invariants only. No live host replay.'}));
