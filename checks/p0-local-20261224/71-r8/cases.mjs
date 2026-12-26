// Deterministic delivery control for the real planner and the actual Vite worker.
// Separately test real scheduling in Chromium and in the Node replay adapter.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
const [A,B,O]=process.argv.slice(2).map(x=>resolve(x));
assert.equal(process.argv.length,5,'node cases.mjs WORK65 WORK71_ON WORK71_OFF');
const hash=x=>createHash('sha256').update(x).digest('hex');
const expected=JSON.parse(read(join(B,'verification.json')));
const main='studio/forge/p0-playable-guarded.ts';
const worker=expected.workers[0],script=read(join(B,'web-coach',worker.name),'utf8');
assert.equal(hash(script),worker.sha256);
assert.equal(hash(read(join(A,'coach',main))),expected.changes.find(x=>x.path===main).base);
for(const c of expected.changes)assert.equal(hash(read(join(B,'coach',c.path))),c.result);
const es=createRequire(join(A,'coach/package.json'))('esbuild');
async function planner(root,on){
 const code=es.buildSync({entryPoints:[join(root,'coach',main)],bundle:true,format:'esm',platform:'node',write:false,
   define:{'import.meta.env.VITE_WS_PRIVATE_P0_GRID71':JSON.stringify(on?'1':'0'),'import.meta.url':JSON.stringify('file:///test/guarded.js')}}).outputFiles[0].contents;
 return (await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))).createGuardedForgePlanner;
}
const [original,candidate,off]=await Promise.all([planner(A,false),planner(B,true),planner(O,false)]);
let worldWorker,instances=0,outstanding=0,peak=0,transfers=0,posts=0;
class Controlled{
 constructor(url,{type,name}){
  assert(url.pathname.endsWith('grid71.worker.ts')&&type==='module'&&name==='forge-grid-71');
  this.vm={postMessage:(data,transfer)=>{
   assert(transfer.length===1&&transfer[0]===data.ids.buffer);
   this.response=structuredClone(data,{transfer});
   assert(!transfer[0].byteLength);transfers++;
  }};
  Function('self',script)(this.vm);
  worldWorker=this;instances++;
 }
 postMessage(job,transfer){
  assert(!this.response);assert(!this.dead);
  assert.deepEqual(Object.keys(job).sort(),['epoch','generation','grid','ranges','request']);
  assert(transfer[0]===job.ranges.buffer&&(!job.grid||transfer[1]===job.grid.buffer));
  const data=structuredClone(job,{transfer});
  assert(transfer.every(b=>!b.byteLength));transfers+=transfer.length;posts++;peak=Math.max(peak,++outstanding);
  this.vm.onmessage({data});
 }
 deliver(){
  assert(this.response&&!this.dead);const data=this.response;this.response=null;outstanding--;this.onmessage({data});
 }
 terminate(){if(this.response)outstanding--;this.dead=true}
}
const point=(x,y=0,z=0)=>[x,y,z];
const bounds=(p,r)=>({min:p.map(v=>v-r),max:p.map(v=>v+r)});
const epoch=71,domain=bounds(point(0),1200);
const layout=()=>{
 const byHandle=new Map(),cells=new Map(),owned=[];
 let h=1;
 for(let x=9;x>=-9;x--)for(let z=4;z>=-4;z--)for(let y of [1,-1,0]){
  if((x+y+z)%3===1)continue;
  const p=point(6*x+2,6*y+2,6*z+2);
  byHandle.set(h,{...bounds(p,1),handle:h});
  cells.set([x,y,z].join(','),[h]);owned.push(h++);
 }
 const pins=[owned[0],owned.at(-1)],pinHalos=pins.map(h=>bounds(byHandle.get(h).min,8));
 const reg={cellM:6,pins,pinHalos,cells,byHandle};
 return {reg,owned};
};
const actor=(id,role,x,radiusM=5)=>{const at=point(x,2,2);return {id,role,at,next:at,radiusM}};
const make=(...rows)=>{
 const actors=[actor('player','player',-32),...(rows.length?rows:[actor('box','dynamic',2,8)])];
 return {complete:true,expected:actors.map(({id,role})=>({id,role})),actors,geometryEpoch:epoch};
};
const results=[],traces=createHash('sha256');let calls=0;
function pair(ctor=Controlled,implementation=candidate){
 globalThis.Worker=ctor;worldWorker=null;
 const {reg,owned}=layout(),canvas={},options={geometryEpoch:epoch,enabled:true,domain,playerPath58:()=>true,gridCanvas:canvas};
 const a=original({},reg,owned,options),b=implementation({},reg,owned,options);
 function plan(f=make()){
  const x=a.planFrame(f),y=b.planFrame(f);
  assert.equal(typeof y.then,'undefined');assert.deepEqual(y,x);calls++;
  traces.update(JSON.stringify([y.handles,y.fallback,y.halos,y.reason]));
  return y;
 }
 return {plan,reg,read:()=>canvas.__p0Worker71?.(),stop:()=>b.grid71?.stop(),clear:()=>b.grid71?.clear()};
}
function test(name,fn){assert.equal(outstanding,0);fn();assert.equal(outstanding,0);results.push(name)}
test('early delivery, previous exact sweep, no additional post',()=>{
 const q=pair();q.plan();worldWorker.deliver();q.plan();q.plan();
 assert.equal(q.read().hits,2);assert.equal(q.read().requests,1);q.stop();
});
test('missing Worker API',()=>{
 const q=pair(null);q.plan();q.plan();assert(q.read().unavailable===1&&q.read().hits===0);q.stop();
});
test('flag off, no worker or telemetry',()=>{
 const q=pair(Controlled,off);q.plan();q.plan();assert(!q.read()&&!worldWorker);q.stop();
});
test('late delivery and bounded queue',()=>{
 const q=pair();q.plan();for(let i=0;i<40;i++)q.plan();
 assert(q.read().late===40&&q.read().misses===41&&q.read().requests===1);
 worldWorker.deliver();q.plan();assert.equal(q.read().hits,1);q.stop();
});
test('crossing while in flight, including A-B-A',()=>{
 const q=pair();q.plan();q.plan(make(actor('box','dynamic',-30)));q.plan();
 worldWorker.deliver();assert.equal(q.read().discarded,1);q.plan();assert(!q.read().hits);
 worldWorker.deliver();q.plan();assert.equal(q.read().hits,1);q.stop();
});
test('wrong request, epoch, generation and duplicate reply',()=>{
 const q=pair();q.plan();const w=worldWorker,packet=w.response;
 for(const name of ['request','generation','epoch'])w.onmessage({data:{...packet,[name]:packet[name]+1}});
 q.plan();assert(!q.read().hits);w.deliver();w.onmessage({data:packet});q.plan();
 assert(q.read().hits===1&&q.read().discarded===4);q.stop();
});
test('failed worker restart and obsolete event after replacement',()=>{
 const q=pair();q.plan();const w=worldWorker,deliver=w.onmessage,packet=w.response;
 w.onerror({preventDefault(){}});q.plan();assert(w.dead&&worldWorker!==w);
 deliver({data:packet});q.plan();assert(!q.read().hits);worldWorker.deliver();q.plan();
 assert(q.read().hits===1&&q.read().starts===2);q.stop();
});
test('constructor failure, retry capped',()=>{
 const q=pair(class{constructor(){throw Error('no worker')}});
 for(let i=0;i<12;i++)q.plan();assert(q.read().errors===2&&q.read().disabled);q.stop();
});
test('postMessage failure and messageerror',()=>{
 let count=0;const q=pair(class extends Controlled{postMessage(...args){if(!count++)throw Error('offline');super.postMessage(...args)}});
 q.plan();q.plan();worldWorker.onmessageerror();q.plan();assert(q.read().disabled&&q.read().errors===2);q.stop();
});
test('unresponsive worker deadline, bounded restart',()=>{
 const q=pair();for(let i=0;i<249;i++)q.plan();assert(q.read().timeouts===2&&q.read().disabled);q.stop();
});
for(const [label,corrupt] of [
 ['omitted cells',d=>d.ids=Uint16Array.of(1)],
 ['duplicate cells',d=>d.ids[2]=d.ids[1]],
 ['wrong order',d=>{[d.ids[2],d.ids[1]]=[d.ids[1],d.ids[2]]}],
 ['foreign cell',d=>d.ids[1]=65535],
 ['bad offsets',d=>d.ids[0]=65535],
 ['invalid worker time',d=>d.ms=NaN],
 ['oversized reply',d=>d.ids=new Uint16Array(40000)],
 ['wrong type',d=>d.ids=new Float64Array(4)]
])test(label,()=>{
 const q=pair();q.plan();corrupt(worldWorker.response);worldWorker.deliver();q.plan();
 assert(q.read().hits===0&&q.read().errors===1);worldWorker.deliver();q.plan();assert(q.read().hits===1);q.stop();
});
test('radius, endpoint and direction change inside one grid span',()=>{
 const q=pair();let a=actor('box','dynamic',2,2.2);a.next=point(2.1,2,2);
 q.plan(make(a));worldWorker.deliver();q.plan(make(a));
 a.radiusM+=.01;q.plan(make(a));worldWorker.deliver();
 a.next=point(2.12,2,2);q.plan(make(a));worldWorker.deliver();
 [a.at,a.next]=[a.next,a.at];q.plan(make(a));assert(q.read().expired===3&&q.read().hits===1);q.stop();
});
test('itinerary and discontinuous sweep stay synchronous',()=>{
 const q=pair();q.plan();worldWorker.deliver();const a=actor('box','dynamic',2,8);
 a.itinerary=[{from:point(-50),to:point(-42),radiusM:9}];
 const p=q.plan(make(a));assert(!p.fallback&&!q.read().hits&&worldWorker.dead);q.stop();
});
test('changed cell source with same count',()=>{
 const q=pair();q.plan();worldWorker.deliver();
 const k=q.reg.cells.keys().next().value,v=q.reg.cells.get(k);q.reg.cells.delete(k);q.reg.cells.set(k,v);
 q.plan();assert(q.read().disabled&&worldWorker.dead&&!q.read().hits);q.stop();
});
test('replacement cell map',()=>{
 const q=pair();q.plan();worldWorker.deliver();q.reg.cells=new Map(q.reg.cells);q.plan();
 assert(q.read().disabled&&!q.read().hits);q.stop();
});
test('rebind during in-flight preparation',()=>{
 const q=pair();q.plan();const w=worldWorker;q.clear();q.plan();
 assert(w.dead&&q.read().starts===2&&!q.read().hits);q.stop();
});
test('reordered player, lift, vehicle and dynamic slots',()=>{
 const q=pair();const f=make(actor('box','dynamic',2,8),actor('train','vehicle',2,8),actor('lift','lift',2,8));
 q.plan(f);worldWorker.deliver();q.plan(f);
 f.actors.reverse();q.plan(f);assert(q.read().hits===3&&q.read().starts===2);q.stop();
});
test('mixed hit and miss preserve both endpoint halos',()=>{
 const q=pair(),a=actor('left','lift',-53,25),b=actor('right','vehicle',53,25);
 q.plan(make(a,b));worldWorker.deliver();b.next=point(41,2,2);
 const p=q.plan(make(a,b));assert(p.halos.every(Boolean)&&q.read().hits===1&&q.read().misses===3);q.stop();
});
test('65 actor rows use original max-actor policy',()=>{
 const q=pair();q.plan(make(...Array.from({length:64},(_,i)=>actor('r'+i,'dynamic',i))));
 assert(!worldWorker&&!q.read().requests);q.stop();
});
for(const [name,mutate,reason] of [
 ['new geometry epoch',f=>f.geometryEpoch++,'geometry-epoch'],
 ['unreported body',f=>f.complete=false,'incomplete-roster'],
 ['unknown role',f=>f.actors[1].role='unknown','invalid-actor'],
 ['non-finite radius',f=>f.actors[1].radiusM=Infinity,'invalid-actor'],
 ['beyond domain',f=>f.actors[1].next=point(1600),'out-of-domain-or-motion'],
 ['over 8192 cells',f=>f.actors[1].radiusM=63,'out-of-domain-or-motion'],
 ['invalid lookahead',f=>f.actors[1].itinerary=[{radiusM:1}],'invalid-itinerary'],
 ['duplicate ID',f=>f.expected[1].id=f.expected[0].id,'invalid-expected']
])test(name,()=>{
 const q=pair();q.plan();worldWorker.deliver();const f=make();mutate(f);const p=q.plan(f);
 assert(p.fallback&&p.reason===reason&&p.halos.every(Boolean)&&q.read().hits===0);
 assert(worldWorker.dead);q.stop();
});
test('seeded negative and boundary grid differential',()=>{
 const q=pair();let seed=712026;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
 for(let i=0;i<180;i++){
  const a=actor('box','dynamic',i%3?rnd()*120-60:6*(i%17-8),.1+rnd()*16);
  a.next=point(a.at[0]+rnd()*12-6,rnd()*10-4,rnd()*18-8);
  const f=make(a);q.plan(f);worldWorker.deliver();q.plan(f);
 }
 assert.equal(q.read().hits,180);q.stop();
});
assert.equal(peak,1);
console.log(JSON.stringify({scope:'Controlled delivery, actual Vite worker and guard, synthetic cells, no performance claim',
  tests:results.length,calls,instances,peakOutstanding:peak,posts,transfers,worker:worker.sha256,
  equality:traces.digest('hex'),passed:results},null,1));
