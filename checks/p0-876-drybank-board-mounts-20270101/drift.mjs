// Force changed answers, not only changed hashes, on copied Three.js shells.
// The production B expression and original ray expression remain untouched.
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {digest} from './bind.mjs'
import assert from 'node:assert/strict'
const entry=new URL('scene.mjs',import.meta.url)
assert.equal(digest(readFileSync(entry)),'c1aaba16202028c87d8387ca83fdab154d23fec5e9d2831437a72175bda6e24c')
function copies(scene,world,phys,ctor,make){
 assert(useEmbedded)
 const guide=originalObservation(scene,world,phys,ctor,make)
 assert(guideData.hit&&guideData.calls===0)
 const before=[phys.world.bodies.len(),phys.world.colliders.len(),scene.children.length]
 const markers=guide.boards.map(({mesh,data},i)=>{
  const p=mesh.position.clone()
  assert(guide.hasLocalMarker(p,data.at.layer))
  assert(!guide.hasLocalMarker(p,'L0'))
  return [i,data.at.layer,true,false]
 })
 const trials=[]
 const baseline=digest(J(rows))
 function one(reason,forceOriginal){
  const clone=new scene.constructor()
  for(const name of ['network/rock','network/geology']){
   const m=scene.getObjectByName(name).clone(false)
   // Change a new object only. No writes to the live materials or attributes.
   if(reason==='disjoint')m.position.x+=1000
   if(reason==='shift')m.position.z+=.38
   if(reason==='noTriangles'){
    m.geometry=m.geometry.clone()
    m.geometry.setDrawRange(0,0)
   }
   if(reason==='side'){
    m.material=m.material.clone()
    assert.equal(m.material.side,2)
    m.material.side=0
   }
   clone.add(m)
  }
  const offset=rows.length
  let tested=0,hit=false
  globalThis.__validateEmbedded=f=>{
   tested++
   if(forceOriginal)return null
   const v=f()
   hit=v!==null
   return v
  }
  rayCount=0
  const other=new ctor(clone,world,phys)
  assert.equal(tested,1)
  const results=rows.slice(offset)
  assert.equal(results.length,6)
  return {hit,casts:rayCount,boards:other.boards.length,negative:results.flatMap(([id,v],i)=>v===null?[i]:[]),
   recordHash:digest(J(results)),appearance:digest(J(fingerprint(other)))}
 }
 for(const reason of ['intact','shift','noTriangles','disjoint','side']){
  const old=one(reason,true),candidate=one(reason,false)
  assert(!old.hit&&old.casts>0)
  assert.equal(candidate.hit,reason==='intact')
  assert.equal(candidate.recordHash,old.recordHash)
  assert.equal(candidate.appearance,old.appearance)
  assert.equal(candidate.casts,candidate.hit?0:old.casts)
  if(reason==='intact')assert.equal(baseline,old.recordHash)
  else if(reason!=='side')assert.notEqual(old.recordHash,baseline)
  if(reason==='noTriangles'||reason==='disjoint')assert.equal(candidate.boards,0)
  trials.push({reason,old,candidate})
 }
 const after=[phys.world.bodies.len(),phys.world.colliders.len(),scene.children.length]
 assert.deepEqual(before,after)
 assert.equal(digest(J(fingerprint(guide))),digest(J(guideData.graphics)))
 write(out,J({contract,seal,plan:patch.sha,seenModule,before,after,baseline,markers,trials,scope:'isolated copies, no world or actor mutations'})+'\n')
 console.log(J(trials.map(x=>[x.reason,x.old.casts,x.candidate.casts,x.candidate.boards,x.candidate.recordHash===baseline])))
 process.exit(0)
}
registerHooks({load(url,ctx,next){
 const got=next(url,ctx)
 if(url!==entry.href)return got
 const s=Buffer.from(got.source).toString()
 const cut=s.indexOf('try{\n await run()')
 assert(cut>0)
 const hook='const originalObservation=globalThis.__observeGuide;globalThis.__observeGuide='+copies.toString()+';\n'
 return {...got,source:s.slice(0,cut)+hook+s.slice(cut)}
}})
await import(entry.href)
