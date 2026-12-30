// Diagnostic use only. No browser substitution in the game, no world, no warm-up of the Response constructor.
import assert from'node:assert/strict'
import {createRequire}from'node:module'
import {join}from'node:path'
import {readFileSync as read,writeFileSync as write}from'node:fs'
import {Worker}from'node:worker_threads'
import {createHook}from'node:async_hooks'
import {measure16,attest16}from'./node-probe.mjs'
const require=createRequire(import.meta.url)
const [prior,w,target]=process.argv.slice(2)
assert(['main','transfer'].includes(target))
const get=f=>JSON.parse(read(join(w,f)))
const status=get('browser.json')
assert(status.browser!=='PASS'&&status.records.length===0)
assert(!globalThis.gc)
const local=k=>join(prior,k)
globalThis.location=new URL('https://appassets.androidplatform.net/index.html')
let marks=[],pending,start
const now=()=>performance.now()
const snap=()=>{
 const ms=now(),p=process.cpuUsage(),u=process.threadCpuUsage(),m=process.memoryUsage(),h=process.resourceUsage()
 return {ms,proc:p.user+p.system,thread:u.user+u.system,rss:m.rss,heap:m.heapUsed,arrays:m.arrayBuffers,hwm:h.maxRSS*1024,
   invol:h.involuntaryContextSwitches,vol:h.voluntaryContextSwitches,fsRead:h.fsRead}
}
function tick(tag,bytes=0){
 if(!pending)return
 const v=snap()
 marks.push({tag,bytes,ms:v.ms-start.ms,proc:(v.proc-start.proc)/1000,thread:(v.thread-start.thread)/1000,
   rss:v.rss,heap:v.heap,arrays:v.arrays,hwm:v.hwm,invol:v.invol-start.invol,vol:v.vol-start.vol,fsRead:v.fsRead-start.fsRead,
   costUs:1000*(now()-v.ms)})
}
globalThis.tick16=tick
globalThis.spawn16=()=>{
 tick('workerStart')
 const worker=new Worker(join(w,'broker.cjs'))
 const api={postMessage:(...a)=>worker.postMessage(...a),terminate:()=>worker.terminate()}
 worker.on('online',()=>tick('online'))
 worker.on('error',e=>api.onerror(e))
 worker.on('message',data=>{tick(data?.detached?'detached':'transferBack');api.onmessage({data})})
 return api
}
/* existing adapter */
attachReader15()
const routed=globalThis.fetch,records=[]
async function sample(mode,phase){
 marks=[];const begins=new Map();let last,taskMax=0,maxStart=0,tasks=0
 const watch=createHook({
   before(id){if(pending)begins.set(id,now())},
   after(id){const t=begins.get(id);if(t==null)return
     begins.delete(id);tasks++;const length=now()-t
     if(length>taskMax){taskMax=length;maxStart=t-start.ms}}
 })
 const intervals=[]
 const pulse=()=>{const t=now();intervals.push(t-last);last=t}
 const timer=setInterval(pulse,4)
 await new Promise(r=>setTimeout(r,10))
 const count={...load15};intervals.length=0
 if(mode==='missing')globalThis.fetch=async()=>new Response(null,{status:404})
 else globalThis.fetch=routed
 watch.enable()
 start=snap();last=start.ms;pending=true;tick('start')
 const outcome=await measure16(mode)
 tick('ready');const end=snap();pending=false
 watch.disable();pulse();clearInterval(timer)
 const proof=await attest16()
 const drained=snap()
 if(mode==='cancel'||mode==='missing'){
   assert(!outcome.ready&&outcome.fallBack&&!proof.bytes)
 }else{
   assert(outcome.ready&&proof.singleBuffer&&proof.digest===get('audit.json').sha&&proof.roots===84272)
   if(mode==='transfer')assert(outcome.sendDetached&&outcome.returnDetached)
 }
 assert(!proof.after&&!proof.inflight&&!load15.readsLive&&!load15.open)
 const io=Object.fromEntries(['requests','opened','finished','fsBytes','reads','aborted'].map(k=>[k,load15[k]-count[k]]))
 const difference=(s,e)=>({ms:e.ms-s.ms,procMs:(e.proc-s.proc)/1e3,threadMs:(e.thread-s.thread)/1e3})
 const rec={phase,io,marks,start,end,drained,timed:difference(start,end),outside:difference(end,drained),proof,...outcome,
   asyncHook:{tasks,maxStart,maxMs:taskMax},timer:{period:4,maxMs:Math.max(...intervals),ticks:intervals.length-1}}
 delete rec.start
 rec.baseline=start
 records.push(rec)
 console.log(phase,mode,'ms',outcome.prepareMs.toFixed(3),'first128',outcome.through128KiB?.toFixed(3),'process CPU',rec.timed.procMs.toFixed(3),'ready',outcome.checks)
}
await sample(target,'first')
await sample(target,'second')
if(target==='main'){
 await sample('cancel','cancel')
 await sample('missing','missing')
}
write(join(w,target+'.json'),JSON.stringify({target,records,node:process.version,forcedGC:false,adapterOnly:true})+'\n',{flag:'wx'})
