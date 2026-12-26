// Only mutate in-memory copies of observations. The game and the source records stay untouched.
import {readFileSync as read} from 'node:fs';
import assert from 'node:assert/strict';
import {check} from './verify.mjs';
const open=d=>d.stages.open[0]-d.frames[0][d.headers.indexOf('serial')];
const field=(d,key,v)=>{d.frames[open(d)][d.headers.indexOf(key)]=v};
const tests=[
 ['software GPU',d=>d.config.pre.engine='software'],
 ['resolution',d=>d.config.post.size=[960,540]],
 ['quality',d=>d.config.pre.quality=0],
 ['manifest',d=>d.config.web='other'],
 ['input',d=>d.config.fixtureMatch=false],
 ['old values',d=>d.config.post.legacy=7],
 ['untrusted click',d=>d.clicks[1].clickTrusted=false],
 ['early readiness',d=>d.clicks[1].enabledAt=0],
 ['frame gap',d=>d.frames.splice(open(d),1)],
 ['solver call',d=>field(d,'solverCalls',-1)],
 ['active Forge',d=>field(d,'active',7784)],
 ['first frame CPU',d=>d.clicks[1].nextCPU+=1],
 ['plate refusal',d=>{const s=d.milestones.find(x=>x[0]==='plate-refused')[1];d.frames.find(a=>a[d.headers.indexOf('serial')]===s)[d.headers.indexOf('blocked')]=1}],
 ['pinned',d=>d.states[d.frames[open(d)][0]][d.fields.indexOf('pins')]=false],
 ['dispatch',d=>d.keyboard=d.keyboard.filter(e=>e[1]!=='KeyQ')],
 ['gate at departure',d=>{const s=d.clicks.at(-1).nextSerial;d.frames.find(a=>a[d.headers.indexOf('serial')]===s)[d.headers.indexOf('active')]=106},'trip']
];
for(const [name,alter,tag='b1'] of tests){
 const d=JSON.parse(read('raw/'+tag+'.json'));
 check(d);
 const altered=structuredClone(d);alter(altered);
 assert.throws(()=>check(altered),assert.AssertionError,name);
 check(d);
 console.log('REJECT / RESTORE',name);
}
