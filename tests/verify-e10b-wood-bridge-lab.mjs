import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const policy = Object.freeze({
  purpose: 'development-fixture-only',
  assetId: 'facadegaikan:bridging:bridging-woodbridge',
  assetSha: '321827b850b65401397b98594eaf196c8495df224cb471e93c8c5335aa246203',
  receiptSha: 'cfc41c4a05e3a1eec56932b2e6e1380b1b2d0c33e66ed645af1225bb92070ec8',
  sourceStatus: 'HOLD_SOURCE_DECK',
  production: false
});
const raw = gunzipSync(readFileSync(new URL('../checks/e10b/bridging/wood-bridge-visible-deck-proof.json.gz',import.meta.url)));
assert.equal(sha(raw),policy.receiptSha,'exact physical receipt digest');
const report = JSON.parse(raw);
const lanes = [-.62,-.4,0,.4,.62];
function validate(candidate,r) {
  assert.deepEqual(candidate,policy,'pinned lab contract; no production promotion');
  assert.equal(r.hash,policy.assetSha);
  assert.equal(r.variant,'visible-deck');
  assert.equal(r.status,'LAB_WALK_PASS');
  assert.deepEqual([r.anchor.x,r.anchor.z,r.anchor.yaw],[-8,120.25,Math.PI/2]);
  assert.ok(Number.isFinite(r.anchor.basis));
  assert.deepEqual(r.pierStations.map(p=>p.v),[-2.75,0,2.75]);
  assert.ok(r.pierStations.every(p=>Number.isFinite(p.footing)&&Number.isFinite(p.soffit)&&p.footing<p.soffit));
  assert.ok(r.sills.length>=2&&r.sills.every(s=>Number.isFinite(s.v)&&s.top>s.bottom));
  for(const role of ['grounded-pier','grounded-sill','rail']) assert.ok(r.visibleSupport.includes(role),role);
  assert.equal(r.joined.length,10);
  assert.equal(r.negative.length,10);
  assert.ok(r.joined.every(s=>s.missing===0&&s.physicalMissing===0));
  assert.ok(r.negative.every(s=>s.missing>=15));
  const expected=lanes.flatMap(u=>[true,false].map(d=>JSON.stringify([u,d,false])));
  for(const u of [-.62,.62])for(const d of [true,false])expected.push(JSON.stringify([u,d,true]));
  assert.deepEqual(r.traversals.map(t=>JSON.stringify([t.u,t.towardPositive,t.diag])).sort(),expected.sort());
  assert.ok(r.traversals.every(t=>t.started&&t.reached&&t.landed&&t.air===0&&t.climb===0&&
    (t.diag?t.maxOffset<=.8&&t.diagonalFrames>=12&&t.railContacts>=1:t.maxLane<.18)));
}

validate(policy,report);
const negatives=[
  (p,r)=>p.production=true,
  (p,r)=>p.assetSha='changed',
  (p,r)=>r.anchor.yaw=0,
  (p,r)=>r.pierStations.pop(),
  (p,r)=>r.visibleSupport=r.visibleSupport.filter(x=>x!=='rail'),
  (p,r)=>r.joined[0].physicalMissing=1,
  (p,r)=>r.negative[0].missing=14,
  (p,r)=>r.traversals.find(x=>x.diag).railContacts=0,
  (p,r)=>r.traversals[0].air=1
];
for(const alter of negatives){
  const copy=structuredClone(report), mutable={...policy};
  alter(mutable,copy);
  assert.throws(()=>validate(mutable,copy));
}
assert.ok(process.argv.length===2||(process.argv.length===4&&process.argv[2]==='--asset'),'use [--asset <adapted GLB>]');
if(process.argv.length===4)assert.equal(sha(readFileSync(process.argv[3])),policy.assetSha);
console.log(JSON.stringify({status:'LAB_RECEIPT_VALIDATED',...policy,traversals:14,negativeMutations:negatives.length,verifiedAssetBytes:process.argv.length===4}));
