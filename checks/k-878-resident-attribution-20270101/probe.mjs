// Linux CPU test process only. Byte units except counts and timestamps.
import {readFileSync as read,appendFileSync as append} from 'node:fs'
import {getHeapStatistics} from 'node:v8'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const json=JSON.stringify, digest=b=>createHash('sha256').update(b).digest('hex')
const linear=new Map()
let next=0,instantiations=0
function note(result){
 const instance=result?.instance??result
 if(instance?.exports){
  instantiations++
  const m=instance.exports.memory
  if(m instanceof WebAssembly.Memory){
   const names=Object.keys(instance.exports)
   const kind=names.includes('rawcolliderset_coTranslation')&&names.includes('rawbroadphase_new')?'Rapier':names.some(k=>k.startsWith('meshopt_'))?'Meshopt':'other'
   if(!Array.from(linear.values()).some(ref=>ref.deref()===m))linear.set(kind+':'+(++next),new WeakRef(m))
  }
 }
 return result
}
for(const verb of ['instantiate','instantiateStreaming']){
 const prior=WebAssembly[verb]
 if(typeof prior==='function')WebAssembly[verb]=function(...xs){return prior.apply(this,xs).then(note)}
}
function sys(){
 const roll=read('/proc/self/smaps_rollup','utf8')
 const amount=k=>Number(roll.match(new RegExp('^'+k+':\\s*(\\d+) kB','m'))[1])*1024
 return {rss:amount('Rss'),anonymous:amount('Anonymous'),privateDirty:amount('Private_Dirty'),sharedClean:amount('Shared_Clean'),anonPss:amount('Pss_Anon')}
}
function layout(){
 const listing=read('/proc/self/smaps','utf8')
 const classes={};let g
 for(const s of listing.split('\n')){
  if(/^[0-9a-f]+-[0-9a-f]+ /.test(s)){
   const a=s.trim().split(/\s+/),path=a[5]??''
   const cls=path==='[heap]'?'libcHeap':(!path||path.startsWith('[anon'))?(a[1].includes('x')?'anonExec':'anonOther'):path.includes('skia.')?'napiFile':path.startsWith('[')?'special':'file'
   g=classes[cls]??={mappings:0,resident:0,anonymous:0};g.mappings++
  }else if(s.startsWith('Rss:'))g.resident+=Number(s.split(/\s+/)[1])*1024
  else if(s.startsWith('Anonymous:'))g.anonymous+=Number(s.split(/\s+/)[1])*1024
 }
 return classes
}
const path=process.argv[2]+'/memory.jsonl',out=o=>append(path,json(o)+'\n')
const pixelHash=createHash('sha256'),motionHash=createHash('sha256')
let radar,counts={blits:0,square510:0,srcBytes:0,fills:0},pixels=0,air=[],total,activeMin=Infinity,activeMax=0
export function bind(ui,env){
 const get=ui.getContext
 ui.getContext=function(kind,...args){
  const ctx=get.call(this,kind,...args)
  if(this.id==='radar'&&!radar){
   radar=ctx;assert.equal(ctx.canvas.width,280);assert.equal(ctx.canvas.height,280)
   const draw=ctx.drawImage,fill=ctx.fillRect
   ctx.drawImage=function(image,...args){
    counts.blits++;counts.srcBytes+=4*image.width*image.height
    if(image.width===510&&image.height===510)counts.square510++
    return draw.call(this,image,...args)
   }
   ctx.fillRect=function(x,y,w,h){
    if(x===0&&y===0&&w===280&&h===280)counts.fills++
    return fill.call(this,x,y,w,h)
   }
  }
  return ctx
 }
}
export function solution(q){
 if(!q.ground)air.push(q.n)
 assert(q.cap&&!q.busy&&!q.riding&&!q.calling&&!q.wet)
 assert(q.n<=1399)
 assert(q.origin===(q.n===37?'map':'loop'))
 activeMin=Math.min(activeMin,q.active);activeMax=Math.max(activeMax,q.active)
 motionHash.update(json([q.n,q.p,q.solver,q.ground,q.active,q.hp,q.q,q.guards,q.fallback,q.buffers,q.layer])+'\n')
}
let checkpoints=0
export function paint(f,env){
 assert(radar&&f.buffers.every(Boolean)&&f.closed.every(Boolean))
 assert(f.colliders>19000&&f.colliders<20000)
 total=f.colliders
 assert(f.car[0]==='m02.ridge-tide'&&Math.abs(f.car[1]-1.8)<1e-6&&!f.car[2])
 motionHash.update(json([f.n,f.colliders,f.active,f.bones,f.clips,f.car,f.peers,f.ground,f.anim,f.layer,f.closed,f.port,f.yard.platform,f.hint])+'\n')
 pixels++
 const sample=f.n===6||f.n===67||f.n===199||f.n===355||f.n>=391&&(f.n-391)%72===0
 let hash=null
 if(sample||process.env.CHECK_ALL==='1'){
  const bytes=radar.getImageData(0,0,280,280).data
  assert(bytes.byteLength===313600)
  hash=digest(bytes);pixelHash.update(hash+'\n')
 }
 if(!sample)return
 const anchor=f.n>=391&&(f.n-391)%504===0
 if(anchor){globalThis.gc();globalThis.gc();checkpoints++}
 const mem=process.memoryUsage(),h=getHeapStatistics(),smaps=sys()
 const wasm=Array.from(linear,([id,handle])=>[id,handle.deref()?.buffer.byteLength??null])
 const rapier=wasm.filter(v=>v[0].startsWith('Rapier:'));assert.equal(rapier.length,1,json(wasm));assert(rapier[0][1]>0)
 out({event:'memory',n:f.n,frame:pixels,postGC:anchor,mem,smaps,wasm,instantiations,counters:counts,dom:env.items.length,layout:anchor?layout():null,
  v8:{handles:h.used_global_handles_size,physical:h.total_physical_size,malloc:h.malloced_memory},maxRss:1024*process.resourceUsage().maxRSS,
  p:f.p,body:f.phase,ground:f.ground,q:f.q,car:f.car,capsule:f.cap,active:f.active,total,radarPixelSHA:hash,radarStreamSHA:pixelHash.copy().digest('hex'),motionSHA:motionHash.copy().digest('hex')})
}
export function seal(info){
 assert.equal(checkpoints,3);assert.equal(pixels,233)
 out({event:'seal',frames:pixels,pixelMode:process.env.CHECK_ALL==='1'?'all':'sample',process:process.version,radarStreamSHA:pixelHash.digest('hex'),motionSHA:motionHash.digest('hex'),counts,air,activeMin,activeMax,total,...info})
}
