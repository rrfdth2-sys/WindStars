// Experimental owner only for a fresh, closed binding lab. OFF unless explicitly selected.
// No raw Collider/handle escapes into application code. Test diagnostics are separate.
import assert from 'node:assert/strict'
import {R,ids,queryBounds,overlaps,vec,swept} from './entry.mjs'
export const now=()=>performance.now()
const finite=b=>b && b.min?.length===3 && b.max?.length===3 &&
 [0,1,2].every(i=>Number.isFinite(b.min[i])&&Number.isFinite(b.max[i])&&b.min[i]<=b.max[i])
export function current(w,h){
 if(!w.colliders.raw.contains(h))return
 const c=w.colliders.get(h)
 if(c?.handle===h&&c.isValid())return c
}
export function validate(c,d){
 assert(c?.isValid()&&c.isEnabled()&&!c.parent()&&!c.isSensor())
 assert.equal(c.shapeType(),R.ShapeType.TriMesh)
 assert.equal(c.shape.flags,R.TriMeshFlags.FIX_INTERNAL_EDGES)
 assert.deepEqual(vec(c.translation()),vec(d.translation).map(Math.fround))
 const q=c.rotation()
 assert.deepEqual([q.x,q.y,q.z,q.w],[0,0,0,1])
 for(const key of ['collisionGroups','solverGroups','activeEvents','activeCollisionTypes','activeHooks',
  'contactSkin','friction','density','restitution','frictionCombineRule','restitutionCombineRule','contactForceEventThreshold']){
  assert.equal(c[key](),Number.isInteger(d[key])?d[key]:Math.fround(d[key]),key)
 }
 // FIX_INTERNAL_EDGES can renumber vertices. Check both the input buffers and
 // the native ordered triangle stream, including every corner and winding.
 assert.deepEqual(c.shape.vertices,d.shape.vertices)
 assert.deepEqual(c.shape.indices,d.shape.indices)
 const points=c.vertices(),idx=c.indices()
 assert.equal(idx.length,d.shape.indices.length)
 for(let i=0;i<idx.length;i++)for(let k=0;k<3;k++)
  assert.equal(points[3*idx[i]+k],d.shape.vertices[3*d.shape.indices[i]+k])
}
export function pilot(lab,actors,{enabled=false}={}){
 const {w,objects,reverse,recipes}=lab
 const min=[Infinity,Infinity,Infinity],max=min.map(x=>-x)
 const check=id=>{
  const c=objects.get(id)
  assert(c&&current(w,c.handle)===c&&reverse.get(c.handle)===id)
  validate(c,recipes.get(id)())
  return c
 }
 for(const id of ids){
  const c=check(id),v=c.vertices(),p=vec(c.translation())
  for(let i=0;i<v.length;i++){
   const k=i%3,x=p[k]+v[i]
   min[k]=Math.min(min[k],x-.1);max[k]=Math.max(max[k],x+.1)
  }
 }
 const cell={min,max},exit={min:min.map(x=>x-6),max:max.map(x=>x+6)}
 const events=[],tokens=new Map(ids.map(id=>[id,Object.freeze({id})]))
 const leases=new Set()
 let hot=true,stop=enabled?'':'default-off',n=0,ready=90,queries=0,depth=0,checks=0
 function change(load,why){
  if(load===hot)return
  assert.equal(depth,0,'never edit during a native callback')
  const start=now(),count=w.colliders.raw.len()
  let editStart=start,editEnd
  if(load){
   // The disposable world is abandoned on native failure, never continue partially mounted.
   const batch=ids.map(id=>[id,w.createCollider(recipes.get(id)())])
   editEnd=now()
   for(const [id,c]of batch){
    assert(!objects.has(id)&&!reverse.has(c.handle))
    objects.set(id,c);reverse.set(c.handle,id)
    check(id)
   }
  }else{
   assert.equal(leases.size,0)
   // Audit every immutable member before any removal. Reject a changed owner.
   let list
   try{list=ids.map(check)}catch{stop='edited-member';return}
   editStart=now()
   for(const c of list.reverse()){
    const h=c.handle,id=reverse.get(h)
    w.removeCollider(c,false)
    assert(!w.colliders.raw.contains(h)&&!c.isValid())
    reverse.delete(h);objects.delete(id)
   }
  }
  const mid=now()
  editEnd??=mid
  w.updateSceneQueries()
  const end=now()
  hot=load
  assert.equal(w.colliders.raw.len(),count+(load?1:-1)*ids.length)
  events.push({n,why,load,count,after:w.colliders.raw.len(),editMs:editEnd-editStart,auditAndMapMs:mid-start-(editEnd-editStart),rebuildMs:end-mid,totalMs:end-start})
 }
 function warm(why){
  change(true,why)
  ready=n+90
 }
 function fail(why){warm(why);stop=why}
 function advance(state){
  if(!stop){
   let protect=false,reason='coverage'
   if(!state||state.known!==true||!Number.isFinite(w.timestep)||Math.abs(w.timestep-1/60)>1e-8||w.bodies.len()!==actors.length||new Set(actors.map(a=>a.body)).size!==actors.length||
     !Array.isArray(state.requests)||!Array.isArray(state.occupied)||!Array.isArray(state.reserved)){
    fail('incomplete-roster')
   }else{
    for(const {body:b,radius} of actors){
     if(!b.isValid()||!b.isEnabled()||w.getRigidBody(b.handle)!==b||!Number.isFinite(radius)||radius<=0){fail('invalid-actor');break}
     const p=vec(b.translation()),d=vec(b.linvel()),dt=w.timestep
     const q=b.isKinematic()?vec(b.nextTranslation()):p.map((x,i)=>x+d[i]*dt)
     const box=swept(p,q,radius+12+Math.hypot(...d)*(3+dt))
     if(!finite(box)){fail('unknown-motion');break}
     if(overlaps(box,exit))protect=true
    }
    for(const box of [...state.requests,...state.occupied,...state.reserved]){
     if(!finite(box)){fail('unknown-request');break}
     if(overlaps(box,exit)){protect=true;reason='request/occupancy/reservation'}
    }
   }
   if(!stop){
    if(leases.size||protect)warm(leases.size?'lease':reason)
    else if(n>=ready&&hot)change(false,'vacant')
   }
   checks++
  }
  w.step()
  n++
 }
 function borrow(token){
  if(!token||tokens.get(token.id)!==token){fail('unknown-access');return}
  warm('borrow')
  const c=check(token.id),ref={}
  leases.add(ref)
  return {read(){assert(leases.has(ref));return c},release(){assert(leases.delete(ref));ready=n+90}}
 }
 // All bound reads in this closed fixture go through this function. No game-wide interception.
 function call(key,...args){
  assert.equal(depth,0,'no reentrant queries in this lab')
  const b=queryBounds(key,args)
  if(!finite(b))fail('unknown-query')
  else if(overlaps(b,cell))warm(key)
  queries++
  depth++
  try{return w[key](...args)}finally{depth--}
 }
 return {advance,call,borrow,token:id=>tokens.get(id),events,
  snapshot:()=>({hot,stop,n,queries,checks,leases:leases.size,ready,changes:events.length})}
}
