// Recalculate all timings from CSV files without the private game.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const dir=dirname(fileURLToPath(import.meta.url));
const get=k=>read(join(dir,k),'utf8'),json=k=>JSON.parse(get(k));
const sha=b=>createHash('sha256').update(b).digest('hex');
const build=json('build-on.json'),off=json('build-off.json'),reverse=json('build-reverse.json');
const A='e7e760101cc69290c3f646a91bc1e2a87b6508b70a48a72b2c2396f2835f9e3d';
const B='7708bb810d55eebb625d341ffe1a103e3ae22fb8d13dd47c95ccd421486e3cc8';
const W='d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406';
const V='e272704ede41a8cb9d8289b54da0f3875f268e4566ab4d24aa5c05ccaa189949';
const full='9e86dc1a5ad90286d8425d716555ef25ece6616aac01933f77868aa367cadf96';
assert.equal(sha(get('parked-desk.patch')),'9e5db815fb924d7de38be8218d782d2a293aa6577149ed7dcd83de6c4876b212');
for(const [i,b] of [build,off,reverse].entries()){
 assert.equal(b.baseCommit,'3196df181c9a7b7fb4c4e5f3a46300c5d47aafe6');
 assert.equal(b.baseSource,A);assert.equal(b.baseWeb.sha256,W);
 assert.equal(b.patch,sha(get('parked-desk.patch')));
 assert.equal(b.source,i===2?A:B);assert.equal(b.flags,i?33:34);
 assert.equal(b.web.sha256,[V,'96d73a6cf266e062b5cb6276597f9eefa6c0c4d41a94189686d71ec07984e3af',W][i]);
 assert.equal(b.mode,['on','off','reverse'][i]);assert.equal(b.identicalWeb,i===2);
 assert(b.typecheck&&b.scope===30&&b.guarded===6&&b.web.files===100&&b.identicalFixed===70&&
   b.identicalNonScript===70&&b.worldSourceIdentical&&b.roundTrip&&b.hostInputsRechecked&&b.graph===28);
}
const runs=json('native.json'),pilot=json('profile.json'),byRun={},trace={},drivers={};
const digest=x=>sha(JSON.stringify(x));
const header='tick,sim_us,cpu_us,rail_us,game_us,world_us,inner_us,solve_us,tree_us,index_us,controller_us,scene_us,school_us,';
function readOne(name,m,lane,arm,extra=false){
 assert.equal(m.lane,lane);assert.equal(m.arm,arm);assert.equal(m.source,arm==='A'?A:B);assert.equal(m.web,arm==='A'?W:V);
 assert.equal(m.fixed,full);assert.equal(m.quality,2);assert.equal(m.dt,1/60);
 assert(m.proof&&m.noRescueWarp&&!m.fallback&&m.solver===m.ticks&&m.pins.length===2&&m.pins.every(Boolean));
 assert.equal(m.ticks,lane==='lower'?192:300);
 const key=arm+'-'+lane;
 drivers[key]??=m.driver;assert.equal(drivers[key],m.driver);
 const data=get('raw/'+name+'.csv');assert.equal(sha(data),m.sha256);
 const lines=data.trimEnd().split('\n'),fields=lines.shift();
 assert.equal(fields,header+(extra?'prepare_us,points_us,body_us,scan_us,':'')+
  'reads,active,masked,full,scans,reused,revoked,'+(extra?'n,calls,blocked,':'')+'pose');
 const keys=fields.split(',');assert.equal(lines.length,m.ticks);
 const rows=lines.map((s,i)=>{
  const a=s.split(',');assert.equal(a.length,keys.length);assert(/^[a-f0-9]{24}$/.test(a.at(-1)));
  assert(a.slice(0,-1).every(v=>/^\d+$/.test(v)&&Number.isSafeInteger(+v)));
  const r=Object.fromEntries(keys.map((k,j)=>[k.endsWith('_us')?k.slice(0,-3):k,k==='pose'?a[j]:+a[j]]));
  assert.equal(r.tick,i+1);assert(r.cpu>0&&r.sim>=r.game&&r.game>=r.world&&r.world>=r.inner&&r.inner>=r.solve);
  assert(r.sim>=r.rail+r.game+r.scene+r.school-3);
  // The stock 62 guard rechecks 800 enlarged reaches on the second grass tick.
  const expanded=lane!=='lower'&&r.tick>=2?800:0;
  assert(r.reads>0&&r.active>=106&&r.active<7784&&r.revoked===0);
  assert.equal(r.reused,1182*r.tick-expanded);assert.equal(r.scans,1414+232*r.tick+expanded);
  if(extra){assert.equal(r.n,arm==='A'?304:0);assert.equal(r.calls,1);assert.equal(r.blocked,arm==='A'?0:7)}
  r.pre=r.world-r.inner;r.outside=r.sim-r.inner;r.player=r.game-r.world;
  r.rest=r.sim-r.game-r.rail-r.scene-r.school;return r;
 });
 assert.deepEqual(m.active,[Math.min(...rows.map(r=>r.active)),Math.max(...rows.map(r=>r.active))]);
 const lower=lane==='lower';
 if(lower)assert(m.legacy===8&&m.motion.restorable&&m.motion.walk>5&&m.motion.rise>2);
 else assert(m.legacy===0&&m.motion.walk>1&&m.motion.rise>3&&m.motion.flight>3&&m.motion.dash>2&&m.active[1]===2119);
 const observed=rows.map(r=>[r.tick,r.pose,lower?'L-2':'L0',r.active,r.scans,r.reused,r.masked,'','wait',100]);
 assert.equal(digest(observed),m.trace);
 const stable=[m.trace,m.physics,m.motion,digest(rows.map(r=>[r.pose,r.full,r.scans,r.reused,r.masked,r.active,r.reads+(arm==='B'?304:0)]))];
 const group=lower?'lower':'grass';
 trace[group]??=stable;assert.deepEqual(stable,trace[group],name);
 byRun[name]=rows;
}
for(const arm of ['A','B'])readOne('profile-'+arm,pilot[arm],'profile',arm,true);
assert.equal(Object.keys(runs).length,24);
const order=[];
for(const i of [1,2,3])for(const lane of ['lower','grass'])for(const id of ['A1','B1','B2','A2']){
 const k=[i,lane,id].join('-');readOne(k,runs[k],lane,id[0]);order.push(k);
}
assert.deepEqual(Object.keys(runs),order);
const ms=n=>+(n*.001).toFixed(3);
const quant=(a,q)=>a.toSorted((x,y)=>x-y)[Math.ceil(q*a.length)-1];
const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
const values=(a,k)=>a.map(r=>r[k]);
const mid=(a,k)=>ms(quant(values(a,k),.5));
function calc(rows){
 assert.equal(rows.length%6,0);
 const block=[];
 for(let i=0;i<rows.length;i+=6)block.push(rows.slice(i,i+6).reduce((x,y)=>x+y.sim,0));
 const v=values(rows,'sim'),cpu=values(rows,'cpu');
 return {n:rows.length,p50:ms(quant(v,.5)),p95:ms(quant(v,.95)),p99:ms(quant(v,.99)),max:ms(Math.max(...v)),mean:ms(avg(v)),
   cpuMean:ms(avg(cpu)),cpu95:ms(quant(cpu,.95)),sum6p50:ms(quant(block,.5)),sum6p95:ms(quant(block,.95)),
   reads:quant(values(rows,'reads'),.5),queries:rows.reduce((n,r)=>n+r.reads,0),
   ...Object.fromEntries(['outside','rail','pre','game','player','controller','inner','solve','index','scene','school','rest']
     .map(k=>[k,mid(rows,k)]))};
}
const round={},pooled={},individual={},detail={};
for(const arm of ['A','B']){
 const rows=byRun['profile-'+arm].slice(30,108);
 detail[arm]={...calc(rows),...Object.fromEntries(['prepare','points','body','scan'].map(k=>[k,mid(rows,k)]))};
}
for(const k of order)individual[k]=calc(byRun[k].slice(30));
const ranges={
 grass:['grass',30,300],idle:['grass',30,108],dash:['grass',108,156],walk:['grass',222,252],
 flight:['grass',270,300],lower:['lower',30,192],underIdle:['lower',30,90],underWalk:['lower',90,180]};
function pair(ids,lane,start,end){
 const x={};
 for(const arm of ['A','B'])x[arm]=calc(ids.flatMap(i=>[1,2].flatMap(j=>byRun[[i,lane,arm+j].join('-')].slice(start,end))));
 assert.equal(x.A.queries-x.B.queries,304*x.A.n);
 x.savingPct=Object.fromEntries(['p50','p95','p99','mean','cpuMean','rail','outside','sum6p95'].map(k=>[k,+(100*(1-x.B[k]/x.A[k])).toFixed(2)]));
 return x;
}
for(const [k,range] of Object.entries(ranges)){
 pooled[k]=pair([1,2,3],...range);round[k]=[1,2,3].map(i=>pair([i],...range));
}
const counts=Object.fromEntries(Object.entries(round).map(([k,a])=>[k,
 Object.fromEntries(Object.keys(a[0].savingPct).map(m=>[m,a.filter(r=>r.savingPct[m]>0).length]))]));
const consistent=['grass','lower'].every(k=>['p50','p95','cpuMean'].every(m=>counts[k][m]===3));
const result={scope:'Fresh process native replay. Microsecond CSV, ms summary, nearest-rank quantiles. First 30 ticks excluded. Six-step sums exclude rendering. No hardware inference.',
  order,total:order.reduce((s,k)=>s+byRun[k].length,0),measured:order.reduce((s,k)=>s+individual[k].n,0),
  consistent,counts,detail,pooled,round,individual};
console.log(JSON.stringify({total:result.total,measured:result.measured,consistent,counts},null,1));
for(const [k,x] of Object.entries(pooled))console.log(k,...['p50','p95','mean','cpuMean','rail','outside'].map(m=>x.A[m]+' / '+x.B[m]),x.savingPct.p50);
if(process.argv[2]==='--write')write(join(dir,'summary.json'),JSON.stringify(result,null,1)+'\n',{flag:'wx'});
else assert.deepEqual(json('summary.json'),result);

