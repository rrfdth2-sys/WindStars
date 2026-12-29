import assert from 'node:assert/strict'
import {mount,ids} from './entry.mjs'
import {pilot,now} from './owner.mjs'
import {audit} from './audit.mjs'
export const empty={known:true,occupied:[],requests:[],reserved:[]}
const cpu=()=>{const c=process.threadCpuUsage();return c.user+c.system}
export const memory=()=>{
 const {rss,heapUsed,external,arrayBuffers}=process.memoryUsage()
 return {rss,heapUsed,external,arrayBuffers}
}
export function bench(){
 const lab=mount(),{w}=lab,verify=audit(lab)
 const o=pilot(lab,[],{enabled:true})
 const qp=w.queryPipeline,raw=qp.update
 let updates=0
 qp.update=function(...args){updates++;return raw.apply(this,args)}
 const blocks=[]
 function block(tag){
  const start=updates,check=verify(tag,o)
  for(let i=0;i<12;i++)w.updateSceneQueries()
  const durationsUs=[],before=memory(),cpu0=cpu(),begin=now()
  for(let i=0;i<64;i++){
   const t=now()
   w.updateSceneQueries()
   durationsUs.push((now()-t)*1000)
  }
  const loopMs=now()-begin,threadUs=cpu()-cpu0
  assert.equal(updates-start,76)
  assert.deepEqual(verify(tag,o),check)
  blocks.push({tag,check,before,after:memory(),loopMs,threadUs,durationsUs})
 }
 // No motion, no other colliders. Time only explicit World.updateSceneQueries.
 for(let i=0;i<90;i++)o.advance(empty)
 block('A0')
 o.advance(empty);assert(!o.snapshot().hot)
 block('B0')
 block('B1')
 o.borrow(o.token(ids[0])).release()
 block('A1')
 const steps=o.snapshot().n,transitions=o.events.length
 assert.equal(updates,steps+transitions+76*4)
 w.free()
 return {blocks,updates,steps,transitions,events:o.events}
}
