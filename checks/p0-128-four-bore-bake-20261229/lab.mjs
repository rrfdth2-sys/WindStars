import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadavg} from 'node:os'
import {prepare,local,vite,now,cpu,mem,receipt,hash,save,variant} from './host.mjs'
import {walk,walls,platform,clear,ride,brake} from './gameplay.mjs'
import {localProof,surface,full,rejects} from './audit.mjs'
const tag=variant,on=tag[0]==='B'
assert(/^[AB][01]$/.test(tag))
const scripts=Object.fromEntries(['host.mjs','lab.mjs','gameplay.mjs','audit.mjs','bore-shell128.ts','changes.json','bake.py']
 .map(n=>[n,hash(readFileSync(new URL(n,import.meta.url)))]))
const processCpu=()=>{const c=process.cpuUsage();return (c.user+c.system)/1000}
const start=new Date().toISOString()
try{
 const {data,...compile}=await prepare(on)
 const a=local(data,on),{w}=a
 const meter={step:0,updates:0,updateMs:0,worldMs:0,castRayAndGetNormal:0,castShape:0,intersectionWithShape:0}
 const update=w.queryPipeline.update,step=w.step
 w.queryPipeline.update=function(...args){
  const start=now(),r=update.apply(this,args)
  meter.updates++;meter.updateMs+=now()-start;return r
 }
 w.step=function(...args){
  const start=now(),r=step.apply(this,args)
  meter.step++;meter.worldMs+=now()-start;return r
 }
 for(const name of ['castRayAndGetNormal','castShape','intersectionWithShape']){
  const real=w[name]
  w[name]=function(...args){meter[name]++;return real.apply(this,args)}
 }
 const g=walk(a),windows=[]
 const csv=['tag,leg,i,wallUs,threadUs,worldUs,indexUs,updates,registered']
 const snapshot=()=>({meter:{...meter},count:w.colliders.raw.len(),mem:mem(),load:loadavg()})
 for(let i=0;i<20;i++)g.step(i,true)
 assert.equal(meter.step,20)
 function window(name,n,run){
  const pre=snapshot(),p0=processCpu(),c0=cpu(),t0=now()
  for(let i=0;i<n;i++){
   const c=cpu(),sim=meter.worldMs,k=meter.updateMs,b=meter.updates,t=now()
   run(i)
   const dt=now()-t
   csv.push([tag,name,i,Math.round(dt*1000),Math.round((cpu()-c)*1000),Math.round((meter.worldMs-sim)*1000),
    Math.round((meter.updateMs-k)*1000),meter.updates-b,w.colliders.raw.len()].join(','))
  }
  const wallMs=now()-t0,threadMs=cpu()-c0,processMs=processCpu()-p0,post=snapshot()
  assert.equal(post.meter.step-pre.meter.step,n);assert.equal(post.count,pre.count)
  windows.push({name,n,wallMs,threadMs,processMs,pre,post})
 }
 window('walk',64,i=>g.step(i))
 const movement=g.finish()
 const cart=ride(a)
 window('ride',112,i=>cart.step(i))
 const free=cart.finish()
 assert.equal(meter.step,196)
 const ms=windows.reduce((x,y)=>x+y.wallMs,0)
 const report={start,end:new Date().toISOString(),tag,n:176,warm:20,simSec:176/60,wallMs:ms,
  threadMs:windows.reduce((x,y)=>x+y.threadMs,0),rate:176/60*1000/ms,compile,mount:a.mounted,
  movement,free,windows,receipt,scripts}
 a.close()
 // The following work does not contribute to any timing window.
 if(tag.endsWith('0')){
  const b=local(data,on)
  const restricted=localProof(b),edges=surface(b)
  const raw=['side,n,seam,offset,ray,ball',...edges.map(e=>[e.side,e.n,e.seam,e.offset,e.ray??'',e.ball].join(','))]
  const proof={restricted,missingRays:edges.filter(e=>e.ray===null).length,probes:edges.length,
   walls:walls(b),platform:platform(b),clear:clear(b),brake:brake(b)}
  b.close()
  proof.route=full(data,on)
  if(on)proof.guards=await rejects(data)
  save(tag+'-edges.csv',raw.join('\n')+'\n')
  save(tag+'-checks.json',proof)
  console.log('Checks',proof.probes,proof.missingRays,proof.route.indexed,proof.brake.trace)
 }
 save(tag+'.csv',csv.join('\n')+'\n');save(tag+'.json',report)
 console.log(tag,report.mount.site,report.wallMs,report.threadMs,report.movement,report.free)
}finally{await vite.close()}
