// Used on all arms. In "detail" only, insert inner timers and count actual
// Rapier JS vectors separately from raw WASM vector wrappers.
import {PerformanceObserver} from 'node:perf_hooks'
import {getHeapStatistics} from 'node:v8'
import {openSync,readSync,closeSync} from 'node:fs'
const swDetail=__DETAIL__
const swEvents=[]
const swObs=new PerformanceObserver(list=>{
 for(const e of list.getEntries())swEvents.push({kind:e.detail.kind,t:Math.round(e.startTime*1000),us:Math.round(e.duration*1000)})
})
const swSched=openSync('/proc/thread-self/schedstat','r'),swBuf=Buffer.alloc(96)
function swRead(){
 const n=readSync(swSched,swBuf,0,swBuf.length,0)
 return swBuf.toString('ascii',0,n).trim().split(/\s+/).map(Number)
}
const swProbe=globalThis.__wsSweep={
 reads:0,flat:0,fast:0,normal:0,skipped:0,span:0,hit:0,vis:0,dist:0,activations:0,
 axMiss:0,ayMiss:0,region:0,observe:0,tSingle:0,tTriple:0,inner:0,
 raw:0,made:0,totalCells:0,ranges:0,allZero:0
}
let insideSweep=false
function swArm(R,w){
 swObs.observe({entryTypes:['gc']})
 const bodies=w.forEachRigidBody
 if(swDetail){
  assert.equal(R.version(),'0.17.3')
  const from=R.VectorOps.fromRaw,vector=R.VectorOps.new
  R.VectorOps.fromRaw=function(r){if(insideSweep&&r)swProbe.raw++;return from.call(this,r)}
  R.VectorOps.new=function(x,y,z){if(insideSweep)swProbe.made++;return vector.call(this,x,y,z)}
 }
 const fields=Object.keys(swProbe)
 w.forEachRigidBody=function(f){
  if(!account)return bodies.call(this,f)
  assert(!insideSweep)
  const p=account
  if(swDetail)for(const k of fields)swProbe[k]=0
  const stat=swRead()
  const used=getHeapStatistics().used_heap_size
  const c=tickCPU(),t=performance.now()
  insideSweep=true
  try{return bodies.call(this,f)}
  finally{
   insideSweep=false
   const e=performance.now(),cpu=tickCPU()-c
   const after=getHeapStatistics().used_heap_size
   const end=swRead()
   assert(!p.swN)
   p.swN=1;p.swT=Math.round(t*1000);p.swE=Math.round(e*1000)
   p.swWall=p.swE-p.swT;p.swCpu=cpu;p.swHeap=after-used
   p.swRun=Math.round((end[0]-stat[0])/1000);p.swReady=Math.round((end[1]-stat[1])/1000)
   if(swDetail){
    p.detail={...swProbe}
    for(const k of ['tSingle','tTriple','region','observe','inner'])p.detail[k]=Math.round(p.detail[k]*1000)
   }
  }
 }
}
async function swFinish(){
 closeSync(swSched)
 await new Promise(r=>setImmediate(r))
 await new Promise(r=>setImmediate(r))
 swObs.disconnect()
 for(const row of ticks){
  row.swGC=0;row.gc=0;row.heapClean=1
  for(const g of swEvents){
   row.gc+=Math.max(0,Math.min(row.end,g.t+g.us)-Math.max(row.t,g.t))
   row.swGC+=Math.max(0,Math.min(row.swE,g.t+g.us)-Math.max(row.swT,g.t))
   if(g.t<=row.swE+100&&g.t+g.us>=row.swT-100)row.heapClean=0
  }
 }
 flush('sw-gc.json',swEvents)
}
