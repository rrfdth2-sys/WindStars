// No GPU, private assets or dependencies required to check the public evidence.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8');
const sha=f=>createHash('sha256').update(read(f)).digest('hex');
const json=f=>JSON.parse(read(f));
const s=process.argv[2]?JSON.parse(readFileSync(process.argv[2],'utf8')):json('same-frame.json');
const c=json('cold.json'),guards=json('guards.json'),poses=json('poses.json');
assert.equal(s.source,'83ab8ce0e2baeba8e9354da1c91fc58e047a38ee39cafa93eb9aee9488ba7061');
assert.equal(s.web,'115666963551236a7ffcf549cc7da03f54802e892ca47fbf45fcd213817fca9a');
assert.equal(s.module,sha('p0-terrain59.ts'));assert.equal(s.structure,sha('p0-return59.ts'));
assert.equal(guards.module,s.module);assert.equal(guards.structure,s.structure);
assert.equal(guards.cases,144);assert(guards.restore&&guards.skipped>0&&guards.results.length===55);
assert.deepEqual(s.errors,[]);assert.equal(s.depth,24);assert.equal(s.originals,438);assert.equal(s.lanes,30);
assert.deepEqual(s.positions.map(p=>p.name),poses.map(p=>p.name));
assert.deepEqual(s.state.view,[1280,720]);assert.equal(s.state.q,1);assert.equal(s.state.hour,'10:21');
assert.equal(s.state.steps,12);assert.equal(s.state.active,106);
assert.deepEqual(s.state.guards,[true,true]);assert(!s.state.adaptive&&!s.state.original);
const passes=['main','mirror','shadow'];
let skipped=0,passed=0,mirrorCount=0,mirrorDelta=0,maxChannel=0,stable=0;
for(const p of s.positions){
 const {base:b,trial:t,repeated:r,checked:q,px}=p;
 assert.deepEqual(t,r);assert.equal(b.programs,t.programs);assert(t.calls<b.calls);
 for(const k of ['calls','tris'])for(const o of [b,t])assert.equal(o[k],passes.reduce((n,f)=>n+o[f][k],0));
 for(const f of passes){
   assert.equal(b[f].faces,t[f].faces);assert.equal(q[f].lost,0);
   assert.equal(q[f].kept+q[f].omitted,b[f].forge);
   assert.equal(b[f].calls-t[f].calls,b[f].forge-t[f].forge+b[f].structures-t[f].structures);
   assert.equal(b[f].tris-t[f].tris,12*(b[f].parts-t[f].parts));
   if(f!=='main'){assert.equal(q[f].omitted,0);assert.equal(b[f].tris,t[f].tris)}
 }
 assert.deepEqual(b.shadow,t.shadow);assert(b.shadow.calls>0);
 for(const f of ['main','shadow']){
   assert.equal(px[f].count,f==='main'?1280*720:1024*1024);
   assert.equal(px[f].base,px[f].trial);assert(px[f].colors>100);
   for(const k of ['aa','ab','bb'])assert.deepEqual(px[f][k],{changed:0,largest:0});
 }
 assert.equal(!!px.mirror,!!b.mirror.calls);
 if(px.mirror){
   const m=px.mirror;assert.equal(m.count,512*320);assert(m.colors>100);mirrorCount++;
   mirrorDelta+=m.ab.changed;maxChannel=Math.max(maxChannel,m.ab.largest);stable+=m.stableChange;
 }
 if(['mineOpening','below'].includes(p.name))assert.equal(q.main.omitted,0);
 if(p.name==='below')assert(q.main.passed>0);
 if(p.name==='right')for(const f of ['main','mirror']){
   assert(q[f].batched>4000&&q[f].indices>100000);assert(t[f].structures<200);
 }
 skipped+=q.main.omitted;passed+=q.main.passed;
 console.log(p.name,b.calls,t.calls,b.tris,t.tris);
}
assert(skipped>0&&passed>0&&mirrorCount===5);
assert.equal(c.trial.source,s.source);assert.equal(c.trial.web,s.web);assert.deepEqual(c.trial.overlay,[s.module,s.structure]);
for(const group of [c.base,c.trial]){
 const first=group.turn.filter(x=>x.name.startsWith('first/'));
 assert.equal(first.length,3);
 for(const row of first){
   const repeat=group.turn.find(x=>x.name===row.name.replace('first/','repeat/'));
   assert.equal(row.draws,repeat.draws);assert.equal(row.tris,repeat.tris);
   assert.equal(repeat.linkProgram,0);assert.equal(repeat.uploadBytes,0);
 }
 const sum=k=>first.reduce((n,row)=>n+row[k],0);
 console.log('First turn',sum('draws'),sum('uploadBytes'),sum('linkProgram'));
}
console.log({skipped,passed,mirrorCount,mirrorDelta,maxChannel,stable});
console.log('Verified submission and main/shadow checks. Inspect reflection differences separately. Candidate hardware NOT RUN.');
