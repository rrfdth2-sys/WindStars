// Recompute startup-inclusive vs warm accounting and attribute only measured segments.
// Latency includes time waiting for event delivery. No causal claim about stalls.
import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
const get=k=>read(new URL('./'+k,import.meta.url),'utf8'),json=k=>JSON.parse(get(k));
const meta=json('native.json'),summary=json('summary.json');
const sha=x=>createHash('sha256').update(x).digest('hex');
const round=x=>+x.toFixed(3),ms=x=>round(x/1000),sum=x=>x.reduce((s,v)=>s+v,0);
function csv(name,hash){
 const file=get('raw/'+name+'.csv');assert.equal(sha(file),hash);
 const [head,...records]=file.trimEnd().split('\n'),keys=head.split(',').map(k=>k.replace(/_us$/,''));
 return records.map(r=>Object.fromEntries(r.split(',').map((v,i)=>[keys[i],keys[i]==='pose'?v:+v])));
}
function latency(values){
 if(!values.length)return null;
 const sorted=values.toSorted((a,b)=>a-b),at=p=>ms(sorted[Math.ceil(sorted.length*p)-1]);
 return {n:values.length,mean:ms(sum(values)/values.length),p50:at(.5),p95:at(.95),max:at(1)};
}
const rows=Object.entries(meta).flatMap(([id,m])=>{
 const states=csv(m.lane+'-states',m.state);
 return csv(id,m.timing).map((x,i)=>({...states[i],...x,id,arm:m.arm,lane:m.lane,
   replan:i===0||states[i].covered===states[i-1].covered}));
});
const overhead=rs=>{
 const n=k=>sum(rs.map(x=>x[k]));
 const measure=(k,v)=>latency(rs.filter(x=>x[k]).map(x=>x[v]));
 return {steps:rs.length,hits:n('hits'),misses:n('misses'),ratePct:round(100*n('hits')/(n('hits')+n('misses'))),
  coveragePct:round(100*n('volumeHit')/(n('volumeMiss')+n('volumeHit'))),
  requests:n('requests'),received:n('received'),discardedRows:n('discarded'),acceptedRows:n('ready'),
  changeInOutstandingBatches:n('requests')-n('received'),expired:n('expired'),late:n('late'),tx:n('tx'),rx:n('rx'),
  setupTotal:ms(n('setupMs')),packTotal:ms(n('packMs')),postTotal:ms(n('postMs')),applyTotal:ms(n('applyMs')),workerTotal:ms(n('workerMs')),
  packetHandOff:measure('requests','postMs'),accept:measure('received','applyMs'),worker:measure('received','workerMs'),
  deliveryIncludingScheduling:measure('received','latencyMs'),mainMessagingPerStepMs:ms((n('setupMs')+n('packMs')+n('postMs')+n('applyMs'))/rs.length)};
};
const report={scope:'Native replay. Milliseconds. First row includes the initial arm-time plan counters. Per-event timing is aggregated by step. No waiting or GPU in this driver.'};
for(const lane of ['grass','lower']){
 const all=rows.filter(x=>x.lane===lane),w=all.filter(x=>x.arm==='B');
 const record=report[lane]={all:overhead(w),after30:overhead(w.filter(x=>x.tick>30)),tails:{}};
 assert.equal(record.after30.hits,summary.pooled[lane].B.grid.hits);
 for(const arm of ['A','B']){
  const data=all.filter(x=>x.arm===arm&&x.tick>30).sort((a,b)=>b.sim-a.sim),n=Math.ceil(data.length*.05);
  assert.equal(ms(data[0].sim),summary.pooled[lane][arm].max);
  const t=data.slice(0,n);
  record.tails[arm]={n,withReplan:t.filter(x=>x.replan).length,withDelivery:t.filter(x=>x.received).length,
   longest:data.slice(0,5).map(x=>({id:x.id,tick:x.tick,replan:x.replan,deliveries:x.received,
    ...Object.fromEntries(['sim','cpu','rail','game','world','inner','solve','index','scene','poll','planMs','applyMs'].map(k=>[k,ms(x[k])]))}))};
 }
}
const out=JSON.stringify(report,null,1)+'\n';
if(process.argv[2]==='--export')write(new URL('./accounting.json',import.meta.url),out,{flag:'wx'});
assert.equal(get('accounting.json'),out);
for(const lane of ['grass','lower'])console.log(lane,report[lane].after30,report[lane].tails.B.longest[0]);
