// Recompute all ABBA results from the public, redacted CSV records.
// --export includes exact private state comparisons before redaction.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,existsSync,mkdirSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
process.umask(0o077);
const exporting=process.argv[2]==='--export';
assert.equal(process.argv.length,exporting?5:2,'node verify.mjs [--export PRIVATE_RUN OUT]');
const dir=exporting?resolve(process.argv[4]):dirname(fileURLToPath(import.meta.url));
const H=x=>createHash('sha256').update(x).digest('hex'),hash=x=>H(JSON.stringify(x));
const readText=name=>read(join(dir,name),'utf8'),json=name=>JSON.parse(readText(name));
const raw=name=>read(join(process.argv[3],name),'utf8'),load=name=>JSON.parse(raw(name));
const put=(name,value)=>{
 const s=typeof value==='string'?value:JSON.stringify(value,null,1)+'\n';
 if(exporting&&!existsSync(join(dir,name)))write(join(dir,name),s,{flag:'wx'});
 assert.equal(H(readText(name)),H(s),name);
};
const hashes={
 A:['e7e760101cc69290c3f646a91bc1e2a87b6508b70a48a72b2c2396f2835f9e3d','d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406'],
 B:['47df79c25f425658053f3ead3c4a69aac9dbc2b1fa4a3073314c726875bf5f85','d221ee78ed3483e9cba980346d959f4461156b84961cd6ee19b84c8335daceec']
};
const fixed='9e86dc1a5ad90286d8425d716555ef25ece6616aac01933f77868aa367cadf96';
const reference={
 grass:['0efc8a8dd29a4e4b9d12cec1a141a05d1c6eeaaf667f0bc3d3a166c758eecaaa','db925cbbe016b7674e210d767b16d7b37fb298d89f32979aa07f350629b9dd35','383605f7684f655508401239c50083b27a5c79512ab12088aba2b2c85b82559d'],
 lower:['f21141c4015a728e4c44ddf2cdaac5c4a60a0315f29a427990cbd4dbd3f9c8ad','df62f40128b753997bee1a69009d2afb7fc043771ba608cc80181509ae50b3af','a77ebb5523435511db8bbf413d7398468b20b15ccf80a13f8af3c6fd7e9c4c33']
};
const modes={on:'B',reverse:'A'};
if(exporting){
 mkdirSync(join(dir,'raw'),{recursive:true});
 for(const mode of Object.keys(modes))put('build-'+mode+'.json',raw(mode+'/verification.json'));
 
}
const patch=H(readText('grid71.patch'));
assert.equal(patch,'028b26a44d31083a6ace75fbcd01c80421452ab8bf4681635411b912a7f99969');
for(const [mode,arm] of Object.entries(modes)){
 const b=json('build-'+mode+'.json');
 assert.equal(b.baseCommit,'3196df181c9a7b7fb4c4e5f3a46300c5d47aafe6');
 assert.deepEqual([b.baseSource,b.baseWeb.sha256],hashes.A);assert.equal(b.patch,patch);
 assert.deepEqual([b.source,b.web.sha256],hashes[arm]);assert.equal(b.flags,arm==='A'?33:34);assert.equal(b.mode,mode);
 assert.equal(b.identicalWeb,arm==='A');assert.equal(b.changes.length,5);
 assert.deepEqual(b.changes.map(x=>x.path),["src/world/p0-owner53.ts", "src/world/sealed-cells.ts", "studio/forge/grid71.ts", "studio/forge/grid71.worker.ts", "studio/forge/p0-playable-guarded.ts"]);
 assert(b.typecheck&&b.scope===30&&b.guarded===6&&b.web.files===(arm==="A"?100:101)&&b.identicalFixed===70&&
   b.identicalNonScript===70&&b.worldSourceIdentical&&b.roundTrip&&b.hostInputsRechecked&&b.graph===28);
}
const pinnedDriver={grass:'8216dd4bee5e0b0dca39e93807ac08b9a0eee643743c4ca23b68d36566a87ee9',
 lower:'c06fe485d341d4bc76c29236959122c13c2d787072c2c4945ed6b10dce61fb78'};
const counts=['tick','reads','active','masked','full','scans','reused','revoked','covered','hot','solves','outers','trees','bypass','health'];
const times=['poll','sim','cpu','rail','game','world','inner','solve','tree','index','controller','scene','school'];
const order=[];for(const i of [1,2,3])for(const lane of ['lower','grass'])for(const id of ['A1','B1','B2','A2'])order.push([i,lane,id].join('-'));
const pick=(x,fields)=>Object.fromEntries(fields.map(k=>[k,x[k]]));
const counters=['hits','misses','volumeHit','volumeMiss','received','discarded','ready','tx','rx','late','expired','requests','appliedPlans'];
const clocks=['setupMs','packMs','postMs','applyMs','workerMs','latencyMs','planMs'];
const header=['tick',...counters,...clocks.map(k=>k+'_us'),...times.map(k=>k+'_us')].join(',');
const keys=[...counts,'pose'];
const stateKeys=[...keys,'props','save','clock'];
if(exporting){
 const cache={},meta={};
 for(const key of order){
  const [,lane,id]=key.split('-'),arm=id[0],prefix='abba/'+key+'/';
  const r=load(prefix+'private.json'),m=load(prefix+'result.json'),s=r.samples;
  const code=raw(prefix+'yard.mjs'),host=raw(prefix+'host.ts');
  assert.equal(H(code+host),m.driver);assert.equal(m.driver,r.test);
  assert.equal(H(code.replace(hashes[arm][0],hashes.A[0]).replace(hashes[arm][1],hashes.A[1])+host),pinnedDriver[lane]);assert.equal(m.baselineDriver,reference[lane][2]);
  assert.equal(r.source,m.source);assert.equal(r.inputs.manifest,m.web);
  assert(r.state.startsWith('PASS_')&&r.fixed===m.fixed&&s.length===m.ticks&&r.solver.steps===m.ticks);
  assert(s.every(x=>x.fallback===''&&x.yard==='wait'&&x.layer===(lane==='grass'?'L0':'L-2')));
  assert(s.every((x,i)=>Math.abs(x.clock-(i+1)/60)<1e-8&&
    (arm==='A'?x.grid===null:x.grid&&x.grid.errors===0&&x.grid.starts===1&&x.grid.bins===932)));
  assert.deepEqual(m.grid,s.at(-1).grid);
  const diff=(x,k)=>((x.grid?.[k]??0)-(s[x.tick-2]?.grid?.[k]??0));
  const checks={samples:s.map(x=>pick(x,[...stateKeys,'layer','yard','position','speed','action','ground','animation','air','fly','climb','swim','fallback'])),
    events:r.events,bootstrap:r.bootstrap,guards:r.guards,solver:pick(r.solver,['indexed','mesh','shallow','tiles','activated','invalidated','steps','bypass','restored','scans','visits','remaining','unvisited']),dock:r.dock62,path:r.path,legacy:r.candidateKeys,motion:r.motion};
  cache[lane]??=checks;assert.deepEqual(checks,cache[lane],key);
  const states=[keys.join(','),...s.map(x=>keys.map(k=>x[k]).join(','))].join('\n')+'\n';
  const durations=[header,...s.map(x=>[x.tick,...counters.map(k=>diff(x,k)),...clocks.map(k=>Math.round(diff(x,k)*1000)),...times.map(k=>Math.round(x[k]*1000))].join(','))].join('\n')+'\n';
  put('raw/'+lane+'-states.csv',states);put('raw/'+key+'.csv',durations);
  meta[key]={...pick(m,['arm','lane','source','web','fixed','trace','driver','quality','dt','solver','proof','pins','noRescueWarp','ticks','fallback','physics','legacy','active','motion']),
   state:H(states),timing:H(durations),baselineDriver:m.baselineDriver,props:hash(s.map(x=>x.props)),save:hash(s.map(x=>x.save)),
   clock:[s[0].clock,s.at(-1).clock],masked:[Math.min(...s.map(x=>x.masked)),Math.max(...s.map(x=>x.masked))],
   grid:m.grid,privateEquality:hash(checks),guard:r.guards.guard,
   local:pick(r.guards.local,['stepBuilds','deferred','explicit','demand','maxAge']),restored:r.solver.restored};
 }
 put('native.json',meta);
}
const records=json('native.json'),seen={},drivers={},byRun={};
assert.deepEqual(Object.keys(records),order);
const num=x=>{assert(/^\d+$/.test(x)&&Number.isSafeInteger(+x));return +x};
for(const name of order){
 const [,lane,id]=name.split('-'),arm=id[0],m=records[name],under=lane==='lower';
 assert.equal(m.arm,arm);assert.equal(m.lane,lane);assert.equal(m.ticks,under?192:300);
 assert.deepEqual([m.source,m.web],hashes[arm]);assert.equal(m.fixed,fixed);
 assert(m.quality===2&&m.dt===1/60&&m.proof&&m.noRescueWarp&&!m.fallback&&m.solver===m.ticks&&m.restored===m.ticks);
 assert.deepEqual(m.pins,[true,true]);assert.equal(m.legacy,under?8:0);assert.equal(m.motion.legacy,m.legacy);
 assert.equal(m.physics,reference[lane][1]);assert.equal(m.trace,reference[lane][0]);
 assert.equal(m.baselineDriver,reference[lane][2]);
 if(arm==='A')assert.equal(m.driver,pinnedDriver[lane]);
 if(arm==='A')assert.equal(m.grid,null);else {
   const z=m.grid;
   assert(z.starts===1&&z.errors===0&&z.plans===m.guard.plans&&z.bins===932&&!z.disabled&&z.peakRows===43);
   assert(z.requests===z.received+Number(z.pending)&&z.hits+z.misses===z.plans*43&&z.peakBytes===12216);
 }
 assert(Math.abs(m.clock[1]-m.ticks/60)<1e-8&&m.clock[0]===1/60);
 const g=m.guard;
 assert(g.owned===7784&&g.dynamics===18&&g.kinematic===1395&&g.groups===37&&g.bodies===1414&&g.vehicles===5&&g.lifts===2&&
    g.fallbacks===0&&g.epoch===1&&g.checks===m.ticks+1&&g.plans+g.covered===g.checks&&g.plans===(under?20:121));
 assert(m.local.deferred+m.local.stepBuilds===m.ticks&&m.local.maxAge===59);
 const dkey=lane+arm;drivers[dkey]??=m.driver;assert.equal(drivers[dkey],m.driver);
 const same=pick(m,['trace','physics','state','privateEquality','props','save','clock','active','legacy','motion','local','guard']);
 seen[lane]??=same;assert.deepEqual(same,seen[lane]);
 const data=readText('raw/'+name+'.csv'),states=readText('raw/'+lane+'-states.csv');
 assert.equal(H(data),m.timing);assert.equal(H(states),m.state);
 const v=data.trimEnd().split('\n'),s=states.trimEnd().split('\n');
 assert.equal(v.shift(),header);assert.equal(s.shift(),keys.join(','));
 assert.equal(s.length,m.ticks);assert.equal(v.length,s.length);
 const rows=byRun[name]=[];
 for(let i=0;i<m.ticks;i++){
  const c=s[i].split(','),t=v[i].split(',').map(num),pose=c.pop();
  assert.equal(c.length,counts.length);assert.equal(t.shift(),i+1);const data=Object.fromEntries([...counters,...clocks].map(k=>[k,t.shift()]));assert.equal(t.length,times.length);assert(/^[0-9a-f]{24}$/.test(pose));
  const x={pose,...data,...Object.fromEntries(counts.map((k,j)=>[k,num(c[j])])),...Object.fromEntries(times.map((k,j)=>[k,t[j]]))};
  assert(x.health===100&&x.tick===i+1&&x.reads>0&&x.revoked===0&&x.solves===1&&x.outers===1&&x.bypass===0);
  assert(x.cpu>0&&x.sim>=x.game&&x.game>=x.world&&x.world>=x.inner&&x.inner>=x.solve&&x.sim>=x.rail+x.game+x.scene+x.school-3);
  if(arm==='A')assert(Object.values(data).every(v=>v===0));
  assert(x.masked<=(under?9582:9580));
  if(i)assert(x.masked<=rows.at(-1).masked);
  const expanded=!under&&i>=1?800:0;
  assert.equal(x.reused,1182*x.tick-expanded);assert.equal(x.scans,1414+232*x.tick+expanded);
  const diff=x.covered-(rows.at(-1)?.covered??0);assert([0,1].includes(diff));x.replan=diff===0;
  x.pre=x.world-x.inner;x.outer=x.sim-x.inner;x.other=x.sim-x.game-x.rail-x.scene-x.school;
  rows.push(x);
 }
 assert.deepEqual(m.active,[Math.min(...rows.map(x=>x.active)),Math.max(...rows.map(x=>x.active))]);
 assert.equal(hash(rows.map(x=>[x.tick,x.pose,under?'L-2':'L0',x.active,x.scans,x.reused,x.masked,'','wait',100])),m.trace);
 assert.equal(rows.at(-1).covered,g.covered);
 assert.deepEqual(m.masked,[rows.at(-1).masked,rows[0].masked]);
 for(const k of counters)assert.equal(rows.reduce((n,x)=>n+x[k],0),m.grid?.[k]??0);
 for(const k of clocks)assert(Math.abs(rows.reduce((n,x)=>n+x[k],0)/1000-(m.grid?.[k]??0))<.15);
 if(arm==='B'){
    for(const x of rows.slice(30))assert(x.hits+x.misses===(x.replan?43:0));
    const volume=rows.slice(30).reduce((n,x)=>n+x.volumeHit+x.volumeMiss,0);
    assert.equal(volume,under?157590:1503645);
 }
 if(!under)assert.equal(rows.slice(30).filter(x=>x.replan).length,106);
}

const quant=(v,p)=>v.toSorted((a,b)=>a-b)[Math.ceil(p*v.length)-1],avg=v=>v.reduce((a,b)=>a+b,0)/v.length;
const ms=v=>+(v/1000).toFixed(3);
function summarize(rows){
 assert.equal(rows.length%6,0);const six=[];
 for(let i=0;i<rows.length;i+=6)six.push(rows.slice(i,i+6).reduce((s,x)=>s+x.sim,0));
 const vs=rows.map(x=>x.sim),cpu=rows.map(x=>x.cpu);
 const replans=rows.filter(x=>x.replan),hits=rows.filter(x=>!x.replan);
 const measure=(r,k,q=.5)=>r.length?ms(quant(r.map(x=>x[k]),q)):null;
 const add=k=>rows.reduce((n,x)=>n+x[k],0);
 const summarizeGrid=add('hits')||add('misses')||add('received')?{
    ...Object.fromEntries(counters.map(k=>[k,add(k)])),...Object.fromEntries(clocks.map(k=>[k,ms(add(k))])),
    hitRate:+(add('hits')/Math.max(1,add('hits')+add('misses'))).toFixed(6),
    volumeRate:+(add('volumeHit')/Math.max(1,add('volumeHit')+add('volumeMiss'))).toFixed(6),
    medianPlan:measure(replans,'planMs'),p95Plan:measure(replans,'planMs',.95),maxPlan:measure(replans,'planMs',1),
    p95Apply:measure(rows.filter(x=>x.received),'applyMs',.95),p95Post:measure(rows.filter(x=>x.requests),'postMs',.95),
    pollMs:ms(add('poll')),pollMaxMs:measure(rows,'poll',1)
  }:null;
 const phases=Object.fromEntries(['rail','world','inner','pre','solve','index','game','controller','scene','school','outer','other']
   .map(k=>[k,measure(rows,k)]));
 return {n:rows.length,replans:replans.length,mean:ms(avg(vs)),p50:ms(quant(vs,.5)),p95:ms(quant(vs,.95)),p99:ms(quant(vs,.99)),
  max:ms(Math.max(...vs)),solveP95:measure(rows,'solve',.95),grid:summarizeGrid,sum6max:ms(Math.max(...six)),cpuMean:ms(avg(cpu)),cpuP95:ms(quant(cpu,.95)),sum6p95:ms(quant(six,.95)),
  queries:rows.reduce((s,x)=>s+x.reads,0),reads:quant(rows.map(x=>x.reads),.5),
  ...phases,replanP50:measure(replans,'pre'),replanP95:measure(replans,'pre',.95),coveredP50:measure(hits,'pre'),
  replanStep:measure(replans,'sim'),coveredStep:measure(hits,'sim')};
}
const individual=Object.fromEntries(order.map(k=>[k,summarize(byRun[k].slice(30))]));
const ranges={grass:['grass',30,300],stand:['grass',30,108],Q:['grass',108,156],walk:['grass',222,252],flight:['grass',270,300],
  lower:['lower',30,192],underStand:['lower',30,90],underWalk:['lower',90,180]};
const measures=['p50','p95','p99','mean','cpuMean','cpuP95','sum6p95','pre','inner','solve','solveP95','rail','replanP50','replanP95'];
function pair(rounds,lane,start,end){
 const both={};
 for(const arm of ['A','B'])both[arm]=summarize(rounds.flatMap(i=>[1,2].flatMap(j=>byRun[[i,lane,arm+j].join('-')].slice(start,end))));
 const {A,B}=both;assert.equal(A.queries,B.queries);assert.equal(A.replans,B.replans);
 return {A,B,savedPct:Object.fromEntries(measures.map(k=>[k,A[k]===null?null:+(100*(1-B[k]/A[k])).toFixed(2)]))};
}
const rounds={},pooled={},wins={};
for(const [key,r] of Object.entries(ranges)){
 pooled[key]=pair([1,2,3],...r);rounds[key]=[1,2,3].map(i=>pair([i],...r));
 wins[key]=Object.fromEntries(measures.map(k=>[k,rounds[key].filter(x=>x.savedPct[k]>0).length]));
}
const consistent=['grass','lower'].every(k=>['p50','p95','cpuMean'].every(m=>wins[k][m]===3))
 &&['Q','walk','flight','underWalk'].every(k=>wins[k].p95===3&&wins[k].sum6p95===3);
const summary={unit:'ms, nearest rank, 30 warmup ticks excluded per process, no rendering in six-step sums. Shared cloud, other tests may overlap',
 total:order.reduce((s,k)=>s+byRun[k].length,0),measured:order.reduce((s,k)=>s+individual[k].n,0),consistent,wins,pooled,rounds,individual};
assert(summary.total===5904&&summary.measured===5184);
put('summary.json',summary);
console.log('PASS',summary.total,'steps,',summary.measured,'measured, consistent',consistent);
for(const [k,{A,B}] of Object.entries(pooled))
 console.log(k,...['p50','p95','p99','cpuMean','sum6p95','solve'].map(m=>m+' '+A[m]+'/'+B[m]),'wins',wins[k].p50,wins[k].p95,wins[k].cpuMean);

