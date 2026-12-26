// Run inside the authorized private workspace. Emit aggregates and timing columns only.
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {compare,order,sum} from './stats.mjs';
process.umask(0o077);
const [work,output]=process.argv.slice(2).map(k=>resolve(k)),get=p=>JSON.parse(read(join(work,p)));
const A=get('off/verification.json'),B=get('on/verification.json');
const hash=a=>createHash('sha256').update(JSON.stringify(a)).digest('hex');
const us=x=>Math.round(x*1000);
const save=(p,d)=>write(join(output,p),typeof d==='string'?d:JSON.stringify(d,null,2)+'\n',{flag:'wx'});
const csv=(p,rows)=>save(p,rows.map(r=>r.join(',')).join('\n')+'\n');
const same=(x,y)=>assert.deepEqual(x,y);
const pick=(x,names)=>Object.fromEntries(names.map(k=>[k,x[k]]));
function native(short){
 const logs=order.map(id=>get((short?'short':'')+id+'/private.json')),ref=logs[0];
 const from=short?25:687,to=short?156:1377,start=short?37:699,end=start+63;
 const text=['tick','position','phase','dist','v','seat','clock','heads','shapes','body72','permitted','fixed','point','lock','door','ground','active','parts','fallback','controls','speed','gap','health','animation'];
 const stats=logs.map((r,i)=>{
   const trial=i===1||i===2;assert(r.arm77===order[i][0]&&r.lane77===(short?'matched':'timed'));
   assert.equal(r.source,(trial?B:A).buildSource);assert.equal(r.state,'PASS_RIDE');assert.equal(r.ticks,short?156:1932);
   same(r.path,ref.path);same(r.end72,ref.end72);assert.equal(r.end72.legacy,8);
   if(!short){
     same(r.audit67,ref.audit67);same(r.firstFallback,ref.firstFallback);
     assert(r.firstFallback.tick===1645&&r.firstFallback.why==='new-attachment'&&r.firstFallback.active===7784);
     assert(r.samples.slice(1902).length===30&&r.samples.slice(1902).every(t=>t.dist===r.samples[1901].dist&&t.v===0&&t.lock&&!t.door));
   }
   const remote=[],changes=[];
   for(const [j,s] of r.samples.entries()){
     const a=ref.samples[j];same(pick(s,text),pick(a,text));assert(s.solves===1&&s.outers===1&&s.tick===j+1);
     if(!s.writes)continue;
     const quiet=trial&&s.tick>=start&&s.tick<=end;
     if(s.writes.enable||s.writes.disable)changes.push([s.tick,s.writes]);
     if(quiet){
       remote.push(s.tick);assert(s.enabled.every(b=>!b));same(s.actual,r.samples[start-2].actual);
       assert(!s.writes.nextP&&!s.writes.nextQ&&!s.writes.atP&&!s.writes.atQ);
     }else{same(s.actual,a.actual);same(s.enabled,a.enabled)}
     if(s.tick>=from&&s.tick<=to)assert(s.active===106&&!s.fallback&&s.ground&&s.deck!==false&&!s.door&&!s.lock&&s.phase==='calling'&&s.parts===21793);
   }
   assert(remote.length===(trial?64:0));
   if(trial)assert(changes.length===2&&changes[0][0]===start&&changes[0][1].disable===2&&changes[1][0]===end+1&&changes[1][1].enable===2);
   const slice=r.samples.slice(from-1,to);
   return {id:order[i],state:hash(r.samples.map(s=>pick(s,text))),test:r.test,steps:r.ticks,solves:r.solver.steps,
    emptySteps:slice.length,remoteSteps:remote.length,changes,minActive:Math.min(...slice.map(x=>x.active)),maxActive:Math.max(...slice.map(x=>x.active)),
    pose:hash(r.samples.map(x=>x.actual)),postWake:hash(r.samples.slice(end).map(x=>x.actual)),legacy:r.end72.legacy};
 });
 const rows=[];
 for(let j=from;j<=to;j++){
   rows.push([j,...logs.flatMap(r=>{
    const s=r.samples[j-1],w=s.writes;
    return [s.solves,s.trees,s.reads,w.nextP+w.nextQ+w.atP+w.atQ,us(s.cpu77),us(s.sim),us(s.tree)];
   })]);
 }
 csv(short?'matched.csv':'native.csv',rows);
 const out={stats,path:ref.path,service:ref.end72,segment:{startS:ref.samples[start-2].dist,endS:ref.samples[end-1].dist,endV:ref.samples[end-1].v,
    movement:ref.samples[end-1].dist-ref.samples[start-2].dist,headChecks:ref.samples[end-1].heads-ref.samples[start-2].heads,
    shapeChecks:ref.samples[end-1].shapes-ref.samples[start-2].shapes},motion:compare(rows,start,end),withWake:compare(rows,start,end+1),
    recall:compare(rows,from,to)};
 if(!short){
   out.steady=compare(rows,717,1346);out.contacts=ref.audit67;out.guard=ref.firstFallback;
   out.rider=logs.map(r=>{const t=r.samples.slice(1680,1872);return {trees:sum(t.map(s=>s.trees)),reads:sum(t.map(s=>s.reads)),
      steps:t.length,solves:sum(t.map(s=>s.solves)),min:Math.min(...t.map(s=>s.active)),lock:t.every(s=>s.lock&&!s.door&&s.seat==='seated'&&!s.cap)}});
 }
 save(short?'matched.json':'native.json',out);
}
function web(){
 const data=order.map(id=>get('web'+id+'/run/station.json')),ref=data[0].trace.frames;
 const fields=['steps','solves','permitted','v','dist','heads','shapes','safe','point','phase','brake','draw','active','parts','seat','door','capsule','ground','deck','lock','bypass'];
 const traces=data.map((r,i)=>{
  assert.equal(r.web,(i===1||i===2?B:A).manifest.sha256);
  const {frames:f,clicks:c}=r.trace;
  assert(r.start.visible&&r.start.canCall&&r.start.receiver&&r.start.offline&&r.start.quality===0&&r.start.unselected&&r.start.legacy===8&&r.protectedKeys===8&&r.fresh&&r.assets===88&&!r.errors.length);
  assert(c.length===1&&c[0].trusted&&c[0].name==='passenger'&&c[0].post===21793);
  assert(f.length>=22);
  for(let k=0;k<22;k++){
    const s=f[k];assert(s.permitted===(k+1)*6&&s.steps===6&&s.solves===6&&s.safe&&s.deck&&s.active===106&&!s.fallback&&!s.hold&&!s.door&&s.draw>0&&s.tri>0);
    same(pick(s,fields),pick(ref[k],fields));
  }
  return {id:order[i],build:r.web,browser:r.browser,assets:r.assets,quality:r.start.quality,viewport:r.viewport,legacy:r.protectedKeys,
     state:hash(f.slice(0,22).map(s=>pick(s,fields))),frames:f.length,draw:f[0].draw,maxTriangleDelta:Math.max(...f.slice(0,22).map((s,k)=>Math.abs(s.tri-ref[k].tri))),
     trusted:c[0].trusted,begin:c[0].tree,end:f[21].full,clickMs:us(c[0].end-c[0].begin)/1000};
 });
 const rows=[];
 for(let j=1;j<=20;j++)rows.push([j+1,...data.flatMap(r=>{
   const f=r.trace.frames,x=f[j];return [x.solves,x.full-f[j-1].full,x.reads,us(x.cpu),us(f[j+1].ms),us(x.sim),us(x.solve)];
 })]);
 csv('web.csv',rows);
 save('web.json',{traces,withWake:compare(rows,3,13,true),running:compare(rows,2,21,true),bounds:ref.slice(1,14).map(s=>[s.permitted,s.dist,s.v,s.heads,s.shapes])});
}
function safety(){
 const checks={};
 for(const id of ['pointA','pointB','hazardA','hazardB','nearB','unknownB','pinB','faultB','stopB']){
   const r=get(id+'/private.json'),{hiddenSteps,wells,minPlayerM,minMineM,...other}=r.check77;
   assert(r.state==='PASS_RIDE'&&r.end72.legacy===8&&r.end72.buffer.every(Boolean)&&!r.end72.door);
   assert.equal(r.source,(id.endsWith('B')?B:A).buildSource);
   checks[id]={...other,animationSteps:hiddenSteps,rehits:wells,...(hiddenSteps?{minPlayerM,minMineM}:{}),result:r.end72};
 }
 for(const id of ['point','hazard'])for(const key of ['matrices','owners','occupation','result'])same(checks[id+'A'][key],checks[id+'B'][key]);
 save('safety.json',checks);
}
for(const mode of process.argv.slice(4)){
 if(mode==='web')web();else if(mode==='safety')safety();else{assert(['matched','native'].includes(mode));native(mode==='matched')}
 console.log('verified',mode);
}
