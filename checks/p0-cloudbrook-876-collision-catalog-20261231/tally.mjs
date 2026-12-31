// Per-incarnation IDs use object identity. Never enumerate via World APIs that wake
// the full roster. No scene queries or extra physics steps. Private traces only.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
const coll=new Map(),bodies=new Map(),snapshots=[],logs=new Map(),files=new Map()
const g=globalThis
let n=0,mask,maskCalls=0,index=[],indexCalls=0,readPhase='boot'
const inc=(m,k)=>m[k]=(m[k]||0)+1
g.__tag876=(loc,k,o,meta)=>{
 if(k==='createRigidBody'||k==='createCollider'){
  const group=k==='createRigidBody'?bodies:coll
  assert(!group.has(o))
  group.set(o,{id:group.size+1,loc,meta,created:n,hits:{}})
 }else if(coll.has(o))coll.get(o).via=loc
 return o
}
g.__hit876=(loc,k,o)=>{
 if(!o)return o
 const v=coll.get(o)||coll.get(o.collider)
 if(v){
  const tag=loc+' '+k
  inc(v.hits,readPhase)
  if(!logs.has(tag))logs.set(tag,new Map())
  const log=logs.get(tag)
  if(!log.has(v.id))log.set(v.id,{})
  inc(log.get(v.id),readPhase)
 }
 return o
}
export function live(w){
 const cs=[],bs=[]
 for(const [c,d] of coll)if(w.colliders.get(c.handle)===c)cs.push([c,d])
 for(const [b,d] of bodies)if(w.bodies.get(b.handle)===b)bs.push([b,d])
 assert.equal(cs.length,w.colliders.len(),'unmapped collider')
 assert.equal(bs.length,w.bodies.len(),'unmapped body')
 return {cs,bs}
}
const count=(cs,test)=>cs.reduce((a,[c])=>a+Number(test(c)),0)
const checkpoints=new Set([1,7,16,20,24,27,34,40,44])
g.__mask876=(w,handles)=>{
 if(!checkpoints.has(n)||++maskCalls!==(n===24?7:6))return
 const {cs}=live(w),m=new Set(handles)
 assert.equal(m.size,handles.length)
 assert.equal(count(cs,c=>m.has(c.handle)&&!c.isEnabled()),m.size)
 assert.equal(count(cs,c=>m.has(c.handle)&&g.__sealed876.byHandle.has(c.handle)),0)
 mask={masked:m.size,enabled:count(cs,c=>c.isEnabled()),members:cs.filter(([c])=>m.has(c.handle)).map(([,d])=>d.id)}
}
g.__index876=w=>{
 if(n===0||!g.__sealed876||w!==g.__sealed876.world)return
 indexCalls++
 if(index.some(x=>x.n===n))return
 const {cs}=live(w)
 index.push({n,registered:cs.length,enabled:count(cs,c=>c.isEnabled()),forgeEnabled:count(cs,c=>c.isEnabled()&&g.__sealed876.byHandle.has(c.handle))})
}
export function frame(k){
 n=k;mask=undefined;maskCalls=0;readPhase=n<12?'spawn':n<24?'surface':n===24?'jump':n<32?'crystal':'underground'
}
function v3(v){return [v.x,v.y,v.z]}
function motion(b){return !b?'fixed':b.isDynamic()?'dynamic':b.isKinematic()?'kinematic':'attached-fixed'}
function describe(c,d){
 const R=g.__rap876,t=R.ShapeType[c.shapeType()],p=c.translation(),q=c.rotation(),Q=[q.x,q.y,q.z,q.w]
 let half,triangles,mesh,y0,y1,centerRay=null
 const tags=[c.collisionGroups(),c.solverGroups(),c.activeCollisionTypes(),c.activeEvents(),c.activeHooks(),+c.isSensor(),c.contactSkin(),c.friction(),c.restitution(),c.frictionCombineRule(),c.restitutionCombineRule()]
 if(t==='Cuboid'){
  half=v3(c.halfExtents())
  const dy=Math.abs(2*(q.x*q.y+q.w*q.z))*half[0]+Math.abs(1-2*(q.x*q.x+q.z*q.z))*half[1]+Math.abs(2*(q.y*q.z-q.w*q.x))*half[2]
  y0=p.y-dy;y1=p.y+dy
  // Query individual primitives in isolation; never the live world's query pipeline.
  if(!c.parent()){
   const ray=new R.Ray({x:p.x,y:y1+1,z:p.z},{x:0,y:-1,z:0})
   const hit=c.castRayAndGetNormal(ray,y1-y0+2,true)
   centerRay=hit?hit.normal.y:null
  }
 }else if(t==='TriMesh'){
  const v=c.vertices(),i=c.indices()
  triangles=i.length/3;mesh=createHash('sha256').update(v).update(i).digest('hex')
  y0=Infinity;y1=-Infinity
  for(let j=0;j<v.length;j+=3){
   const y=p.y+2*(q.x*q.y+q.w*q.z)*v[j]+(1-2*(q.x*q.x+q.z*q.z))*v[j+1]+2*(q.y*q.z-q.w*q.x)*v[j+2]
   y0=Math.min(y0,y);y1=Math.max(y1,y)
  }
 }else if(t==='Ball'||t==='Cylinder'||t==='Capsule'){
  const r=c.radius(),h=t==='Ball'?0:c.halfHeight()
  half=[r,h,r];const dy=h*Math.abs(1-2*(q.x*q.x+q.z*q.z))+r
  y0=p.y-dy;y1=p.y+dy
 }
 const b=c.parent(),owner=b&&bodies.get(b)
 if(b)assert(owner)
 return {id:d.id,loc:d.loc,meta:d.meta,via:d.via,created:d.created,shape:t,body:owner?.id,motion:motion(b),p:v3(p),Q,half,triangles,mesh,y0,y1,tags,centerRay}
}
const save=(root,name,x)=>writeFileSync(join(root,name),JSON.stringify(x)+'\n',{flag:'wx'})
export function collect(root,w,s,reg,guard){
 if(!checkpoints.has(n))return
 const {world,byHandle,pins,shared}=g.__sealed876,{w:rw,indexed,cold}=g.__regions876
 assert(w===world&&w===rw);assert.equal(byHandle.size,7784)
 assert.equal(maskCalls,n===24?7:6);assert.equal(mask.masked,reg.masked)
 const {cs,bs}=live(w),has=c=>byHandle.has(c.handle)
 const active=count(cs,c=>has(c)&&c.isEnabled())
 assert.equal(active,s.active);assert.equal(count(cs,has),byHandle.size)
 const enabled=count(cs,c=>c.isEnabled())
 assert.equal(enabled,mask.enabled+mask.masked)
 const moved=[],f=[],l=[],off=[],eligible=[],protectedPins=[],sharedIDs=[]
 for(const [c,d] of cs){
  if(!files.has(d.id))files.set(d.id,describe(c,d))
  const p=c.translation(),q=c.rotation(),org=files.get(d.id)
  if(![p.x,p.y,p.z,q.x,q.y,q.z,q.w].every((x,i)=>x===(i<3?org.p[i]:org.Q[i-3])))moved.push(d.id)
  const h=c.handle
  if(has(c)){f.push(d.id);assert.equal(c.isEnabled(),byHandle.get(h).live);if(c.isEnabled())l.push(d.id)}
  if(!c.isEnabled())off.push(d.id)
  if(indexed.has(h))eligible.push(d.id)
  if(pins.includes(h))protectedPins.push(d.id)
  if(shared.has(h))sharedIDs.push(d.id)
 }
 assert.equal(protectedPins.length,2);assert.equal(sharedIDs.length,319)
 assert.equal(mask.masked,cold.size)
 const snap={n,maskCalls,steps:s.steps,registered:cs.length,bodies:bs.length,registeredForge:f.length,active,enabled,masked:mask.masked,solverEnabled:mask.enabled,
  shared:sharedIDs.length,otherDisabled:off.length-f.length+l.length,stepsMasked:reg.steps,restored:reg.restored,bypass:reg.bypass,maskEligible:eligible.length,
  activated:reg.activated,invalidated:reg.invalidated,queries:s.queries,fullIndexes:s.fullIndexes,buffers:s.buffers,vehicles:guard.vehicles,lifts:guard.lifts}
 snapshots.push(snap)
 const rb=bs.map(([b,d])=>({id:d.id,loc:d.loc,meta:d.meta,motion:motion(b),enabled:b.isEnabled(),pieces:b.numColliders()}))
 console.log('frame',n,'live',cs.length,bs.length,active,enabled,mask.masked,mask.enabled)
 save(root,'snapshot-'+n+'.json',{snap,moved,ids:cs.map(([,d])=>d.id),rb,f,l,off,eligible,protectedPins,sharedIDs,mask:mask.members})
 if(n===1||n===24)save(root,'items-'+n+'.json',[...files.values()])
}
export function done(root){
 save(root,'items.json',[...files.values()])
 save(root,'hits.json',[...logs].map(([k,v])=>[k,[...v]]))
 return {indexCalls,index,snapshots,taggedAcrossAllWorlds:[coll.size,bodies.size],union:files.size,rapier:g.__rap876.version()}
}
