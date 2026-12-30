// Synchronous route. Clocks are aligned with performance.now. Read GC entries only
// after the last tick. No explicit collection, no artificial pause before travel.
import {PerformanceObserver,constants as perfKinds} from 'node:perf_hooks'
import {openSync,readSync,closeSync} from 'node:fs'
const trace=[],epochs=[],hostStat=[],events=[]
const scheduler=openSync('/proc/thread-self/schedstat','r')
const scratch=Buffer.alloc(128)
function sched(){
 const len=readSync(scheduler,scratch,0,scratch.length,0)
 const [run,wait,slices]=scratch.toString('ascii',0,len).trim().split(/\s+/).map(Number)
 return [run,wait,slices]
}
function host(when,n){
 const line=read('/proc/stat','utf8').split('\n').find(x=>x.startsWith('cpu8 '))
 hostStat.push({when,n,now:Math.round(performance.now()*1000),cpu:line.trim().split(/\s+/).slice(1,9).map(Number)})
}
const nowUS=()=>Math.round(performance.now()*1000)
const kindName=new Map(['MINOR','MAJOR','INCREMENTAL','WEAKCB'].map(n=>[perfKinds['NODE_PERFORMANCE_GC_'+n],n]))
const observer=new PerformanceObserver(list=>{
 for(const e of list.getEntries()){
  events.push({kind:kindName.get(e.detail.kind)??String(e.detail.kind),flags:e.detail.flags,t:Math.round(e.startTime*1000),us:Math.round(e.duration*1000)})
 }
})
function startObs(){
 observer.observe({entryTypes:['gc']})
 host('start',1)
}
function beginStep(p){
 const n=ticks.length+1
 if(n===115||n===148||n===181)host('click',n)
 if(n>=115){
  const m=process.memoryUsage()
  p.heap=m.heapUsed;p.rss=m.rss;p.external=m.external
 }
 const pre=process.resourceUsage()
 const start=sched()
 return {start,vol:pre.voluntaryContextSwitches,invol:pre.involuntaryContextSwitches}
}
function endStep(p,x){
 const end=sched(),r=process.resourceUsage()
 p.oncpu=Math.round((end[0]-x.start[0])*.001)
 p.ready=Math.round((end[1]-x.start[1])*.001)
 p.slices=end[2]-x.start[2]
 p.vol=r.voluntaryContextSwitches-x.vol
 p.invol=r.involuntaryContextSwitches-x.invol
 if(p.n===147||p.n===180||p.n===213)host('end',p.n)
}
function span(key,begin,end){
 if(account&&ticks.length>=114)trace.push([ticks.length+1,key,Math.round(begin*1000),Math.round(end*1000)])
}
globalThis.__p0LandingTap=tap
globalThis.__p0LandingTime=(key,fn)=>{
 if(!account)return fn()
 const c=tickCPU(),t=performance.now(),p=account
 try{return fn()}finally{
  const e=performance.now()
  p[key]=(p[key]??0)+tickCPU()-c;p[key+'Wall']=(p[key+'Wall']??0)+Math.round(1000*(e-t))
  p[key+'N']=(p[key+'N']??0)+1
  span(key,t,e)
 }
}
function observeLanding(w,phys,game){
 tap(phys,'stream','stream')
 tap(phys,'canStand','stand')
 tap(phys,'warp','warp')
 tap(game,'warp','jump')
 tap(w,'createCollider','create')
 tap(w,'removeCollider','remove')
 tap(w,'forEachRigidBody','sweep')
 tap(phys.controller,'computeColliderMovement','move')
 const raw=w.createCollider
 w.createCollider=function(...a){
  if(account){
   const k='shape'+a[0]?.shape?.type
   account[k]=(account[k]??0)+1
  }
  return raw.apply(this,a)
 }
 const stream=phys.stream
 phys.stream=function(...a){
  const old=this.center
  try{return stream.apply(this,a)}
  finally{if(account&&old!==this.center)account.center=(account.center??0)+1}
 }
 startObs()
}
async function finishObs(){
 const mem=process.memoryUsage()
 closeSync(scheduler)
 await new Promise(r=>setImmediate(r))
 await new Promise(r=>setImmediate(r))
 observer.disconnect()
 const lo=ticks[0].t,hi=ticks.at(-1).end
 const gc=events.filter(g=>g.t<hi&&g.t+g.us>=lo).sort((a,b)=>a.t-b.t)
 const overlap=(s,e,g)=>Math.max(0,Math.min(e,g.t+g.us)-Math.max(s,g.t))
 for(const r of ticks){
  const hits=gc.filter(g=>overlap(r.t,r.end,g)>0)
  r.gcN=hits.length
  r.gc=hits.reduce((a,g)=>a+overlap(r.t,r.end,g),0)
 }
 // Timed intervals can nest. Do not add overlap from different layers.
 for(const [n,key,s,e]of trace){
  for(const g of gc){
   const time=overlap(s,e,g)
   if(time)epochs.push([n,key,g.t,time])
  }
 }
 const table=ticks.map(({n,t,end})=>[n,t,end])
 flush('events.json',{gc,epochs,hostStat,table,end:{rss:mem.rss,heap:mem.heapUsed,external:mem.external},spans:trace.length})
}
