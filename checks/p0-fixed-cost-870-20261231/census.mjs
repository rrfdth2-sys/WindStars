// Untimed census on the same instrumented boot. Observe original methods, never replace filters.
import {registerHooks} from 'node:module'
import {readFileSync as read,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const target=new URL('../p0-rail-870-20261231/route.mjs',import.meta.url)
const sha=x=>createHash('sha256').update(x).digest('hex')
const script=read(target,'utf8')
assert.equal(sha(script),'9580ceb1374640db16177a653eb3de130655cbd9ffb308a13124092aefd4c86b')
let rig=null,record=null
const result={shapes:[],bodies:[],methods:{},filters:{},groups:{}}
const orig=Map.prototype.get
function bind(phys,which){
 const w=phys.world,proto=Object.getPrototypeOf(phys.capsule)
 const original=w.intersectionWithShape
 w.intersectionWithShape=function(...a){
   const [sub,step]=which()
   if(sub!=='rail'||this!==w)return original.apply(this,a)
   const key=sha(String(a[7])).slice(0,12)
   const row={step,key,q:1,accept:0,sensor:0,enabled:0,known:0,unknown:0,foreign:0,lookups:0,cb:0}
   if(!(key in result.filters))result.filters[key]=[a[7]?.length,...new Error().stack.split('\n').slice(2,6).map(x=>x.replace(/^.*\/assets\//,'').replace(/[()]/g,'').trim())]
   result.shapes.push(row)
   const last=record
   record=row
   try{const h=original.apply(this,a);row.accept=+!!h;return h}
   finally{record=last}
 }
 for(const [name,field]of [['isSensor','sensor'],['isEnabled','enabled']]){
   const f=proto[name]
   proto[name]=function(...args){
     if(record){
       record[field]++
       if(name==='isSensor'&&rig){
         const g=orig.call(rig.physical,this.handle)?.group
         const k=g??'foreign'
         result.groups[k]=(result.groups[k]??0)+1
         record[g&&g!=='intrusion'?'known':'unknown']++
       }
     }
     return f.apply(this,args)
   }
 }
 const prev=globalThis.__deck
 globalThis.__deck=(h,p,r,host)=>{
  if(!rig){
    rig=r
    const set=r.physical
    result.members=set.size
    set.get=function(...args){if(record)record.lookups++;return orig.apply(this,args)}
  }
  return prev(h,p,r,host)
 }
 const originalGet=w.colliders.get
 w.colliders.get=function(...args){if(record)record.cb++;return originalGet.apply(this,args)}
 const b=Object.getPrototypeOf(phys.body)
 for(const name of ['setNextKinematicTranslation','setNextKinematicRotation','setTranslation','setRotation','setBodyType']){
  const fn=b[name]
  b[name]=function(...a){
   const [sub]=which()
   const k=sub+' '+name
   result.methods[k]=(result.methods[k]??0)+1
   return fn.apply(this,a)
  }
 }
 globalThis.__inspectBodies=frame=>{
   if(![1,6,10,17,20,21,23,27,34,37].includes(frame))return
   const active=new Set(),bodies={}
   w.forEachActiveRigidBody(b=>active.add(b.handle))
   w.forEachRigidBody(b=>{
    const type=b.bodyType(),awake=+!b.isSleeping(),inList=+active.has(b.handle)
    const p=b.translation(),q=b.rotation(),x=b.nextTranslation(),z=b.nextRotation()
    const same=+(p.x===x.x&&p.y===x.y&&p.z===x.z&&q.x===z.x&&q.y===z.y&&q.z===z.z&&q.w===z.w)
    const v=b.linvel(),u=b.angvel(),rest=+!(v.x||v.y||v.z||u.x||u.y||u.z)
    const k=[type,awake,inList,same,rest].join(',')
    bodies[k]=(bodies[k]??0)+1
   })
   result.bodies.push({frame,bodies})
 }
}
function finish(){
 const data=new Map()
 for(const s of result.shapes){
  const k=s.step+':'+s.key
  if(!data.has(k))data.set(k,{step:s.step,key:s.key})
  const a=data.get(k)
  for(const [name,v]of Object.entries(s))if(name!=='step'&&name!=='key')a[name]=(a[name]??0)+v
 }
 result.shapes=[...data.values()]
 writeFileSync(process.argv[4]+'.counts',JSON.stringify(result)+'\n',{flag:'wx'})
}
globalThis.__bindCounts=bind;globalThis.__finishCounts=finish
registerHooks({load(url,context,next){
 if(url!==target.href)return next(url,context)
 const source=script.replace(' current=__snap()',' current=__snap();__bindCounts(phys,()=>[sub,stepN+1])')
  .replace('  const b=sealed(),v=__snap()', '  __inspectBodies(frame);const b=sealed(),v=__snap()')
  .replace(' const load1=loadavg()',' __finishCounts();const load1=loadavg()')
 assert(source.includes('__finishCounts()')&&source.includes('__inspectBodies(frame)')&&source.includes('__bindCounts(phys,'))
 return {format:'module',source,shortCircuit:true}
}})
await import(target.href)
