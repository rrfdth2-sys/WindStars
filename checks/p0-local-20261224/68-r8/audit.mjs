// Native semantic witnesses. Do not include these instrumented runs in timing.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,existsSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
process.umask(0o077);
const emit=process.argv[2]==='--export';assert.equal(process.argv.length,emit?5:2,'node audit.mjs [--export PRIVATE_RUN OUT]');
const dir=emit?resolve(process.argv[4]):dirname(fileURLToPath(import.meta.url));
const H=x=>createHash('sha256').update(x).digest('hex'),hash=x=>H(JSON.stringify(x));
const get=k=>read(join(dir,k),'utf8'),json=k=>JSON.parse(get(k));
const raw=k=>read(join(process.argv[3],k),'utf8'),load=k=>JSON.parse(raw(k));
function put(k,v){
 const data=typeof v==='string'?v:JSON.stringify(v,null,1)+'\n';
 if(emit&&!existsSync(join(dir,k)))write(join(dir,k),data,{flag:'wx'});
 assert.equal(H(get(k)),H(data),k);
}
const native=json('native.json'),base=native['1-grass-A1'],on=native['1-grass-B1'];
const only=(x,ks)=>Object.fromEntries(ks.map(k=>[k,x[k]]));
const spec={proof:[300,0,''],under:[192,0,''],cross:[118,115,'out-of-domain-or-motion'],shape:[33,31,'query:intersectionWithShape'],guard:[137,0,''],fault:[27,25,'shape-change:setRadius']};
const cols=['tick','reads','active','masked','full','scans','reused','revoked','covered','hot','bypass','solves','outers','health'];
const flow=['pose','position','speed','action','ground','animation','air','fly','climb','swim','fallback','layer','yard'];
const digestCols=['keysHash','protectedHash','propsHash','indexHash','saveHash'];
const names=['lists','keys','sparse','failed',...digestCols];
const countCols=['built','builtKeys','retained','reusedKeys'];
const fileKeys=['lists','keys','playerKeys','rejected','builtA','builtB','keysA','keysB','reusedLists','reusedKeys','witness'];
const observed=(r)=>({samples:r.samples.map(row=>({
  ...only(row,[...cols,...flow,'trees','calls','n','blocked']),audit:row.audit?only(row.audit,names):null})),
  ...only(r,['bootstrap','events','guards','solver','path','dock62','motion','diagnostic','firstFallback','event68','save68','legacy68','candidateKeys'])});
if(emit){
 const out={};
 for(const [key,[steps]] of Object.entries(spec)){
  const meter=['guard','fault'].includes(key);
  const readOne=arm=>{
    const prefix=(meter?arm+'-'+key:key+'-'+arm+'1')+'/';
    const r=load(prefix+'private.json'),ref=arm==='A'?base:on;
    assert.equal(r.test,H(raw(prefix+'yard.mjs')+raw(prefix+'host.ts')));
    assert(r.fixed===ref.fixed&&r.source===ref.source&&r.inputs.manifest===ref.web&&r.state.startsWith('PASS_'));
    assert(r.ticks===steps&&r.samples.length===steps&&r.path.noRescueWarp&&r.path.worldSteps===steps);
    assert.deepEqual(r.bootstrap.buffers,[true,true]);assert(r.guards.guard.dynamics===18&&r.guards.guard.bodies===1414);
    if(meter){const m=load(prefix+'result.json');assert.equal(m.driver,r.test);r.diagnostic=m.diagnostic}
    return r;
  };
  const a=readOne('A'),b=readOne('B');
  const aState=observed(a),bState=observed(b);assert.deepEqual(aState,bState,key);
  const head=[...cols,'error','pose',...(meter?['calls','n','blocked']:fileKeys)];
  const lines=[head.join(',')];
  for(const [i,r] of a.samples.entries()){
    const common=[...cols.map(k=>r[k]),Number(!!r.fallback),r.pose];
    if(meter)lines.push([...common,r.calls,r.n,r.blocked].join(','));
    else{
      const x=r.audit,y=b.samples[i].audit;
      assert.equal(x.retained,0);assert.equal(x.reusedKeys,0);
      for(const entry of [x,y])assert(countCols.every(k=>Number.isSafeInteger(entry[k])&&entry[k]>=0));
      lines.push([...common,x.lists,x.keys,x.sparse,+x.failed,x.built,y.built,x.builtKeys,y.builtKeys,y.retained,y.reusedKeys,
         hash(digestCols.map(k=>x[k])).slice(0,32)].join(','));
    }
  }
  const csv=lines.join('\n')+'\n';put('raw/'+key+'.csv',csv);
  const pair={};
  for(const [arm,r] of [['A',a],['B',b]]){
   pair[arm]={source:r.source,web:r.inputs.manifest,fixed:r.fixed,driver:r.test,state:hash(observed(r)),physics:r.path.trace,
    proof:meter?null:Object.fromEntries(digestCols.map(k=>[k,hash(r.samples.map(x=>x.audit[k]))]))};
  }
  out[key]={steps,pair,sha256:H(csv),first:a.firstFallback?only(a.firstFallback,['tick','why','active']):null,
    event:a.event68??a.diagnostic??null,legacy:a.legacy68??null,save:a.save68??null,
    guard:only(a.guards.guard,['checks','plans','covered','fallbacks','reason','selected','halos','groups','dynamics','vehicles','lifts','bodies','owned']),
    local:only(a.guards.local,['stepBuilds','deferred','explicit','demand','maxAge'])};
 }
 put('audit.json',out);
}
const data=json('audit.json'),summary={};
assert.deepEqual(Object.keys(data),Object.keys(spec));
const decode=(s,head)=>{
 const [header,...rest]=s.trimEnd().split('\n');assert.equal(header,head.join(','));
 return rest.map(line=>{
  const a=line.split(',');assert.equal(a.length,head.length);
  return Object.fromEntries(head.map((k,i)=>{
    if(['pose','witness'].includes(k)){assert(/^[0-9a-f]+$/.test(a[i])&&a[i].length===(k==='pose'?24:32));return [k,a[i]]}
    assert(/^-?\d+$/.test(a[i])&&Number.isSafeInteger(+a[i])&&+a[i]>=(k==='playerKeys'?-1:0));return [k,+a[i]];
  }));
 });
};
for(const [key,[n,first,reason]] of Object.entries(spec)){
 const meter=key==='guard'||key==='fault',m=data[key],g=m.guard;
 assert(g.groups===37&&g.dynamics===18&&g.vehicles===5&&g.lifts===2&&g.bodies===1414&&g.owned===7784);
 assert.equal(m.steps,n);assert.deepEqual(m.first,first?{tick:first,why:reason,active:7784}:null);
 assert.equal(g.checks,g.plans+g.covered);
 const {A,B}=m.pair;assert.equal(A.source,base.source);assert.equal(B.source,on.source);
 assert.equal(A.web,base.web);assert.equal(B.web,on.web);
 for(const x of [A,B])assert.equal(x.fixed,base.fixed);
 for(const field of ['state','physics','proof'])assert.deepEqual(A[field],B[field]);
 const file=get('raw/'+key+'.csv');assert.equal(H(file),m.sha256);
 const rows=decode(file,[...cols,'error','pose',...(meter?['calls','n','blocked']:fileKeys)]);assert.equal(rows.length,n);
 if(key==='proof'||key==='under'){
   const lane=key==='proof'?'grass':'lower',ref=native['1-'+lane+'-A1'];
   assert.equal(A.physics,ref.physics);assert.equal(m.legacy,ref.legacy);assert.deepEqual(m.local,ref.local);
   const fields=[...cols.slice(0,10),'solves','outers','trees','bypass','health','pose'];
   const original=decode(get('raw/'+lane+'-states.csv'),fields);
   for(const [i,row] of rows.entries())assert.deepEqual(only(row,[...cols,'pose']),only(original[i],[...cols,'pose']));
 }
 for(const [i,x] of rows.entries()){
   const fail=first>0&&i+1>=first;
   assert.equal(x.tick,i+1);assert(x.health===100&&x.outers===1&&x.solves===1);
   assert.equal(x.error,+fail);assert.equal(x.active===7784,fail);assert.equal(x.bypass,fail?x.tick-first+1:0);
   assert.equal(x.revoked,key==='guard'&&i>=30?426:0);
   if(meter){
     const intr=key==='guard'&&i>=133;
     assert.equal(x.calls,1);assert.equal(x.n,intr?280:304);assert.equal(x.blocked,+intr);
   }else{
     assert.equal(x.rejected,+(key==='cross'&&x.tick===first));
     if(x.rejected){
       assert.equal(x.keys+x.lists+x.reusedLists+x.reusedKeys,0);
       assert(x.builtA===x.builtB&&x.keysA===x.keysB&&x.builtA>0);continue;
     }
     assert([0,43,44].includes(x.lists));assert.equal(x.lists>0,x.keys>0);
     assert.equal(x.builtA,x.lists*2);assert.equal(x.keysA,x.keys*2);
     assert.equal(x.builtB,x.lists);assert.equal(x.keysB,x.keys);
     assert.equal(x.reusedKeys,x.keys);assert.equal(x.reusedLists,x.lists);
     assert(x.reusedKeys<=32768);assert(!fail||!x.lists);
   }
 }
 if(key==='cross'){
   assert(m.event.type==='existing-dynamic'&&m.event.crossed>0&&m.event.firstCrossing>30&&m.event.firstCrossing<115&&m.event.peakX>1);
   assert(m.event.prior<7784&&m.event.firstOver===7784&&m.event.selected===7784&&g.fallbacks===1);
   assert.deepEqual(m.event.halos,[true,true]);
 }
 if(key==='shape')assert.deepEqual(m.event,{shape:'HalfSpace',prior:106,onReturn:7784,nativeHit:true,legacy:0});
 if(key==='guard'){
   const e=m.event;
   assert.equal(e.revoked,426);assert.equal(e.idleWithObstacle,1);
   assert.deepEqual(e.initial,[304,0]);assert.deepEqual(e.afterLock,[304,0]);
   assert.deepEqual(e.events.map(x=>[x.queries,x.blocked]),[[304,0],[304,0],[280,1],[280,1],[304,0]]);
   assert.deepEqual(e.motion,['store','through'].map(target=>({target,steps:50,unlocked:true,moved:true,relocked:true,full:49})));
   assert.deepEqual(e.request,{reason:'route-blocked-or-storage-full',sameTick:true,speed:0,queries:280});
 }
 if(key==='fault')assert.deepEqual(m.event,{before:304,after:[304,304,304],active:7784});
 if(!meter){
   const s=rows.slice(30),sum=k=>s.reduce((a,x)=>a+x[k],0);
   summary[key]={steps:s.length,plans:s.filter(x=>x.lists>0).length,retained:sum('reusedLists'),eliminatedKeys:sum('reusedKeys'),
    builtA:sum('keysA'),builtB:sum('keysB'),peakRetained:Math.max(...s.map(x=>x.reusedKeys)),
    sparseKeys:s.reduce((a,x)=>a+Math.max(0,x.playerKeys),0)};
   assert.equal(sum('keysA')-sum('keysB'),sum('reusedKeys'));
 }
}
assert(summary.proof.plans===106&&summary.proof.retained===4558&&summary.proof.eliminatedKeys===1503645);
put('counts.json',summary);
console.log('PASS six paired checks',summary);

