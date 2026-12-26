// Public, offline check. No world, player saves, credentials or dependencies.
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
const file=f=>read(new URL(f,import.meta.url),'utf8');
const sha=s=>createHash('sha256').update(s).digest('hex');
const r=JSON.parse(file('native.json')),raw=file('timing.tsv'),patch=file('coach-on-65.patch');
assert.equal(r.stage.patch,sha(patch));assert.equal(r.timingSha256,sha(raw));
assert.deepEqual([...patch.matchAll(/^diff --git a\/(\S+) b\/\1$/gm)].map(m=>m[1]),r.stage.changed.map(c=>c.path));
assert.deepEqual(r.order,['A1','B1','B2','A2']);
assert.equal(r.stage.base,'e7e760101cc69290c3f646a91bc1e2a87b6508b70a48a72b2c2396f2835f9e3d');
assert(r.stage.forwardReverseForward&&r.stage.typecheck&&r.stage.saveCases===30);
const a=r.same.contacts;
assert(a.walk+a.carried===617&&a.checks===16*a.walk&&a.penetrations===0&&!a.ungrounded&&a.minM>0&&a.removed===15);
assert(r.same.legacy===8&&r.same.worldSteps===2444&&!r.same.warp&&r.same.driftM<.005&&r.same.seatQueue===0);
assert.deepEqual(r.same.buffers,[true,true]);
const [header,...rows]=raw.trim().split('\n');
assert.equal(header,'run\ttick\tsim_us\tworld_us\tsolve_us\ttrees\treads\tactive');
assert.equal(rows.length,1066*4);
const near=(x,y)=>assert(Math.abs(x-y)<=.00056,[x,y].join(' vs ')); // μs trace, 0.1 μs summary
const totals={A:[],B:[]};
for(const [index,name] of r.order.entries()){
 const b=name[0]==='B',run=r.runs[name];
 const trace=rows.slice(index*1066,(index+1)*1066).map((line,k)=>{
   const [arm,...fields]=line.split('\t');assert.equal(arm,name);assert.equal(fields.length,7);
   const [tick,sim,world,solve,trees,reads,active]=fields.map(Number);
   assert(fields.every(x=>/^\d+$/.test(x))&&tick===1379+k&&sim>=world&&world>=solve&&solve>0);
   assert.equal(active,b?(tick>=2184&&tick<=2280?1164:106):7784);
   return {tick,sim:sim/1000,world:world/1000,solve:solve/1000,trees,reads,active};
 });
 assert.equal(run.atOpen.active,b?106:7784);
 assert.equal(run.firstFallback,b?null:'dock55-owner');assert.equal(run.bypass,b?0:1066);
 if(b)assert(run.gate.epoch===2&&run.gate.refusals===2&&run.gate.rebinds===2&&!run.gate.open&&run.gate.count===1);
 near(run.deployMs+trace[0].sim,run.deployPlusStepMs);
 for(const [key,start,end] of [['first',1379,1379],['open',1380,1995],['after',1996,2444],['all',1379,2444]]){
   const s=trace.slice(start-1379,end-1378),x=run[key];
   assert.deepEqual([x.from,x.to,x.n],[start,end,s.length]);
   for(const k of ['trees','reads'])assert.equal(x[k],s.reduce((p,row)=>p+row[k],0));
   for(const k of ['sim','world','solve']){
     const vals=s.map(row=>row[k]).sort((a,b)=>a-b);
     near(x[k].mean,vals.reduce((p,v)=>p+v,0)/s.length);
     for(const pc of [50,95])near(x[k]['p'+pc],vals[Math.ceil(s.length*pc/100)-1]);
   }
 }
 totals[name[0]].push(...trace);
}
const results={};
for(const key of ['sim','world','solve','trees','reads']){
 const [A,B]=['A','B'].map(k=>totals[k].reduce((p,row)=>p+row[key],0)/(['trees','reads'].includes(key)?2:totals[k].length));
 results[key]={A:+A.toFixed(4),B:+B.toFixed(4),changePct:+(100*(B/A-1)).toFixed(2)};
}
console.log('PASS 4264 native samples. Mean ms/step or count/run, ticks 1379–2444',results);
