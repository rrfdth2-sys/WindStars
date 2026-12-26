// Run from this directory with Node 24, no browser, archives or private data needed.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import {check,decode} from './verify.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const n3=v=>+v.toFixed(3),mean=a=>n3(a.reduce((s,v)=>s+v,0)/a.length);
const stats={},logs={},meta={};
const tags=['q1-a1','a1','b1','b2','a2','a3','b3','trip'];
let end=0;
for(const tag of tags){
 const input=read('raw/'+tag+'.json'),d=JSON.parse(input),c=meta[tag]=d.config;
 const result=check(d),r=stats[tag]={sha256:sha(input),...result};
 assert.equal(c.tag,tag);
 if(tag!=='q1-a1'){
   assert.equal(c.driver,sha(read('pair.mjs')));
   assert.equal(c.observer,sha(read('monitor.mjs')));
 }
 assert.equal(c.version,['a1','a2','a3','q1-a1'].includes(tag)?65:69);
 assert.equal(c.quality,['a3','b3'].includes(tag)?2:1);
 assert.equal(c.variant,tag==='trip'?'depart':'station');
 assert.equal(c.pre.hasCoachGuard,c.version===69);
 assert.equal(c.assetSet,meta['q1-a1'].assetSet);
 assert.equal(c.assets,89);
 assert.equal(c.cpu,meta['q1-a1'].cpu);
 assert.equal(c.pre.engine,meta['q1-a1'].pre.engine);
 assert(Date.parse(c.start.utc)>end);end=Date.parse(c.end.utc);
 const frames=logs[tag]=decode(d);
 const extra=d.clicks.reduce((s,v)=>s+v.afterHandlerTree-v.initialTree,0);
 assert.equal(extra,r.outside,'out-of-frame index count '+tag);
 assert.equal(r.totalSteps,r.totalSolve);
 const held=new Set();
 for(const [event,key,trusted,serial,step] of d.keyboard){
   assert(!trusted);assert(['ControlLeft','KeyA','KeyD','KeyS','KeyW','KeyQ','KeyR','Space'].includes(key));
   const current=frames.find(f=>f.serial===serial);
   assert.equal(step,current.step);
   if(event==='keydown'){assert(!held.has(key));held.add(key)}
   else assert(event==='keyup'&&held.delete(key));
 }
 assert.equal(held.size,0);
 for(const [name,window] of Object.entries(r.windows)){
   const rows=frames.filter(s=>s.serial>=window.from&&s.serial<=window.to);
   assert.equal(window.n,rows.length);
   if(name==='calling')assert(rows.every(s=>s.active===106&&s.deck&&!s.door&&!s.lock));
   if(name==='open'||name==='seated')assert(rows.every(s=>s.parts===21808));
 }
}
function group(selected){
 const v=selected.map(t=>stats[t]);
 const times=key=>mean(v.map(r=>r.clicks.deploy[key]));
 const report={runs:selected};
 for(const k of ['clickRAF','downRAF','clickReady','handler','wait','firstSim','firstRapier','firstCPU','firstRender'])report[k]=times(k);
 report.call=mean(v.map(r=>r.clicks.passenger.clickReady));
 for(const key of ['platform','calling','docked','opening','open','board','seated','leave','closed','atDoor']){
   const m=v.map(r=>r.windows[key]);
   const a=selected.flatMap(t=>logs[t].filter(s=>s.serial>=stats[t].windows[key].from&&s.serial<=stats[t].windows[key].to));
   const sum=k=>a.reduce((s,r)=>s+r[k],0),p=k=>a.map(r=>r[k]).sort((x,y)=>x-y);
   const raf=p('raf'),steps=sum('steps');
   report[key]={frames:a.length,steps,solves:sum('solverCalls'),fps:n3(1000*a.length/sum('raf')),
     p50:raf[Math.ceil(.5*a.length)-1],p95:raf[Math.ceil(.95*a.length)-1],max:raf.at(-1),over100:raf.filter(v=>v>100).length,
     index:m.reduce((s,r)=>s+r.delta,0),perStep:n3(sum('sim')/steps),rapierPerStep:n3(sum('rapier')/steps),
     cpu:n3(sum('frame')/a.length),render:n3(sum('render')/a.length),draw:[p('draw')[0],p('draw').at(-1)],tri:[p('tri')[0],p('tri').at(-1)]};
 }
 return report;
}
const groups={A:group(['a1','a2']),B:group(['b1','b2']),high65:group(['a3']),high69:group(['b3'])};
const phases=[['run','version','quality','window','from','to','n','ms','fps','p50','p95','max','over100','steps','solves','treeDelta','treeInFrame','reads','avgSim','avgRapier','avgCPU','avgRender','avgSimStep','avgRapierStep','minForge','maxForge','minColliders','maxColliders','minDraw','maxDraw','minTri','maxTri']];
const events=[],runs={};
for(const tag of tags){
 const {windows,clicks,...info}=stats[tag],all=logs[tag];
 const sequence=Object.entries(windows).map(([name,r])=>[name,r.from,r.to]);
 for(const name of ['aisle','inside-refused','window','sit','stand','doorway','plate','plate-refused','safe','retract','depart']){
   const a=all.filter(row=>row.segment===name);if(a.length)sequence.push(['input-'+name,a[0].serial,a.at(-1).serial]);
 }
 for(const [name,a,b] of sequence){
   const w=all.filter(row=>row.serial>=a&&row.serial<=b),prev=all.find(s=>s.serial===a-1);
   assert(prev&&w.length===b-a+1);
   if(name.startsWith('input-'))assert(w.every(s=>s.segment===name.slice(6)));
   const n=w.length,sum=k=>w.reduce((s,r)=>s+r[k],0),range=k=>[Math.min(...w.map(r=>r[k])),Math.max(...w.map(r=>r[k]))];
   const t=w.map(s=>s.raf).sort((x,y)=>x-y),steps=sum('steps'),ms=sum('raf');
   phases.push([tag,info.version,info.quality,name,a,b,n,n3(ms),n3(1000*n/ms),t[Math.ceil(n*.5)-1],t[Math.ceil(n*.95)-1],t.at(-1),
    t.filter(v=>v>100).length,steps,sum('solverCalls'),w.at(-1).fullIndexes-prev.fullIndexes,sum('queryStepCalls')+sum('queryOtherCalls'),sum('reads'),
    ...['sim','rapier','frame','render'].map(k=>n3(sum(k)/n)),...['sim','rapier'].map(k=>steps?n3(sum(k)/steps):''),
    ...['active','parts','draw','tri'].flatMap(range)]);
 }
 for(const [label,o] of Object.entries(clicks)){
   if(!events.length)events.push(['run','version','quality','label',...Object.keys(o)]);
   events.push([tag,info.version,info.quality,label,...Object.values(o)]);
 }
 runs[tag]={...info,open:clicks.deploy,arrival:clicks.passenger.clickReady};
}
const outputs={'aggregate.json':JSON.stringify({groups,runs},null,2)+'\n'};
for(const [k,table] of Object.entries({phases,events})){
 assert(table.every(row=>row.length===table[0].length&&row.every(x=>Number.isFinite(x)||typeof x==='string'&&/^[A-Za-z0-9-]*$/.test(x))));
 outputs[k+'.csv']=table.map(row=>row.join(',')).join('\n')+'\n';
}
for(const [name,content] of Object.entries(outputs)){
 if(process.env.WRITE_REPORT==='1')write(name,content,{flag:'wx'});
 assert.equal(read(name,'utf8').replace(/\r\n/g,'\n'),content);
 console.log(name,content.length,sha(content));
}
console.log('Verified',tags.length,'runs including a preliminary trace and a separate departure');
