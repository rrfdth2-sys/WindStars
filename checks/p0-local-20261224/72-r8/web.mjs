// Preserve the pinned 69 launcher, synthetic fixture, and exact DOM boarding driver.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const [arm,lane,...args]=process.argv.slice(2);
assert(['A','B'].includes(arm)&&['brake','trip'].includes(lane)&&args.length===4,
 'CHROMIUM_BIN=… node web.mjs A|B brake|trip CHECKS69 BUNDLE NATIVE65 NEW');
process.umask(0o077);
const [ref,bundle,n65,out]=args.map(s=>resolve(s));
const sha=b=>createHash('sha256').update(b).digest('hex');
function pin(p,h){const b=read(p);assert.equal(sha(b),h,p);return b.toString()}
let station=pin(join(ref,'station.mjs'),'4fcd2a27d98a71e8ffaaec7f3cb3a7fccaaab4b77db3ae53175bf35611f019cb');
let ride=pin(join(ref,'ride.mjs'),'f45e7a423a77b80f510ddfd0778f10358f88e3312d762c13449bdb516756fa74');
const v=arm==='A'?'69':'72';
const proof=JSON.parse(read(join(bundle,'../package-proof.json')));
if(arm==='A'){
 assert.equal(proof.build,'809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a');
 assert.equal(proof.launcherSHA,'146eb26a0792e392f69900dc202acbcd9479891db1453f606d20ef9bfc30bdbf');
}else{
 assert.equal(proof.build,'bde0e6f569601be6164cf39578c14a5366b01a53299fc12ac4786003ea210332');
 assert.equal(proof.launcherSHA,'d4e764f5a3451bd9ef401a6660bc1c15f36f73ed24decb47bb51f522eacda62e');
}
const sub=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,()=>b)};
station=sub(station,"version:'69'","version:'"+v+"',lane:'"+lane+"'");
station=sub(station," await press('passenger');"," const monitor=("+monitor.toString()+");await page.evaluate(monitor);await press('passenger');");
station=sub(station," const result=await ride(page,press);",` const result=await ride(page,press);
 const trace=await page.evaluate(()=>{const a=window.__rail72;return {frames:a.frames,clicks:a.clicks};});
 result.trace=trace;
 console.log('end72',trace.frames.length,trace.frames.at(-1));`);
// Round 3 deliberately remains HOLD. Keep strict station checks until and including departure.
if(lane==='trip'){
 assert.equal(arm,'B');
 ride=sub(ride,"!e.__p0SolverRead().bypass&&!q.hold","(!e.__p0SolverRead().bypass||s.fallback==='trip72-transition'&&s.active===7784)&&!q.hold");
 ride=sub(ride,'assert(state.pinned&&!state.fallback&&state.active===106,label);',`const returned=['stood','doorway','plate','plate-refused','safe','retracted'].includes(label);
   assert(state.pinned&&(!returned?(!state.fallback&&state.active===106):
       state.fallback==='trip72-transition'&&state.active===7784),label);`);
}
const i=ride.indexOf(" await press('stand');"),j=ride.indexOf(" const samples=await page.evaluate",i);
assert(i>0&&j>i);
const script=`
 const watch72=async(phase,frameCount=0)=>page.evaluate(async({phase,frameCount})=>{
   const a=window.__rail72,b=a.frames.at(-1).i;
   for(let i=0;i<1800;i++){
     await new Promise(r=>requestAnimationFrame(r));
     const x=a.frames.at(-1);
     if(!x.safe||x.solves!==x.steps||x.hold&&phase!=='hold')throw Error('guard '+JSON.stringify(x));
     if(i%64===0)console.info('station69 travel',i,x.step,x.phase,x.dist,x.v,x.fallback,x.active);
     if(x.i>=b+frameCount&&x.phase===phase)return x;
   }
   throw Error('timeout '+phase);
 },{phase,frameCount});
 await press('depart');
 const outbound=await watch72('outbound',40);
 assert(outbound.lock&&!outbound.door&&outbound.seat==='seated'&&outbound.v>1);
 console.log('outbound',outbound);
 const checks={outbound};
`+(lane==='brake'?`
 await press('stop');
 const stopped=await watch72('hold',6);
 assert(stopped.hold==='user-stop'&&stopped.v===0&&!stopped.door&&stopped.lock&&stopped.seat==='seated');
 checks.stopped=stopped;
`:`
 const east=await watch72('east');assert(east.lock&&!east.door&&east.v===0&&east.brake==='brake');
 await press('return');
 const home=await watch72('docked');assert(home.door&&!home.lock&&home.fixed&&home.v===0&&home.brake==='brake');
 checks.east=east;checks.home=home;
`+sub(ride.slice(i,j),'closed.closes===1&&closed.opens===1&&closed.rebinds===2&&closed.refusals===2&&closed.coachCount===1',
   'closed.fallback==="trip72-transition"&&closed.active===7784&&closed.blocked===refused2.blocked&&!closed.cabin&&closed.deck&&closed.ground&&closed.capsule&&closed.seat==="walk"')+`
 checks.exit=closed;
`)+`
 const timing=await page.evaluate(()=>{const {zero,...d}=window.__station69QA.timing;return d});
 return {rows,moves,checks,timing};
}
`;
ride=ride.slice(0,i)+script;
mkdirSync(out);
for(const [name,data] of [['station.mjs',station],['ride.mjs',ride],['package-proof.json',JSON.stringify(proof)]])
 write(join(out,name),data,{flag:'wx'});
const run=spawnSync(process.execPath,[join(out,'station.mjs'),bundle,n65,join(out,'run')],{stdio:'inherit',cwd:out});
assert.equal(run.status,0);
const data=JSON.parse(read(join(out,'run/station.json')));
assert.equal(data.protectedKeys,8);assert.deepEqual(data.errors,[]);
const {frames,clicks}=data.trace;
for(const [i,s] of frames.entries()){
 assert(s.safe&&s.steps===s.solves&&s.draw>0&&s.tri>0&&(!i||s.i===frames[i-1].i+1&&s.t===frames[i-1].t+s.steps));
 if(['outbound','inbound','east'].includes(s.phase)){
   assert(s.seat==='seated'&&!s.capsule&&!s.door&&s.lock&&s.point==='through'&&!s.fixed&&s.gap<.001&&s.v<=1.18);
   assert(arm==='A'?s.active===7784&&s.fallback==='new-attachment':s.active<7784&&!s.fallback);
 }
}
const depart=clicks.find(c=>c.name==='depart');
assert(depart&&depart.parts===21808&&depart.post===21809&&depart.next>depart.at);
if(lane==='trip'&&arm==='B'){
 const end=frames.at(-1);
 assert(end.fallback==='trip72-transition'&&end.active===7784&&end.r72.releases===0&&end.r72.seals===1&&end.seat==='walk'&&end.capsule&&end.deck&&end.ground);
}
assert(clicks.every(c=>c.trusted&&c.raf>=c.end&&c.end>=c.begin));
console.log(lane==='trip'?'HOLD release confirmed, safe exit verified':'verified',arm,lane,frames.length,clicks.map(c=>[c.name,c.raf-c.time]));
function monitor(){
 const e=document.querySelector('#world'),frames=[],clicks=[];
 window.__rail72={frames,clicks};
 const sample=now=>{
   const f=e.__p0Frames55().at(-1),s=e.__p0SealedRead(),p=e.c03ReadOnly,g=e.__p0Guard53();
   const q=e.dataset.m02Coach&&JSON.parse(e.dataset.m02Coach);
   if(q&&f&&frames.at(-1)?.i!==f.serial){
    const last=frames.at(-1),safe=q.same&&q.receiver&&!q.donor&&q.shaft===null&&s.buffers.length===2&&s.buffers.every(Boolean)&&
       g.vehicles===5&&g.lifts===2&&s.total===7784&&q.id==='m02.ridge-tide.exchange.car.passenger'&&p.bodies===1414;
    frames.push({i:f.serial,t:s.steps,sim:f.sim,solve:f.rapier,cpu:f.frame,render:f.render,steps:f.steps,solves:f.solverCalls,
      full:f.fullIndexes,active:s.active,draw:f.draw,tri:f.tri,reads:f.reads,parts:p.colliders,gap:q.peakGap,point:q.point,
      dist:q.s,v:q.v,phase:q.phase,hold:q.hold,door:q.door,lock:q.lock,fixed:q.fixed,seat:q.seat.phase,capsule:q.seat.capsule,
      safe,brake:q.brake,heads:q.travel.headChecks,shapes:q.travel.shapeChecks,fallback:s.fallback,ms:last?now-last.now:0,now,
      step:q.tick,age:p.age,rev:q.seat.revision,permitted:q.permitted,queued:q.queued,deck:q.deck,ground:p.grounded,leg:q.legs,
      bypass:e.__p0SolverRead().bypass,r72:e.__p0Trip72?.()});
   }
   requestAnimationFrame(sample);
 };
 requestAnimationFrame(sample);
 document.addEventListener('click',event=>{
   const name=event.target.closest('button[data-yard]')?.dataset.yard;if(!name)return;
   const c={name,trusted:event.isTrusted,time:event.timeStamp,begin:performance.now(),at:e.__p0SealedRead().steps,
      full:e.__p0SealedRead().fullIndexes,active:e.__p0SealedRead().active,parts:e.c03ReadOnly.colliders};
   clicks.push(c);
   requestAnimationFrame(()=>{c.raf=performance.now();const f=e.__p0Frames55().at(-1);c.frame=f.serial;c.next=f.ownerSteps});
 },true);
 document.addEventListener('click',event=>{
   if(!event.target.closest('button[data-yard]'))return;
   const c=clicks.at(-1);c.end=performance.now();c.after=e.__p0SealedRead().active;c.post=e.c03ReadOnly.colliders;
   c.reason=e.__p0SealedRead().fallback;c.tree=e.__p0SealedRead().fullIndexes;
 });
}
