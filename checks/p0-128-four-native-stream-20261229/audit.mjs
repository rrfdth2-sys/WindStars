import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {ids,roles} from './entry.mjs'
import {current} from './owner.mjs'
const zero={x:0,y:0,z:0},span={x:2048,y:2048,z:2048}
export function roster(w){
 // The native pipeline returns handles. Bypass the lab wake only to inspect the index.
 const found=[]
 w.queryPipeline.collidersWithAabbIntersectingAabb(zero,span,h=>{found.push(h);return true})
 const set=new Set(found)
 assert.equal(found.length,set.size)
 assert.equal(set.size,w.colliders.raw.len())
 assert.equal(set.size,w.colliders.len())
 const order=createHash('sha256')
 for(const h of found){
  assert(current(w,h))
  const b=Buffer.alloc(8);b.writeDoubleLE(h)
  order.update(b)
 }
 w.forEachCollider(c=>{assert(set.has(c.handle))})
 return {set,indexed:set.size,registered:w.colliders.raw.len(),order:order.digest('hex')}
}
export function audit(lab){
 const {objects,scene,reverse,w}=lab
 const permanent=new Map([...objects].filter(([id])=>!ids.includes(id)))
 assert.equal(permanent.size,354)
 const visuals=new Map()
 scene.traverse(m=>{if(m.isMesh)visuals.set(m.name,[m,m.geometry,m.material])})
 assert.equal(visuals.size,554)
 function fingerprint(){
  const h=createHash('sha256')
  let count=0
  scene.traverse(m=>{
   if(!m.isMesh)return
   const [mesh,geometry,material]=visuals.get(m.name)
   assert(mesh===m&&geometry===m.geometry&&material===m.material)
   h.update(JSON.stringify([m.name,m.visible,m.receiveShadow,m.castShadow,m.matrix.elements,material.color.toArray(),material.side]))
   for(const arr of [geometry.attributes.position.array,geometry.attributes.normal.array,geometry.index.array])
    h.update(Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength))
   count++
  })
  assert.equal(count,554)
  return h.digest('hex')
 }
 const visual=fingerprint()
 return (label,o)=>{
  const {hot,...state}=o.snapshot()
  const {set,...meta}=roster(w)
  assert.equal(objects.size,hot?554:354)
  assert.equal(reverse.size,objects.size)
  assert.equal(fingerprint(),visual)
  let heads=0,caps=0
  for(const [id,c] of objects){
   assert.equal(current(w,c.handle),c)
   assert(set.has(c.handle)&&c.isEnabled()&&!c.isSensor()&&!c.parent()&&reverse.get(c.handle)===id)
   if(permanent.has(id))assert.equal(permanent.get(id),c)
   if(roles.get(id)==='running-head')heads++
   if(roles.get(id)==='closed-physical-engineering-stop')caps++
  }
  assert.equal(heads,2);assert.equal(caps,2)
  for(const id of ids)assert.equal(objects.has(id),hot)
  return {label,hot,...state,...meta,streamedIndexed:hot?ids.length:0,heads,caps,permanent:permanent.size,visual}
 }
}
