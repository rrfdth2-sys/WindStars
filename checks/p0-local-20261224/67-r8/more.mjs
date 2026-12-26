// Rebuild the fault, deactivation and presentation evidence from the native reports.
// Without arguments, check only the redacted public records and patch identities.
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
process.umask(0o077);
const sha=b=>createHash('sha256').update(b).digest('hex');
const file=f=>read(new URL(f,import.meta.url));
const native=JSON.parse(file('native.json')),stage=native.stage;
const proof=sha(file('coach-on-65.patch')),view=sha(file('view-on-67.patch'));
assert.equal(proof,stage.patch);
const patched='aa6d82c46335b6c6921fd501166e83e2113aa7b6ff778576805d4a64e75d237e';
assert.equal(view,'4de30b5736ba0deb0badd54a2f92c2dec4eb3ffcdbc57dd55ffa8ee84ff948f9');
const faults={unknown:[1379,'dock55-owner'],cross:[1379,'dock55-owner'],misalign:[1379,'dock55-owner'],
 motion:[1383,'dock55-unexpected-rbSetNextKinematicTranslation'],seal:[1645,'new-attachment']};
const order=['B3','C1','C2','B4'];
const scopes=[['before',0,1378],['open',1378,1995],['after',1995,2444],['all',1378,2444]];
const round=x=>+x.toFixed(4);
function stats(rows){
 const sum=k=>rows.reduce((a,x)=>a+x[k],0);
 const mean=k=>round(sum(k)/rows.length);
 const sim=rows.map(x=>x.sim).sort((a,b)=>a-b);
 assert(rows.every(x=>x.sim>=x.world&&x.world>=x.solve&&x.solve>0));
 return {steps:rows.length,reads:sum('reads'),trees:sum('trees'),sim:mean('sim'),world:mean('world'),
   solve:mean('solve'),p95:round(sim[Math.ceil(rows.length*.95)-1])};
}
function collect(root){
 const load=(name,arm,lane)=>{
   const path=join(root,name),r=JSON.parse(read(join(path,'private.json')));
   assert(!r.error&&r.settlement&&r.path.noRescueWarp);
   assert.equal(r.lane67,lane);assert.equal(r.arm,arm);
   assert.equal(r.state,lane==='mine'?'PASS_MINE':'PASS_RIDE');
   assert.equal(r.source,arm==='C'?patched:arm==='A'?stage.base:stage.candidate);
   assert.equal(r.inputs.manifest,stage.web);assert.equal(r.test,sha(read(join(path,'yard.mjs'),'utf8')+read(join(path,'host.ts'),'utf8')));
   assert.equal(r.ticks,r.samples.length);assert.equal(r.ticks,r.path.worldSteps);assert.equal(r.ticks,r.solver.steps);
   assert.deepEqual(r.bootstrap.buffers,[true,true]);
   assert(r.samples.every((s,i)=>s.tick===i+1&&s.health===100&&s.solves===1&&s.outers===1&&
     s.full-(r.samples[i-1]?.full??1)===s.trees));
   assert.equal(r.events.find(e=>e.s==='restored').legacyKeys,8);
   return r;
 };
 const a=load('A1','A','ride'),b=load('B1','B','ride');
 assert.equal(a.state67,native.same.state);assert.equal(a.test,native.runs.A1.driver);assert.equal(b.test,native.runs.B1.driver);
 const out={proof,source:stage.candidate,main:a.main,guards:{},view,viewSource:patched,
   order,units:'Native calls, root updateMatrixWorld calls, fixed step means and simulation p95 in ms',runs:{}};
 function common(r){
   assert.equal(r.main,a.main);
   return {driver:r.test,ticks:r.ticks,bypass:r.solver.bypass,endActive:r.samples.at(-1).active,legacyAtStart:8};
 }
 for(const [name,[first,reason]] of Object.entries(faults)){
   const r=load(name,'B',name);
   assert.deepEqual(r.firstFallback,r.negative.first);
   assert(r.samples.every(s=>s.tick<first?!s.fallback&&s.active===106:s.fallback===reason&&s.active===7784));
   assert.equal(r.guards.dock.epoch,0);
   out.guards[name]={...common(r),...r.negative};
 }
 const mine=load('mine','B','mine');
 assert(mine.samples.every(s=>!s.fallback&&s.active===106));
 out.mine={...common(mine),dock:mine.guards.dock};
 function exact(r,ref){
   for(const key of ['events','path','state67','audit67','dock67','firstFallback'])assert.deepEqual(r[key],ref[key],key);
   for(const [i,s] of r.samples.entries()){
     const t=ref.samples[i];
     for(const key of ['position','action','animation','ground','air','fly','climb','swim','speed','health',
       'active','fallback','trees'])assert.deepEqual(s[key],t[key],key);
   }
   return {...common(r),legacyAtEnd:r.events.find(e=>e.s==='ordinary-reload').legacy,
     state:r.state67,contact:r.audit67.pairHash,trace:r.path.trace,coach:r.path.coachTrace};
 }
 const off=load('off','off','ride');
 out.off={...exact(off,a),first:off.firstFallback};
 for(const name of order){
   const r=load(name,name[0],'view'),record={...exact(r,b)};
   const {updates,...presentation}=r.presentation;
   out.presentation??=presentation;assert.deepEqual(presentation,out.presentation);
   for(const [key,start,end] of scopes)record[key]=stats(r.samples.slice(start,end));
   out.runs[name]={...record,updates};
 }
 return out;
}
function verify(out){
 assert.deepEqual([out.proof,out.source,out.view,out.viewSource,out.order],[proof,stage.candidate,view,patched,order]);
 for(const [name,[tick,reason]] of Object.entries(faults)){
   const g=out.guards[name],seal=name==='seal';
   assert.equal(g.reason,reason);assert.equal(g.first.why,reason);
   assert.equal(g.first.tick,tick);assert.equal(g.first.active,7784);
   assert(g.active===7784&&g.endActive===7784&&g.ticks===(seal?1650:1388)&&g.bypass===g.ticks-tick+1);
   assert(g.legacy===8&&g.legacyAtStart===8&&!g.hold);
   assert(seal?g.lock&&!g.fixed&&!g.door&&g.phase==='outbound'&&g.v>0:
     !g.lock&&g.door&&g.fixed&&g.phase==='docked'&&g.v===0);
 }
 const d=out.mine.dock;
 assert(out.mine.ticks===1388&&!out.mine.bypass&&out.mine.endActive===106);
 assert(d.epoch===2&&d.rebinds===2&&d.opens===1&&d.closes===1&&!d.open&&d.count===1);
 function same(r){
   const s=native.same;
   assert(r.ticks===2444&&r.legacyAtStart===8&&r.legacyAtEnd===8&&r.state===s.state&&
     r.trace===s.trace&&r.coach===s.coach&&r.contact===s.contacts.pairHash);
 }
 same(out.off);
 assert(out.off.first.tick===1379&&out.off.first.why==='dock55-owner'&&out.off.bypass===1066&&out.off.endActive===7784);
 const p=out.presentation;
 assert(p.wheels===12&&p.panels===2&&p.nodes===95&&p.poses===2444&&p.openFrames===617);
 assert(p.addedBodies===0&&p.closedUnits===2&&p.openUnique===17&&p.openAperture&&p.oppositeAndSidesSolid&&p.closedSolid);
 for(const h of [p.geometry,p.visual,p.controls])assert(/^[0-9a-f]{64}$/.test(h));
 for(const name of order){
   const r=out.runs[name],c=name[0]==='C';same(r);
   assert(!r.bypass&&r.endActive===106&&r.updates===(c?692:1383));
   assert(r.before.reads===759412&&r.open.reads===(c?35157:39822)&&r.after.reads===21890&&
     r.all.reads===r.open.reads+r.after.reads&&r.open.trees===72&&r.after.trees===8&&r.all.trees===80);
   for(const [key,start,end] of scopes){
     const v=r[key];assert(v.steps===end-start&&v.sim>=v.world&&v.world>=v.solve&&v.solve>0&&v.p95>0);
   }
 }
 console.log('PASS native fallbacks, sealed departure, mine, opt-out, geometry and view summaries');
}
assert([2,4].includes(process.argv.length),'node more.mjs [PRIVATE_OUTPUT NEW_JSON]');
const evidence=process.argv.length===2?JSON.parse(file('more.json')):collect(resolve(process.argv[2]));
verify(evidence);
if(process.argv.length===4)write(resolve(process.argv[3]),JSON.stringify(evidence,null,2)+'\n',{flag:'wx'});

