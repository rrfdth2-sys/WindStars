// Compare paired reports generated with the exact same runner and input suite.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const sizes = { transfer: 32, sole: 11, transitions: 48 };
const paths = { transfer: 28, sole: 11, transitions: 48 };
export function compare(a, b) {
  const kind = a.suite;
  assert(Object.hasOwn(sizes, kind));
  for (const k of ['suite','model','webManifest','webFiles','tests','node','versions','rig','game','entry','physics']) {
    assert(Object.hasOwn(a,k) && Object.hasOwn(b,k));
    assert.deepEqual(a[k],b[k],k);
  }
  assert.notEqual(a.sourceTree, b.sourceTree, 'expected two distinct builds');
  for (const t of [a,b]) {
    assert.equal(t.cases.length, sizes[kind]);
    assert.equal(t.total,t.cases.length);
    assert.equal(new Set(t.cases.map((c)=>c.name)).size, t.total);
    assert.equal(t.pass,t.cases.filter(c=>c.ok===true).length);
    assert.equal(t.state,t.pass===t.total?'PASS_NATIVE':'HOLD');
  }
  assert.equal(b.state,'PASS_NATIVE');
  if (kind==='sole') assert.deepEqual(a.sampling,b.sampling);
  const pairs = [];
  for (const [j,x] of a.cases.entries()) {
    const y = b.cases[j];
    assert.equal(x.name,y.name);
    const old = x.result, next = y.result;
    if (kind==='transfer' && j<4) {
      assert(x.name.startsWith('idle after warp / ') && x.ok && y.ok);
      continue;
    }
    assert.match(old.path,/^[a-f0-9]{64}$/);
    assert.equal(next.path,old.path,x.name);
    for (const k of ['unsupported','loss','frames','steps','hz','poses','names']) assert.deepEqual(old[k],next[k],k);
    pairs.push({name:x.name,old,next});
  }
  assert.equal(pairs.length,paths[kind]);
  const metric = (rows,k) => {
    const at = (r,part) => {
      const v = k.split('.').reduce((o,key)=>o[key],r[part]);
      assert(Number.isFinite(v) && v >= 0, k);
      return v;
    };
    const peaks = ['old','next'].map(part=>Math.max(...rows.map(r=>at(r,part))));
    const changes = rows.map(r=>({name:r.name, deltaM:+(at(r,'next')-at(r,'old')).toFixed(6)}));
    return {peakBefore:peaks[0],peakAfter:peaks[1],largerByMoreThan1mm:changes.filter(d=>d.deltaM>.001)};
  };
  const sets = kind==='transitions' ? [60,30,20,10] : [60];
  const metrics = {};
  const keys = {
    transfer:['startM','stopM','contactM','afterStopM'],
    sole:['slide.mean','slide.max','ankle.mean'],
    transitions:['startM','stopM','stopYM','stop3dM','settledM'],
  }[kind];
  for (const hz of sets) {
    const rows=pairs.filter(q=>(q.old.hz??60)===hz);
    if(kind==='transitions') assert.equal(rows.length,12);
    metrics[hz] = Object.fromEntries(keys.map(k=>[k,metric(rows,k)]));
  }
  if (kind==='transfer') {
    for (const k of ['startM','stopM','contactM']) {
      const m = metrics[60][k];
      assert(m.peakAfter < m.peakBefore, k);
    }
  }
  return { suite:kind, total:a.total, passBefore:a.pass, passAfter:b.pass,
    equalPhysicsDigests:pairs.length, metrics };
}
assert.equal(process.argv.length,4,'usage: node compare-foot.mjs before.json after.json');
const [a,b]=process.argv.slice(2).map(p=>JSON.parse(readFileSync(p,'utf8')));
console.log(JSON.stringify(compare(a,b),null,2));
