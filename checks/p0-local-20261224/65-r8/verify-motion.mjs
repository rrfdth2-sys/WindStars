// Recompute the two fixed-step comparisons and validate offline Q2 telemetry.
// No device-time thresholds. A matching prefix is descriptive, not a causal test.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const here=fileURLToPath(new URL('.',import.meta.url));
const load=p=>JSON.parse(readFileSync(p));
const get=k=>load(resolve(here,k+'.json'));
const sha=p=>createHash('sha256').update(readFileSync(resolve(here,p))).digest('hex');
const proof=get('package-proof');
assert.equal(proof.tools['dash.mjs'],sha('dash.mjs'));
assert.equal(proof.build,get('web-coach').manifest.sha256);
const controls={
 '62':['8ae22b0bbce6292341ffaca78d46b478eeb32b9602977d749f7c7a987f7097a0','6f2223615d19f01edcb743856b0f5e839c0a575d4c82ff1b991b9e7346570707'],
 '65':[proof.launcherSHA,proof.build]
};
const host='https://appassets.androidplatform.net/index.html';
for(const [id,count,repeat] of [['motion',408,1181],['return',528,2119]]){
 const d=get(id),s=d.traces['65'];
 assert(d.same);
 assert.deepEqual(s,d.traces['62']);
 assert(s.ticks===s.guardedSteps&&s.ticks===count&&s.noWarp);
 for(const h of [s.trace,s.stepSHA])assert.match(h,/^[0-9a-f]{64}$/);
 assert.deepEqual(s.firstThree.map(x=>x.active),[106,1181,2119,106,1181,repeat]);
 assert(s.firstThree.every(x=>x.ground&&x.anim==='lunge'));
 assert(s.last.walk.ground&&s.last.walk.metres>1.5);
 const air=s.last.flight;
 assert(!air.ground&&air.anim==='flight'&&air.metres>3.2&&air.rise>3.4);
 assert.equal(s.last.first.metres,2.830879);
 if(id==='return'){
  assert.equal(s.last.repeat.metres,2.831413);
  assert.equal(s.offset,0.150352);
  assert.equal(s.height,-0.036829);
  assert.equal(s.yaw,-0.000467);
 }else assert.equal(s.last.repeat.metres,1.135658);
 console.log('MATCH fixed steps per version',id,count);
}
const direct=get('direct'),g=direct.gl;
assert.deepEqual([direct.launcher,direct.web],controls['65']);
assert(direct.entry===host&&direct.backend==='native'&&direct.style==='prefix'&&direct.quality===1);
assert(direct.terrain&&direct.khr===false&&direct.warm===false&&direct.queue===null&&direct.moves.length===3);
assert(direct.guards.checked&&direct.guards.errors===0&&direct.guards.closed&&direct.guards.offline);
assert.deepEqual(direct.guards.pins,[true,true]);
assert.deepEqual([g.links,g.programLogs,g.shaderLogs,g.linkChecks,g.failed,g.polls,g.prelinks],[131,131,262,131,0,0,0]);
console.log('PASS native fallback and log checks');
const pick=r=>[r.i,r.programs,r.added,r.active,r.sim,r.rapier,r.render,r.nextRAF];
const sum=(arr,k)=>arr.reduce((a,r)=>a+r[k],0);
function check(d,short=false){
 assert(['62','65'].includes(d.version));
 assert.deepEqual([d.launcher,d.web],controls[d.version]);
 assert.equal(d.entry,host);
 assert.equal(d.smoke,short);
 assert.deepEqual(d.errors,[]);
 assert.deepEqual(d.size,short?[640,360]:[1280,720]);
 assert.deepEqual([d.dpr,d.quality,d.sun,d.weather,d.forge,d.regions,d.bones,d.clips,d.services,d.schema,d.pins],[1,2,10.35,0,52211,10,65,28,3,2,2]);
 assert(d.terrain&&d.closed&&d.offline&&d.legacyAbsent&&d.fallback===false);
 assert(typeof d.khr==='boolean'&&typeof d.warm==='boolean');
 if(!d.khr||d.version==='62')assert(!d.warm&&d.queue===null);
 if(short)assert(d.version==='65'&&d.khr&&d.warm&&d.queue.state==='complete'&&d.queue.links===28&&d.queue.ready===28);
 else assert(d.walkBack===true&&Number.isFinite(d.repeatHeight));
 const order=short?['idle','first','recover','repeat','after','settle','walk','release','toggle','flight','flightRelease']:
   ['idle','first','recover','back','align','rest','repeat','after'];
 assert.deepEqual(d.segments.map(s=>s.label),order);
 const groups={};
 let cursor=0;
 for(const s of d.segments){
  const rr=groups[s.label]=d.rows.slice(cursor,cursor+s.frames);
  assert(rr.length>0&&rr.length===s.frames&&rr.every((x,i)=>x.label===s.label&&x.i===i+1));
  assert.equal(sum(rr,'steps'),s.steps);
  if(cursor)assert.equal(s.initialActive,d.rows[cursor-1].active);
  assert.deepEqual([s.endActive,s.metres,s.rise,s.ground],[rr.at(-1).active,rr.at(-1).metres,rr.at(-1).rise,rr.at(-1).ground]);
  cursor+=s.frames;
 }
 assert.equal(cursor,d.rows.length);
 for(const [i,r] of d.rows.entries()){
  if(i){
   const prev=d.rows[i-1];
   assert(r.serial===prev.serial+1&&r.owner===prev.owner+r.steps&&r.added===r.programs-prev.programs);
  }
  assert.equal(r.nextRAF,d.rows[i+1]?.prevRAF??null);
  assert(r.prevRAF>0&&r.draw>0&&r.tri>0&&r.active<7784&&r.steps>=0);
  assert.equal(r.scan,232*r.steps);
  assert.equal(r.reused,1182*r.steps);
 }
 const repeatIndex=order.indexOf('repeat');
 assert.equal(d.betweenSteps,sum(d.segments.slice(1,repeatIndex),'steps'));
 assert(d.betweenSteps>=96&&d.segments[repeatIndex].initialActive===106&&d.segments[1].initialActive===106);
 const summary=['first','repeat'].map(label=>{
  const rr=groups[label];
  assert(rr.length===(short?8:20)&&rr.some(r=>r.anim==='lunge'||r.action==='lunge')&&rr.at(-1).metres>.5);
  return {label,third:pick(rr[2]),maxRender:pick(rr.reduce((a,b)=>a.render>=b.render?a:b)),
   maxGap:Math.max(...rr.map(r=>r.nextRAF)),peakActive:Math.max(...rr.map(r=>r.active)),programDelta:sum(rr,'added')};
 });
 assert.deepEqual(d.summaryColumns,['frame','programs','added','active','sim','rapier','render','nextRAF']);
 assert.deepEqual(d.summary,summary);
 const prefix=rr=>rr.slice(0,3).map(r=>[r.steps,r.active,r.ground,r.anim]);
 const first=prefix(groups.first),repeat=prefix(groups.repeat);
 const samePrefix=JSON.stringify(first)===JSON.stringify(repeat);
 if(short){
  assert.equal(cursor,55);assert.equal(sum(d.rows,'steps'),330);
  assert(groups.walk.at(-1).ground&&groups.walk.at(-1).metres===1.542);
  const f=groups.flight.at(-1);
  assert(!f.ground&&f.anim==='flight'&&f.metres===3.205&&f.rise===3.484);
  assert(!samePrefix);
 }else{
  assert.deepEqual(d.compare.firstStates,first);
  assert.deepEqual(d.compare.repeatStates,repeat);
  assert.equal(d.compare.samePrefix,samePrefix);
  assert.equal(d.compare.thirdDeltaMetres,+Math.abs(groups.first[2].metres-groups.repeat[2].metres).toFixed(3));
 }
 return {version:d.version,short,frames:cursor,steps:sum(d.rows,'steps'),khr:d.khr,warm:d.warm,
  queue:d.queue?.state??null,repeatOffset:d.repeatOffset,samePrefix,third:summary.map(x=>x.third)};
}
console.log(JSON.stringify(check(get('motion-65'),true)));
const reference=get('q2-launch');
assert.equal(sha('q2-launch.json'),'d51bad9c02037586db86f2cb68126938270b495603f6cd4077e59dd8bb4e2320');
assert.equal(createHash('sha256').update(JSON.stringify(reference,null,1)+'\n').digest('hex'),
 '74f2e05a1c592067134b2c0b51378df91f3e4b9e057e1c79d93bcdafe52b290e');
const summary=check(reference);
assert.deepEqual([summary.frames,summary.steps,summary.khr,summary.warm,summary.samePrefix,summary.repeatOffset],[70,420,false,false,true,.165]);
assert.deepEqual(summary.third.map(r=>r.slice(1,4)),[[113,3,2119],[113,0,2119]]);
console.log(JSON.stringify(summary));
for(const name of process.argv.slice(2))console.log(JSON.stringify(check(load(resolve(name)))));
