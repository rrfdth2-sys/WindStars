// Verify the two native reports, including all hold and control cases.
// The process status says whether the comparison is consistent. The report
// retains the original terrain HOLD and never claims browser coverage.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const args=process.argv.slice(2);
assert.equal(args.length,2,'usage: node compare-release.mjs before.json after.json');
const [before,after]=args.map(p=>JSON.parse(readFileSync(p,'utf8')));
const fixed=[],unchanged=[],holds=[];
const pairs=new Map([[0,8],[1,8],[2,8],[3,9],[4,10],[5,11],[12,8],[13,8],[22,24],[23,24]]);
for(const r of [before,after]){
  assert.equal(r.model,'c2b450c4da6da32c73ddd0527d7e95f69133e4d8b05be9b4452778aa74aa4588');
  assert.equal(r.rig.bones,65); assert.equal(r.rig.clips,28);
  assert.equal(r.total,25); assert.equal(r.cases.length,25);
  assert.equal(new Set(r.cases.map(c=>c.name)).size,25);
  assert.equal(r.pass,r.cases.filter(c=>c.ok===true).length);
  assert.equal(r.state,r.pass===r.total?'PASS_NATIVE':'HOLD');
  for(const k of ['game','entry','otherSources','tests','controls','physics'])assert.match(r[k],/^[a-f0-9]{64}$/);
  for(const c of r.cases){
    if(c.result?.log)assert.equal(c.result.lost,c.result.log.reduce((n,h)=>n+h.damage,0));
  }
}
const common=({cases,game,pass,state,...same})=>same;
assert.deepEqual(common(before),common(after));
assert.notEqual(before.game,after.game);
for(const [i,c] of after.cases.entries()){
  const old=before.cases[i];
  assert.equal(old.name,c.name);
  if(!pairs.has(i)){
    assert.deepEqual(c,old);
    if(i===20){
      assert(c.name.startsWith('original terrain'));
      if(!c.ok){
        assert.equal(c.failure,'initial 38-step walk below 0.5 m');
        assert(c.restM<.01 && c.resumedM>.5);
        holds.push(c);
        continue;
      }
    }
    assert.equal(c.ok,true);
    unchanged.push(c.name);
    continue;
  }
  const control=before.cases[pairs.get(i)];
  assert.equal(old.ok,false);
  assert.equal(old.preserved,false);
  assert.equal(c.ok,true);
  assert.equal(c.preserved,true);
  assert.deepEqual(c.saved,old.saved);
  assert(control.ok && control.name.startsWith('control /'));
  assert.deepEqual(c.result,control.result);
  assert(old.result.lost<c.result.lost);
  fixed.push({name:c.name,reference:control.name,damage:[old.result.lost,c.result.lost],
    ticks:c.result.log.map(h=>h.tick)});
}
assert.equal(fixed.length,10);
console.log(JSON.stringify({
  scope:after.scope,profile:after.profile,tests:after.tests,game:[before.game,after.game],
  pass:[before.pass,after.pass],total:after.total,state:after.state,
  confirmedReleases:fixed.length,controlResultsIdentical:unchanged.length,
  unmodifiedHolds:holds,fixed,unchanged
},null,2));
