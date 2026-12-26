import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const file=n=>read(new URL(n,import.meta.url),'utf8');
const sha=createHash('sha256').update(file('p0-warm59.ts')).digest('hex');
const rows=process.argv.length===4?process.argv.slice(2).map(x=>JSON.parse(read(x,'utf8'))):JSON.parse(file('warm.json'));
const [base,trial]=rows;
const summary=(q,scope,key)=>q.turn.filter(r=>r.name.startsWith(scope+'/')).reduce((n,r)=>n+r[key],0);
assert.equal(base.mode,'base');assert.equal(trial.mode,'warm');
assert.deepEqual(base.state,trial.state);assert.deepEqual(base.owners,trial.owners);
for(const q of rows){
 assert.equal(q.overlay,sha);assert.deepEqual(q.errors,[]);
 assert.equal(q.source,'83ab8ce0e2baeba8e9354da1c91fc58e047a38ee39cafa93eb9aee9488ba7061');
 assert.equal(q.web,'115666963551236a7ffcf549cc7da03f54802e892ca47fbf45fcd213817fca9a');
 assert.equal(q.state.q,1);assert.equal(q.state.steps,12);assert.equal(q.state.hour,'10:21');
 assert.equal(summary(q,'first','logs'),26);assert.equal(summary(q,'first','getShaderInfoLog'),52);
 assert.equal(summary(q,'repeat','logs'),0);
 assert.equal(summary(q,'still','logs'),0);
 for(const k of ['still','turn'])for(const i of [0,2])assert.equal(q.diff[k][i].changed,0);
 assert.equal(q.hashes.first[0],q.hashes.repeat[0]);assert.equal(q.hashes.first[2],q.hashes.repeat[2]);
 for(const stage of ['still','ready','first','repeat']){
   console.log(q.mode,stage,...['draws','tris','linkProgram','logs','getShaderInfoLog','logMs','instrumentedMs'].map(k=>+summary(q,stage,k).toFixed(2)));
 }
}
assert.deepEqual(base.compile,[]);assert.equal(trial.compile.length,2);
for(const p of trial.compile){assert.equal(p.logs,0);assert.equal(p.programs,12);assert.equal(p.materials,12)}
assert.equal(summary(base,'first','linkProgram'),26);assert.equal(summary(trial,'first','linkProgram'),2);
assert.equal(summary(base,'still','linkProgram'),0);assert.equal(summary(trial,'still','linkProgram'),24);
for(const row of base.turn){
 const b=trial.turn.find(x=>x.name===row.name);
 const varyingMirror=/^(still|ready)\/mirror$/.test(row.name);
 for(const key of ['logs','getShaderInfoLog','uploadBytes'])assert.equal(row[key],b[key]);
 if(varyingMirror){
   console.log('Independent process startup mirror delta',row.name,b.draws-row.draws,b.tris-row.tris);
 }else for(const key of ['draws','tris'])assert.equal(row[key],b[key]);
}
console.log('First vs repeat RGBA changed pixels in main, mirror, shadow',base.diff.turn,trial.diff.turn);
console.log('Between processes, matching first-turn hashes',base.hashes.first.map((v,i)=>v===trial.hashes.first[i]));
console.log('Verified earlier link dispatch and preserved diagnostic counts. Hardware NOT RUN.');
