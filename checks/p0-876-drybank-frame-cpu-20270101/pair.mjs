// Same-live-world control, independent of A/B/A gameplay. Only the selected owner loop is timed.
// Compare the real sorted r180 CPU lists, never estimate a GPU or device result.
import {readFileSync as read} from 'node:fs'
import {registerHooks} from 'node:module'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {prepare} from './axis.mjs'
import {states} from './observe.mjs'
const sha=b=>createHash('sha256').update(b).digest('hex')
const cpu=()=>{const t=process.threadCpuUsage();return t.user+t.system}
let owner,targets,chosen,core
const data={repetitions:12,views:[]}
function initialize(scene){
 owner=prepare(scene)
 const methods=new Map()
 scene.traverse(o=>methods.set(o,o.updateMatrixWorld))
 core=Object.getPrototypeOf(Object.getPrototypeOf(scene))
 owner.install(true)
 targets=[]
 scene.traverse(o=>{if(methods.get(o)!==o.updateMatrixWorld)targets.push(o)})
 owner.off()
 assert.equal(targets.length,35)
 chosen=new Set()
 for(const p of targets){
  p.traverse(o=>{
   assert.equal(o.updateMatrixWorld,core.updateMatrixWorld)
   assert.equal(o.updateMatrix,core.updateMatrix)
   assert.equal(o.updateWorldMatrix,core.updateWorldMatrix)
   assert(!chosen.has(o)&&!o.isLOD&&!o.isSkinnedMesh)
   chosen.add(o)
  })
 }
 data.checkedObjects=chosen.size
 data.selection=owner.snap()
}
function order(renderer){
 const summary={lights:renderer.shadows.map(o=>o.id)}
 for(const bucket of ['opaque','transmissive','transparent']){
  const list=renderer.list[bucket]
  const buf=new Float64Array(list.length*12)
  let n=0,hits=0
  for(const item of list){
   const {object:o,material:m,geometry:g,group:q}=item
   hits+=+chosen.has(o)
   buf[n++]=item.id;buf[n++]=o.id;buf[n++]=g.id;buf[n++]=m.id;buf[n++]=item.groupOrder
   buf[n++]=item.renderOrder;buf[n++]=item.z;buf[n++]=q?.start??-1;buf[n++]=q?.count??-1
   buf[n++]=q?.materialIndex??-1;buf[n++]=+o.castShadow;buf[n++]=+o.receiveShadow
  }
  summary[bucket]={n:list.length,hits,sha:sha(Buffer.from(buf.buffer))}
 }
 return summary
}
function exercise(reps){
 for(let i=0;i<reps;i++)for(const p of targets)p.updateMatrixWorld(true)
}
function phase(arm,reps){
 if(arm==='B')owner.install(true)
 const fast=owner.counts.fast,slow=owner.counts.slow,c=cpu(),t=process.hrtime.bigint()
 try{exercise(reps)}
 finally{
  const dt=Number(process.hrtime.bigint()-t),dc=cpu()-c
  owner.off()
  data.current={arm,cpuUs:dc,wallNs:dt,fast:owner.counts.fast-fast,slow:owner.counts.slow-slow}
 }
}
function probe(which,scene,cam,renderer,label){
 if(!owner||which==='grade'||!/(?:idle|walk)$/.test(label||''))return
 const frame={label,which,baseline:states(scene,owner),order:order(renderer),blocks:[]}
 data.views.push(frame)
 for(const arm of ['A','B'])phase(arm,2)
 assert.deepEqual(states(scene,owner),frame.baseline,'warmup state')
 const sequence=data.views.length%2?'ABBA':'BAAB'
 for(const arm of sequence){
  phase(arm,data.repetitions)
  const row=data.current
  assert.deepEqual(states(scene,owner),frame.baseline,'matrices before projection')
  // Instrument only after stock projectObject + sort. No re-entry to the game or material callbacks.
  renderer.shadows.length=0;renderer.list.init()
  renderer.functions.projectObject(scene,cam,0,renderer.sortObjects)
  renderer.list.finish();renderer.list.sort(null,null)
  row.order=order(renderer)
  row.state=states(scene,owner)
  frame.blocks.push(row)
  assert.deepEqual(row.order,frame.order,'ordered items')
  assert.deepEqual(row.state,frame.baseline,'scene and visibility')
 }
 delete data.current
}
const path=new URL('./native.mjs',import.meta.url)
let src=read(path,'utf8')
function replace(k,s){
 assert(src.indexOf(k)>0&&src.indexOf(k)===src.lastIndexOf(k),k)
 src=src.replace(k,()=>s)
}
replace("new Function('return true')()","run.pairs=globalThis.__data;let tag")
replace("begin(){},end(){}","begin(...args){globalThis.__probe(...args,tag)},end(){}")
replace('const birth=capture(\'birth\',0,0,null)',"const birth=capture('birth',0,0,null);globalThis.__initialize(__snap().scene)")
replace('ts+=dt','tag=label;ts+=dt')
replace('ms:r(time),cpu:r(thread),profile','ms:null,cpu:null,profile:null')
for(const [k,n] of [['warm',4],['idle',8],['walk',8],['stop',6]])
 replace('for(let j=0;j<'+n+';j++)await frame(prefix+\'-'+k+'\')',"await frame(prefix+'-"+k+"')")
const hook=registerHooks({load(url,ctx,next){
 if(url===path.href)return {format:'module',source:src,shortCircuit:true}
 return next(url,ctx)
}})
Object.assign(globalThis,{__data:data,__initialize:initialize,__probe:probe})
await import(path)
hook.deregister()
