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
 B:['5cbf34a311462f52ffb830ac423a5d686d4c602ad0fadf809f020a2b0d475aa3','c8aee72f3d125fa225f8f9f94ab0302660bdf12a96a2af72407020d6cd851898']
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
const patch=H(readText('contacts.patch'));
assert.equal(patch,'8300e40ba92a66e91968426f2bc58edc23addabef2e47b9d27e05e71a5c8422c');
for(const [mode,arm] of Object.entries(modes)){
 const b=json('build-'+mode+'.json');
 assert.equal(b.baseCommit,'3196df181c9a7b7fb4c4e5f3a46300c5d47aafe6');
 assert.deepEqual([b.baseSource,b.baseWeb.sha256],hashes.A);assert.equal(b.patch,patch);
 assert.deepEqual([b.source,b.web.sha256],hashes[arm]);assert.equal(b.flags,33);assert.equal(b.mode,mode);
 assert.equal(b.identicalWeb,arm==='A');assert.equal(b.changes.length,3);
 assert.deepEqual(b.changes.map(x=>x.path),['src/world/local-index.ts','src/world/sealed-cells.ts','src/world/solver-regions.ts']);
 assert(b.typecheck&&b.scope===30&&b.guarded===6&&b.web.files===100&&b.identicalFixed===70&&
   b.identicalNonScript===70&&b.worldSourceIdentical&&b.roundTrip&&b.hostInputsRechecked&&b.graph===28);
}
const pinnedDriver={grass:'438096e6126c9b1736318d1b0c072611ff076f6ec75307e098441b775747e5ba',
 lower:'1e249966d03da732b9c2c49f6bc442f90cc5da1a32b48be3a6b601c8baddbf0d'};
const counts=['tick','reads','active','original70','full','scans','reused','revoked','covered','hot','solves','outers','trees','bypass','health'];
const times=['sim','cpu','rail','game','world','inner','solve','tree','index','controller','scene','school'];
const order=[];for(const i of [1,2,3])for(const lane of ['lower','grass'])for(const id of ['A1','B1','B2','A2'])order.push([i,lane,id].join('-'));
const pick=(x,fields)=>Object.fromEntries(fields.map(k=>[k,x[k]]));
const header=['tick','extra70',...times.map(k=>k+'_us')].join(',');
const keys=[...counts,'pose'];
const stateKeys=[...keys,'props70','save70','clock70'];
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
  assert(s.every((x,i)=>!x.reject70&&x.masked===x.original70+x.extra70&&
    (arm==='A'?x.extra70===0:x.extra70>0)&&Math.abs(x.clock70-(i+1)/60)<1e-8));
  assert(arm==='A'||r.solver.paths70===1395&&r.solver.eligible70===s.length&&r.solver.reject70==='');
  const checks={samples:s.map(x=>pick(x,[...stateKeys,'layer','yard','position','speed','action','ground','animation','air','fly','climb','swim','fallback'])),
    events:r.events,bootstrap:r.bootstrap,guards:r.guards,solver:pick(r.solver,['indexed','mesh','shallow','tiles','activated','invalidated','steps','bypass','restored','scans','visits','remaining','unvisited']),dock:r.dock62,path:r.path,legacy:r.candidateKeys,motion:r.motion};
  cache[lane]??=checks;assert.deepEqual(checks,cache[lane],key);
  const states=[keys.join(','),...s.map(x=>keys.map(k=>x[k]).join(','))].join('\n')+'\n';
  const durations=[header,...s.map(x=>[x.tick,x.extra70,...times.map(k=>Math.round(x[k]*1000))].join(','))].join('\n')+'\n';
  put('raw/'+lane+'-states.csv',states);put('raw/'+key+'.csv',durations);
  meta[key]={...pick(m,['arm','lane','source','web','fixed','trace','driver','quality','dt','solver','proof','pins','noRescueWarp','ticks','fallback','physics','legacy','active','motion']),
   state:H(states),timing:H(durations),baselineDriver:m.baselineDriver,props:hash(s.map(x=>x.props70)),save:hash(s.map(x=>x.save70)),
   clock:[s[0].clock70,s.at(-1).clock70],masked:[Math.min(...s.map(x=>x.masked)),Math.max(...s.map(x=>x.masked))],
   extra:[Math.min(...s.map(x=>x.extra70)),Math.max(...s.map(x=>x.extra70))],eligibility:r.solver.eligible70??0,privateEquality:hash(checks),guard:r.guards.guard,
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
 assert.equal(m.eligibility,arm==='B'?m.ticks:0);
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
  assert.equal(c.length,counts.length);assert.equal(t.shift(),i+1);const extra70=t.shift();assert.equal(t.length,times.length);assert(/^[0-9a-f]{24}$/.test(pose));
  const x={pose,extra70,...Object.fromEntries(counts.map((k,j)=>[k,num(c[j])])),...Object.fromEntries(times.map((k,j)=>[k,t[j]]))};
  assert(x.health===100&&x.tick===i+1&&x.reads>0&&x.revoked===0&&x.solves===1&&x.outers===1&&x.bypass===0);
  assert(x.cpu>0&&x.sim>=x.game&&x.game>=x.world&&x.world>=x.inner&&x.inner>=x.solve&&x.sim>=x.rail+x.game+x.scene+x.school-3);
  assert(arm==='A'?extra70===0:extra70>0);
  x.masked=x.original70+extra70;
  assert(x.masked<=(under?9582:9580));
  if(i)assert(x.masked<=rows.at(-1).masked&&x.original70<=rows.at(-1).original70);
  const expanded=!under&&i>=1?800:0;
  assert.equal(x.reused,1182*x.tick-expanded);assert.equal(x.scans,1414+232*x.tick+expanded);
  const diff=x.covered-(rows.at(-1)?.covered??0);assert([0,1].includes(diff));x.replan=diff===0;
  x.pre=x.world-x.inner;x.outer=x.sim-x.inner;x.other=x.sim-x.game-x.rail-x.scene-x.school;
  rows.push(x);
 }
 assert.deepEqual(m.active,[Math.min(...rows.map(x=>x.active)),Math.max(...rows.map(x=>x.active))]);
 assert.equal(hash(rows.map(x=>[x.tick,x.pose,under?'L-2':'L0',x.active,x.scans,x.reused,x.original70,'','wait',100])),m.trace);
 assert.equal(rows.at(-1).covered,g.covered);
 assert.deepEqual(m.masked,[rows.at(-1).masked,rows[0].masked]);
 assert.deepEqual(m.extra,[Math.min(...rows.map(x=>x.extra70)),Math.max(...rows.map(x=>x.extra70))]);
 assert.equal(rows[29].extra70,arm==='A'?0:under?3369:3372);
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
 const phases=Object.fromEntries(['rail','world','inner','pre','solve','index','game','controller','scene','school','outer','other']
   .map(k=>[k,measure(rows,k)]));
 return {n:rows.length,replans:replans.length,mean:ms(avg(vs)),p50:ms(quant(vs,.5)),p95:ms(quant(vs,.95)),p99:ms(quant(vs,.99)),
  max:ms(Math.max(...vs)),solveP95:measure(rows,'solve',.95),extraMin:Math.min(...rows.map(x=>x.extra70)),
  extraMax:Math.max(...rows.map(x=>x.extra70)),extraMean:+avg(rows.map(x=>x.extra70)).toFixed(2),cpuMean:ms(avg(cpu)),cpuP95:ms(quant(cpu,.95)),sum6p95:ms(quant(six,.95)),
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

