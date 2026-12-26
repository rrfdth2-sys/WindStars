import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read} from 'node:fs';
import {compare, order} from './stats.mjs';
const file=name=>read(new URL(name,import.meta.url),'utf8');
const json=name=>JSON.parse(file(name+'.json'));
const {on,off,stage}=json('build');
assert.equal(createHash('sha256').update(file('empty-on-69.patch')).digest('hex'),on.patch);
assert(on.patch===off.patch&&on.on77&&!off.on77&&off.completeRollback&&off.sameWebBytesByName===100);
for(const b of [on,off]) assert(b.sameFixed===70&&b.unchangedInputs&&b.typecheck&&b.forwardAndInverse&&b.sourceCount===849&&!b.on72);
assert(stage.build===on.manifest.sha256&&stage.release==='HOLD');
for(const name of ['matched','native','web']){
 const web=name==='web',full=name==='native',x=json(name);
 const rows=file(name+'.csv').trimEnd().split('\n').map(line=>line.split(',').map(Number));
 const begin=web?2:full?687:25;
 assert.equal(rows.length,web?20:full?691:132);
 rows.forEach((row,i)=>assert(row.length===29&&row[0]===begin+i&&row.every(n=>Number.isSafeInteger(n)&&n>=0)));
 const src=web?x.traces:x.stats;
 assert.deepEqual(src.map(k=>k.id),order);
 assert.equal(new Set(src.map(k=>k.state)).size,1);
 assert(src.every(k=>k.legacy===8));
 const start=full?699:37;
 const ranges=web?{running:[2,21],withWake:[3,13]}:{motion:[start,start+63],withWake:[start,start+64],recall:[begin,rows.at(-1)[0]],...(full?{steady:[717,1346]}:{})};
 for(const [key,[lo,hi]] of Object.entries(ranges))assert.deepEqual(compare(rows,lo,hi,web),x[key]);
 for(const [i,k] of src.entries()){
  const b=i===1||i===2;
  const wake=x.withWake.perRun[i];
  assert.equal(wake.solves,web?66:65);assert.equal(wake.trees,wake.solves-(b?61:0));
  if(web){assert(k.trusted&&k.frames>=22&&k.assets===88&&k.quality===0&&k.build===(b?on:off).manifest.sha256);continue}
  assert(k.minActive===106&&k.maxActive===106&&k.steps===k.solves&&k.remoteSteps===(b?64:0));
  assert(k.postWake===src[0].postWake&&k.pose===src[b?1:0].pose);
  assert.equal(wake.poseWrites,b?8:260);
  const moving=x.motion.perRun[i];
  assert(moving.solves===64&&moving.poseWrites===(b?0:256)&&moving.trees===(b?3:64));
  if(b)assert(k.changes[0][0]===start&&k.changes[1][0]===start+64);
 }
 if(full){
  assert(x.contacts.penetrations===0&&x.contacts.checks===3776&&x.guard.tick===1645&&x.guard.active===7784);
  for(const a of x.rider)assert(a.steps===192&&a.solves===192&&a.trees===192&&a.lock&&a.min===7784);
 }
 console.log(name,'OK');
}
const tests=json('safety');
for(const prefix of ['point','hazard'])for(const key of ['matrices','owners','occupation','result'])assert.deepEqual(tests[prefix+'A'][key],tests[prefix+'B'][key]);
for(const [key,x] of Object.entries(tests))if(key.endsWith('B')){
 assert(x.wake===x.last+1&&x.rehits===2&&x.wakeM<1e-5&&x.minPlayerM>12);
 assert.equal(x.wake,key==='pointB'?101:71);
}
const p=tests.pointB;assert(p.throwRefused&&p.nodes===95&&p.frames===389&&p.firstEast-p.wake===34);
for(const k of ['hazardA','hazardB','stopB','pinB'])assert(tests[k].delta===0&&tests[k].grant===0&&tests[k].hold);
console.log('safety, rollback OK / HOLD R8-69');
