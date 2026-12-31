// Fault injection AFTER ordinary idle. Deliberately not a player run or a timing trial.
import {registerHooks} from 'node:module'
import {readFileSync as read,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const target=new URL('../p0-rail-870-20261231/route.mjs',import.meta.url)
const sha=x=>createHash('sha256').update(x).digest('hex')
const script=read(target,'utf8')
assert.equal(sha(script),'9580ceb1374640db16177a653eb3de130655cbd9ffb308a13124092aefd4c86b')
globalThis.__adversarial=(r,phys,canvas,rail)=>{
 const w=phys.world,p=w.queryPipeline.raw,raw=p.intersectionWithShape,world=w.intersectionWithShape
 const mode=process.argv[5],result={mode,start:canvas.__p0SealedRead().steps,cases:[]}
 assert.equal(result.start,60)
 let nRaw=0,requests=[],nDirect=0
 p.intersectionWithShape=function(...a){nRaw++;return raw.apply(this,a)}
 w.intersectionWithShape=function(...a){requests.push(a);return world.apply(this,a)}
 const proto=Object.getPrototypeOf(phys.capsule),pair=proto.intersectsShape
 proto.intersectsShape=function(...a){nDirect++;return pair.apply(this,a)}
 const guard=()=>{const b=canvas.__p0SealedRead(),l=canvas.__p0LocalRead()
   return {queries:b.queries,full:b.fullIndexes,reads:l.reads,demand:l.demand,enabled:b.active,fallback:b.fallback,buffers:b.buffers}}
 const probe=(label,k='west')=>{
   nRaw=nDirect=0;requests=[]
   const before=guard(),h=r.feedback(k),after=guard()
   const sample={label,k,nRaw,nDirect,requests:requests.length,occ:h.occupied,hardware:[h.set,h.pin,h.runningHeadProved,h.stage],busy:rail.busy(),
    queries:after.queries-before.queries,read:after.reads-before.reads,full:after.full-before.full,demand:after.demand-before.demand,active:after.enabled,fallback:after.fallback}
   result.cases.push(sample);console.log(label,nRaw,nDirect,requests.length,h.occupied,h.stage,sample.fallback)
   assert.equal(after.buffers.filter(Boolean).length,2)
   return h
 }
 const first=probe('park')
 assert(!first.occupied.length&&first.runningHeadProved&&first.stage==='dock'&&requests.length===2)
 const arm=requests[0]
 const [box,rot,shape]=arm
 const c=r.travel.passenger.c[0],b=c.parent(),origin=b.translation(),tag=r.physical.get(c.handle)
 const oldState=()=>[c.isEnabled(),c.isSensor(),c.isValid(),c.parent()===b,b.isKinematic(),r.physical.get(c.handle)===tag]
 assert(oldState().every((v,k)=>k===1?!v:v))
 const rawCase=(name,cb)=>{
   nRaw=0
   const hit=cb()
   result.cases.push({label:name,nRaw,seen:!!hit})
   assert(nRaw===1)
   return hit
 }
 const steel=rawCase('new-predicate',()=>w.intersectionWithShape(box,rot,shape,undefined,undefined,undefined,undefined,x=>r.physical.get(x.handle)?.group==='steel'))
 assert(steel)
 rawCase('extra-flag',()=>w.intersectionWithShape(box,rot,shape,0,undefined,undefined,undefined,arm[7]))
 rawCase('unregistered-shape',()=>w.intersectionWithShape(box,rot,new shape.constructor(...Object.values(shape.halfExtents)),undefined,undefined,undefined,undefined,arm[7]))
 const old=r.physical.get(steel.handle)
 r.physical.set(steel.handle,{id:'witness.extra',group:'vehicle'})
 const fringe=probe('wide-steel-only')
 assert(nRaw===requests.length&&requests.length>2)
 r.physical.set(steel.handle,old)
 // A broad overlap need not touch a tile. Select a real native fine hit
 // independently, then insist on the original positive occupancy assertion.
 const boxes=requests.filter(a=>Math.abs(a[2].halfExtents.y-.9)<1e-5)
 assert.equal(boxes.length,23)
 const fine=boxes[11]
 const part=rawCase('fine-steel',()=>w.intersectionWithShape(fine[0],fine[1],fine[2],undefined,undefined,undefined,undefined,x=>r.physical.get(x.handle)?.group==='steel'))
 assert(part)
 const tagPart=r.physical.get(part.handle)
 r.physical.set(part.handle,{id:'witness.extra',group:'vehicle'})
 const extra=probe('unexpected-fourth')
 assert(extra.occupied.includes('witness.extra')&&nRaw===requests.length)
 r.physical.set(part.handle,tagPart)
 r.physical.delete(c.handle)
 assert(!probe('missing-car').occupied.length&&nRaw===2)
 r.physical.set(c.handle,tag)
 const before=proto.intersectsShape
 proto.intersectsShape=function(...a){if(this===c)throw Error('forced native doubt');return before.apply(this,a)}
 assert(!probe('native-doubt').occupied.length&&nRaw===2)
 proto.intersectsShape=before
 assert(!probe('normal-again').occupied.length)
 const reset=()=>{
   b.setTranslation(origin,true);w.propagateModifiedBodyPositionsToColliders();w.updateSceneQueries()
 }
 const place=(v,explicit)=>{
   b.setTranslation(v,true)
   w.propagateModifiedBodyPositionsToColliders()
   if(explicit)w.updateSceneQueries()
 }
 // A live car enters the arm at zero command speed. Nothing about the old
 // parked service may grant a throw. Exercise guard-demand and explicit sync.
 place(fine[0],false)
 const late=probe('late-car')
 assert(late.occupied.includes(tag.id)&&nRaw>=2)
 assert.equal(r.request('west',first.set==='through'?'store':'through'),false)
 reset()
 assert(!probe('cleared').occupied.length)
 place(fine[0],true)
 assert(probe('synchronised-car').occupied.includes(tag.id))
 c.setSensor(true);w.updateSceneQueries()
 probe('sensor')
 assert.equal(nRaw,requests.length)
 c.setSensor(false);reset()
 assert(!probe('departed').occupied.length)
 const east=probe('east')
 assert(!east.occupied.length)
 const target=first.set==='through'?'store':'through'
 assert(r.request('west',target))
 assert(probe('unlock').stage==='unlock'&&nRaw===requests.length)
 assert(!rail.busy())
 result.end=guard()
 writeFileSync(process.argv[4],JSON.stringify(result,null,1)+'\n',{flag:'wx'})
}
registerHooks({load(url,context,next){
 if(url!==target.href)return next(url,context)
 const source=script.replace('const role=h?rig.physical','globalThis.__rig=rig;const role=h?rig.physical')
  .replace('  if(frame===11||frame===28)', '  if(frame===11){__adversarial(__rig,phys,canvas,rail);return}\n  if(frame===11||frame===28)')
 assert(source.includes('__adversarial(__rig')&&source.includes('__rig=rig'))
 return {format:'module',source,shortCircuit:true}
}})
await import(target.href)
