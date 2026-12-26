// Validate actual, unmodified CMD results via the candidate's original Q2 checks.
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
const controls={
 '62':['8ae22b0bbce6292341ffaca78d46b478eeb32b9602977d749f7c7a987f7097a0','6f2223615d19f01edcb743856b0f5e839c0a575d4c82ff1b991b9e7346570707'],
 '65':['78b9ad4ab19c476942c7f3f77e6e0d4daf6fa5ff7978bb62a35db7ace4f185be','d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406']
};
const host='https://appassets.androidplatform.net/index.html';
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

const pair=[];
for(const version of ['62','65']){
 const d=get('dash'+version),s=check(d);
 assert.equal(d.version,version);
 assert.match(d.engine,/RX 7700S.*D3D11/);assert.equal(d.browser,'159.0.4402.78');
 assert(d.khr);assert.equal(d.warm,version==='65');
 if(d.warm)assert(d.queue.state==='complete'&&d.queue.ready===28&&d.queue.links===28&&d.queue.pending===0);
 const metrics=[];
 for(const label of ['first','repeat']){
   const rows=d.rows.filter(r=>r.label===label),gaps=rows.map(r=>r.nextRAF).sort((a,b)=>a-b);
   const third=rows[2];
   const top=rows.reduce((a,b)=>a.nextRAF>=b.nextRAF?a:b);
   metrics.push({label,firstThree:rows.slice(0,3).map(pick),peakGapFrame:top.i,maxGap:top.nextRAF,
      p95:gaps[Math.ceil(.95*gaps.length)-1],over250:gaps.filter(g=>g>250).length,over500:gaps.filter(g=>g>500).length,
      draw:third.draw,tri:third.tri,cpu:third.cpu,metres:third.metres,rise:third.rise});
 }
 const p={...s,repeatHeight:d.repeatHeight,between:d.betweenSteps,compare:d.compare,metrics};
 console.log(JSON.stringify(p));
 pair.push(p);
}
console.log('Matching first and second prefixes across versions:',pair.every(p=>p.samePrefix)&&
 JSON.stringify(pair[0].compare.firstStates)===JSON.stringify(pair[1].compare.firstStates));
