// Verify the captured production walk offline. This script never starts the game or writes a save.
import {readFileSync as read} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const load=k=>read(new URL(k,import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const a=JSON.parse(load('audit.json'));
const driver='117df8907a800a97a5cbba0723f27dba78026d0a00d903977fd400f615c9b65e';
assert.equal(sha(load('web.mjs')),driver);
assert.equal(a.candidateWeb,'9a43a5d74df3535466b55ed3c8d663097bfe1a7f68b3aedd538aaba24b545c10');
assert.equal(a.entry,'https://appassets.androidplatform.net/index.html');
const order='start foot align up berth platform choose arrived open aisle inside-refused window ready seated space-clear standing doorway plate plate-refused deck closed return-gate down world end'.split(' ');
const clicks='passenger deploy retract sit vista vista stand retract retract'.split(' ').map(k=>[k,true]);
const keys={foot:'W',align:'D',up:'W',berth:'A',platform:'W',aisle:'W',window:'D',doorway:'A',plate:'S',deck:'S','return-gate':'D',down:'S',world:'S'};
function check(r){
 assert.equal(r.driver,driver);assert.equal(r.web,a.candidateWeb);assert.equal(r.entry,a.entry);
 assert.equal(r.origin,'M02-48 isolated exterior V2');assert(r.fresh&&r.state==='PASS'&&!r.error);
 assert.deepEqual(r.errors,[]);assert(r.assets>0&&r.assets<=a.webFiles);
 assert.deepEqual(r.events.map(e=>e.name),order);
 const events=Object.fromEntries(r.events.map(e=>[e.name,e])),e=k=>events[k],s=r.stats;
 const first=e('start'),end=e('end'),world=e('world');
 assert(first.station&&first.offline&&first.cannotCall&&first.receiver&&first.hidden&&first.old===8&&!first.deck);
 assert(Math.abs(first.start[0]+12.8)<.2&&s.legacy===8);
 assert(s.frames>0&&s.steps===s.solves&&s.steps===world.tick-first.tick&&s.frames>=s.walkFrames&&s.walkFrames>0);
 assert(s.bad===0&&s.fallbacks===0&&s.minQuality===2&&s.peak>0&&s.airFrames===0&&s.climbFrames===0);
 assert.deepEqual(s.presses,clicks);assert.deepEqual(s.clicks,clicks);
 assert.deepEqual(end,{name:'end',state:'PASS',frames:s.frames,steps:s.steps,airFrames:0,climbFrames:0,errors:0});
 let last=-1,walkSteps=0;
 const located=r.events.slice(0,-1);
 assert.deepEqual(located.filter(v=>v.label).map(v=>v.label),Object.keys(keys));
 for(const v of located){
   assert(v.tick>last&&v.ground&&v.anim!=='climb'&&v.quality===2&&v.active>0&&v.active<7784&&v.fallback==='',v.name);
   if(keys[v.name]){
     const k=keys[v.name];
     assert(v.label===v.name&&v.steps>0&&v.steps<=v.tick-last&&v.error>=0&&v.error<.16,v.name);
     assert(v.pushes.length&&v.pushes.every(([key,n])=>key==='Key'+k&&Number.isInteger(n)&&n>0),v.name);
     assert(v.delta*('WD'.includes(k)?1:-1)>0,v.name);walkSteps+=v.steps;
   }
   last=v.tick;
   if(v.tick<e('arrived').tick){assert.equal(v.phase,'yard');continue}
   const deployed=v.tick>=e('open').tick&&v.tick<e('closed').tick;
   const seated=v.name==='seated'||v.name==='space-clear';
   const occupied=v.tick>=e('inside-refused').tick;
   assert(v.phase==='docked'&&v.speed===0&&v.brake==='brake'&&v.legs===1&&Math.abs(v.distance-18.73929)<.001,v.name);
   assert(v.door===deployed&&v.fixed===deployed&&v.queued===0,v.name);
   assert(v.seat===(seated?'seated':'walk')&&v.capsule===!seated,v.name);
   assert.equal(v.blocked,Number(occupied)+Number(v.tick>=e('plate-refused').tick),v.name);
 }
 for(const k of ['up','platform','choose','arrived','open','plate','plate-refused','deck','closed','return-gate'])assert(e(k).deck,k);
 for(const k of ['aisle','inside-refused','window','ready','standing','doorway'])assert(e(k).cabin&&!e(k).deck,k);
 assert(!e('down').deck&&!world.deck&&!world.cabin&&world.hidden&&world.error<.16);
 assert.equal(walkSteps,1074);
 return {walkSteps,frames:s.frames,walkFrames:s.walkFrames,steps:s.steps,solves:s.solves,trustedClicks:s.clicks.length};
}
if(process.argv[2]==='--redact'){
 const buf=read(process.argv[3]);
 assert.equal(sha(buf),'432bab6ccc231e315b3a0fbe7c1ca92793bd27f582d55bcc7337de3c1bf31b29');
 const r=JSON.parse(buf);check(r);
 delete r.events[0].yaw;
 console.log(JSON.stringify(r,null,2));
}else{
 const r=JSON.parse(load('web.json'));assert(!('yaw' in r.events[0]));
 const summary=check(r);
 // Exercise the reader on in-memory copies only. The captured report stays unchanged.
 const reject=[
  q=>q.events.splice(10,1),q=>q.stats.airFrames++,q=>q.stats.climbFrames++,q=>q.stats.fallbacks++,
  q=>q.stats.bad++,q=>q.stats.solves--,q=>q.stats.legacy--,q=>q.stats.minQuality--,q=>q.stats.clicks.push(['vista',false]),
  q=>q.events.find(e=>e.name==='plate-refused').fixed=false,q=>q.events.find(e=>e.name==='standing').capsule=false,
  q=>q.events.find(e=>e.name==='world').hidden=false
 ];
 for(const mutate of reject){const copy=structuredClone(r);mutate(copy);assert.throws(()=>check(copy),assert.AssertionError)}
 console.log('PASS production exterior V2 segment',summary,'rejected inconsistent copies',reject.length);
}
