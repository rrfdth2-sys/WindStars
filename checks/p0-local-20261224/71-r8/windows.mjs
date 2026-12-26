// Descriptive follow-up on existing traces. Do not rerun, reweight or exclude outliers.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const dir=dirname(fileURLToPath(import.meta.url)),get=k=>read(join(dir,k),'utf8');
const H=x=>createHash('sha256').update(x).digest('hex');
assert.equal(H(get('grid71.patch')),JSON.parse(get('build-on.json')).patch);
const meta=JSON.parse(get('native.json')),main=JSON.parse(get('summary.json'));
const csv=(name,key)=>{
 const file=get('raw/'+name+'.csv');assert.equal(H(file),key);
 const [header,...rows]=file.trimEnd().split('\n'),keys=header.split(',').map(k=>k.replace('_us',''));
 return rows.map(x=>Object.fromEntries(x.split(',').map((v,i)=>[keys[i],keys[i]==='pose'?v:+v])));
};
const source=Object.entries(meta).map(([id,m])=>{
 const state=csv(m.lane+'-states',m.state);
 return {id,arm:m.arm,lane:m.lane,rows:csv(id,m.timing).map((x,i)=>({...state[i],...x}))};
});
const sum=v=>v.reduce((s,x)=>s+x,0),ms=u=>+(u/1000).toFixed(3);
function measure(v){
 const x=v.toSorted((a,b)=>a-b),p=f=>ms(x[Math.ceil(x.length*f)-1]);
 return {n:v.length,p50:p(.5),p95:p(.95),max:p(1),mean:ms(sum(v)/v.length)};
}
const slices={grass:['grass',31,300],lower:['lower',31,192],Q:['grass',109,156],walk:['grass',223,252],flight:['grass',271,300],underWalk:['lower',91,180]};
const groups={},q={};
for(const [tag,[lane,first,last]] of Object.entries(slices)){
 groups[tag]={};assert.equal((last-first+1)%6,0);
 for(const arm of ['A','B']){
   const runs=source.filter(r=>r.arm===arm&&r.lane===lane);assert.equal(runs.length,6);
   const cpu=[],wall=[];
   for(const run of runs)for(let j=first-1;j<last;j+=6){
     const r=run.rows.slice(j,j+6);assert.equal(r.length,6);assert.equal(r[0].tick,j+1);
     cpu.push(sum(r.map(x=>x.cpu)));wall.push(sum(r.map(x=>x.sim)));
   }
   const d=groups[tag][arm]={cpu:measure(cpu),wall:measure(wall)};
   assert.equal(d.wall.p95,main.pooled[tag][arm].sum6p95);
 }
}
for(const arm of ['A','B']){
 const s=source.filter(r=>r.arm===arm&&r.lane==='grass').map(r=>r.rows.slice(108,156));
 const ticks=s[0].filter((x,i)=>i>0&&x.active!==s[0][i-1].active).map(x=>x.tick);
 assert.deepEqual(ticks,[120,122,123,124]);
 const from=ticks[0],to=ticks.at(-1),r=s.flat();
 const expand=r.filter(x=>x.tick>=from&&x.tick<=to),outside=r.filter(x=>x.tick<from||x.tick>to);
 const stages=Object.fromEntries(Object.entries({expand,outside}).map(([k,v])=>[k,Object.fromEntries(
  ['sim','cpu','solve','rail','index','world','inner'].map(key=>[key,measure(v.map(x=>x[key]))]))]));
 const top=r.toSorted((a,b)=>b.sim-a.sim).slice(0,Math.ceil(r.length*.05));
 const range=Array.from({length:to-from+1},(_,i)=>from+i).map(t=>{
   const x=r.filter(y=>y.tick===t);assert.equal(x.length,6);
   const first=x[0];assert(x.every(y=>y.active===first.active&&y.masked===first.masked));
   return {tick:t,active:first.active,masked:first.masked,meanHits:sum(x.map(y=>y.hits))/x.length,meanMisses:sum(x.map(y=>y.misses))/x.length,reads:first.reads,
    ...Object.fromEntries(['cpu','sim','solve','rail','index'].map(k=>[k+'P50',measure(x.map(y=>y[k])).p50]))};
 });
 q[arm]={from,to,total:r.length,top5Count:top.length,top5InRange:top.filter(x=>x.tick>=from&&x.tick<=to).length,range,stages};
}
const report={scope:'Post hoc, shared cloud. Time windows describe the captured data only. No attribution or new trial. CPU groups contain six consecutive native thread samples, no renderer.',unit:'ms',groups,q};
const text=JSON.stringify(report,null,1)+'\n';
if(process.argv[2]==='--export')write(join(dir,'windows.json'),text,{flag:'wx'});
assert.equal(H(get('windows.json')),H(text));
for(const key of ['grass','lower','Q'])console.log(key,groups[key].A.cpu,groups[key].B.cpu);
for(const arm of ['A','B'])console.log(arm,q[arm].top5InRange,'of',q[arm].top5Count,q[arm].stages.expand.cpu,q[arm].stages.outside.cpu);
