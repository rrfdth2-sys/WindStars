// Compare two runs of the same R8 entry suite with one presentation patch changed.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const [mode,first,second]=process.argv.slice(2);
assert(['feedback','trace'].includes(mode) && first && second,
  'usage: node compare-entry.mjs feedback|trace before.json after.json');
const [a,b]=[first,second].map(p=>JSON.parse(readFileSync(p,'utf8')));
const hex=(s)=>assert.match(s,/^[a-f0-9]{64}$/);
const feedback=mode==='feedback';
const hz=[10,20,30,60,120,'mixed'];
const scripts=['slash','charge','cancel','aerial','dive','ground'];
// The initial feedback comparison had six scripts. Later runs cover both drive branches.
assert([48,54].includes(a.total));
if(a.total===54)scripts.splice(5,0,'drive');
const series=scripts.length*hz.length;
for(const s of [a,b]){
  assert.equal(s.suite,'entry');
  assert.equal(s.webManifest,'72eaf861ab7037f0e7b4f7d47fc77b2d1f3f3343cebc7b6fa0c3bdb29be5e98d');
  assert.equal(s.model,'c2b450c4da6da32c73ddd0527d7e95f69133e4d8b05be9b4452778aa74aa4588');
  for(const k of ['sourceTree','entry','game','physics','tests'])hex(s[k]);
  assert.equal(s.webFiles,95);
  assert.equal(s.rig.bones,65);
  assert.equal(s.rig.clips,28);
  assert.equal(s.cases.length,series+12);
  assert.equal(s.total,series+12);
  assert.equal(new Set(s.cases.map(c=>c.name)).size,series+12);
  assert.equal(s.pass,s.cases.filter(c=>c.ok===true).length);
  assert.equal(s.state,s.pass===s.total?'PASS_NATIVE':'HOLD');
}
for(const k of ['tests','game','physics','rig','versions','node','sourceFiles'])assert.deepEqual(a[k],b[k],k);
assert.notEqual(a.sourceTree,b.sourceTree);
if(feedback)assert.notEqual(a.entry,b.entry);
else assert.equal(a.entry,b.entry);
assert.equal(a.pass,feedback?series-3:series+12);
assert.equal(b.pass,series+12);
const count=()=>({calls:0,matrixProducts:0,worldRefresh:0});
const work=[count(),count()];
const fixed=[],notes=[];
let ticks=0,frames=0,sampledMismatch=0;
for(const [i,x] of a.cases.entries()){
  const y=b.cases[i];
  assert.equal(x.name,y.name);
  assert.equal(y.ok,true);
  assert.equal(y.failure,undefined);
  if(!x.ok)fixed.push(x.name);
  const r=structuredClone(x.result);
  if(i<series){
    assert.equal(r.hz,hz[Math.floor(i/scripts.length)]);
    assert.equal(r.name,scripts[i%scripts.length]);
    assert.equal(x.name,r.name+' / '+r.hz+' Hz entry');
    hex(r.path);
    hex(r.ribbonDigest);
    assert(r.ticks>0 && r.frames>0 && Array.isArray(r.impacts));
    ticks+=r.ticks;
    frames+=r.frames;
    if(feedback){
      for(const [tick,tier,n] of r.lightMismatch){
        assert((tick===60 && tier===2 && n===12) || (tick===99 && tier===3 && n===24));
        sampledMismatch++;
      }
      assert.equal(x.ok,!r.lightMismatch.length);
      r.lightMismatch=[];
    }
    for(const [j,c] of [x,y].entries()){
      for(const k of Object.keys(work[j])){
        const n=c.trailWork[k];
        assert(Number.isSafeInteger(n) && n>=0);
        work[j][k]+=n;
      }
      assert.equal(c.trailWork.calls,r.frames);
    }
    if(feedback)assert.deepEqual(x.trailWork,y.trailWork);
    else for(const k of ['matrixProducts','worldRefresh'])assert(y.trailWork[k]<=x.trailWork[k]);
  }else if(feedback && [3,5].includes(i-series)){
    const [tick,level]=i===series+3?[60,2]:[99,3];
    assert.equal(r.steps,tick);
    assert.equal(r.actual,level);
    assert.equal(r.meter,level);
    assert.equal(r.particles,(level-1)*12);
    notes.push({tick,level,from:r.particles,to:y.result.particles});
    r.particles=level*12;
  }else if(feedback && i===series+6){
    assert.equal(r.glowing,true);
    assert.equal(r.steps,0);
    r.glowing=false;
  }else if(feedback && i===series+10){
    assert.equal(x.ok,false);
    assert.equal(x.failure,'effect remained after control release while paused');
  }
  assert.deepEqual(r,y.result,x.name);
  if(!feedback) {
    const strip=({trailWork,...v})=>v;
    assert.deepEqual(strip(x),strip(y));
  }
}
if(!feedback){
  for(const k of ['matrixProducts','worldRefresh'])assert(work[1][k]<work[0][k]);
}else{
  assert.equal(notes.length,2);
  assert.equal(sampledMismatch,18);
}
console.log(JSON.stringify({mode,scope:'Native entry bodies. No GPU or frame-time measurement.',
  before:a.sourceTree,after:b.sourceTree,tests:a.tests,pass:[a.pass,b.pass],fixed,notes,sampledMismatch,
  series,ticks,frames,samePaths:true,sameImpacts:true,sameRibbonDigests:true,traceBlade:work},null,2));
