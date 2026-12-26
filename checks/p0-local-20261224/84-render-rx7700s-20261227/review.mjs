// node review.mjs [trace.json]  (Node 22+). No browser, packages or private input required.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
const trace=JSON.parse(read(process.argv[2]??'trace.json','utf8'));
const avg=a=>round(a.reduce((s,x)=>s+x,0)/a.length),sum=a=>a.reduce((s,x)=>s+x,0);
const round=n=>+n.toFixed(4),q=(a,p)=>a.slice().sort((x,y)=>x-y)[Math.ceil(a.length*p)-1];
const stats=(v)=>({mean:avg(v),p50:q(v,.5),p95:q(v,.95),max:Math.max(...v)});
const field=(rows,cols,k)=>{let j=cols.indexOf(k);assert(j>=0,k);return rows.map(r=>r[j])};
function test(t){
 assert(t.schema===1&&t.web==='809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a');
 assert(t.errors===0&&t.fresh&&t.assets===89&&t.q===1&&t.dpr===1&&t.scale===1&&t.scene.forgeRegions===10&&t.scene.forgeParts===52211);
 assert.deepEqual(t.resolution,[1280,720]);assert(t.png.length===3&&t.png.every(x=>/^[a-f0-9]{64}$/.test(x)));
 const {rows:a,columns:c}=t.native,at=k=>field(a,c,k);
 const continuous=(rows,cols)=>rows.every((r,i)=>r.length===cols.length&&r.every(Number.isFinite)&&r[0]===rows[0][0]+i);
 assert(a.length===96&&continuous(a,c)&&a.at(-1)[0]+1===t.native.end);
 for(const k of ['frame','render','draw','tri','nextRAF'])assert(at(k).every(v=>v>0));
 const ms=at('nextRAF');
 const o={fps:round(1000*a.length/sum(ms)),intervals:a.length,slow:ms.filter(x=>x>100).length,stepTotal:sum(at('steps')),native:{},profile:t.profiler.inclusive};
 for(const k of c.slice(2))o.native[k]=stats(at(k));
 o.native.other=stats(a.map((r,i)=>round(at('frame')[i]-at('render')[i]-at('sim')[i])));
 const counts={passes:42,counts:9,matrix:5,turn:51,walk:24,walkedPasses:24,walkedCounts:6};
 for(const [name,n] of Object.entries(counts)){
  const z=t.samples[name],cols=t[z.mode+'Cols'],rows=z.rows,key=k=>field(rows,cols,k);
  assert(continuous(rows,cols)&&rows.length===n);
  let w=o[name]={frames:n,first:rows[0][0],last:rows.at(-1)[0],metresXZ:z.metresXZ};
  if(z.mode==='time'){
   for(const k of cols.slice(1))w[k]=avg(key(k));
   for(const k of ['screen_gpuMs','mirror_gpuMs','screen_draw','mirror_draw'])assert(key(k).every(v=>v>0));
   w.gpuPair=stats(rows.map((r,i)=>round(key('screen_gpuMs')[i]+key('mirror_gpuMs')[i])));
   w.matrixPair=stats(rows.map((r,i)=>round(key('screen_matrixMs')[i]+key('mirror_matrixMs')[i])));
  }else if(z.mode==='count'){
   for(const k of cols.slice(1))w[k]=avg(key(k));
   for(let i=0;i<n;i++){
    assert(sum(['drawElements','drawArrays','drawArraysInstanced','drawElementsInstanced'].map(k=>key(k)[i]))===key('draw')[i]);
    assert(key('screen_tested')[i]>=key('screen_culled')[i]&&key('mirror_tested')[i]>=key('mirror_culled')[i]);
   }
   w.moveEvents=sum(key('moves'));w.hudNoOp=sum(key('hudSame'));w.hudTotal=sum(key('hudWrites'));
  }else {
   assert(z.mode==='matrix');
   assert(key('members').every(v=>v===t.scene.nodes)&&key('screenChanged').every(v=>v===1)&&new Set(key('node')).size===1);
   w.same=sum(key('members'))-sum(key('screenChanged'));w.compared=sum(key('members'));w.node=key('node')[0];
  }
 }
 assert(o.turn.moveEvents===12&&o.walk.metresXZ>3);
 return o;
}
const verified=test(trace);
for(const f of [x=>x.native.rows[0][0]++,x=>x.samples.passes.rows[0][x.timeCols.indexOf('screen_gpuMs')]=0,x=>x.samples.walk.rows[1][2]++,x=>x.samples.matrix.rows[1][4]++]){
 const broken=structuredClone(trace);f(broken);assert.throws(()=>test(broken));
}
if(process.argv[2]===undefined)for(const [name,digest] of Object.entries(trace.checks)){
 assert(/^(guard\.py|visit\.mjs|observe\.mjs)$/.test(name));
 assert.equal(createHash('sha256').update(read(name)).digest('hex'),digest,name);
}
console.log(JSON.stringify(verified,null,2));
