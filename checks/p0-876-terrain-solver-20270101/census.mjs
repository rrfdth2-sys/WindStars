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
import {deflateRawSync} from 'node:zlib'
let pending=null,root,stage,begin,thread,sampled=false
const timings=[],replays=[],maskSeries=[],pause=[],started=()=>process.threadCpuUsage()
export function start(where){root=where}
export function stepName(name,phase,inspect=false){
 n++;stage=name;readPhase=phase;maskCalls=0;sampled=inspect
}
g.__index876=w=>{
 if(!g.__sealed876||w!==g.__sealed876.world)return
 indexCalls++
 if(index.some(x=>x.n===n))return
 const {cs}=live(w)
 index.push({n,stage,registered:cs.length,enabled:count(cs,c=>c.isEnabled()),forgeEnabled:count(cs,c=>c.isEnabled()&&g.__sealed876.byHandle.has(c.handle))})
}
function binary(w,handles,cs){
 // This is a data-only copy. No world mutation, no activation or scene query.
 const bytes=w.serializationPipeline.serializeAll(w.gravity,w.integrationParameters,w.islands,w.broadPhase,w.narrowPhase,w.bodies,w.colliders,w.impulseJoints,w.multibodyJoints)
 const data=deflateRawSync(bytes,{level:1}),name=stage+'.deflate'
 writeFileSync(join(root,name),data,{flag:'wx'})
 const hash=createHash('sha256').update(bytes).digest('hex')
 const h2id=new Map(cs.map(([c,d])=>[c.handle,d.id]))
 save(root,stage+'.handles.json',{members:cs.map(([c,d])=>[d.id,c.handle]),masked:handles.map(h=>h2id.get(h))})
 replays.push({stage,name,hash,bytes:bytes.length,compressed:data.length})
}
g.__duringMask=(w,handles,step)=>{
 maskCalls++
 maskSeries.push([step,n,handles.length])
 if(sampled&&maskCalls===6){
  assert(!pending)
  const {cs,bs}=live(w),m=new Set(handles)
  const {world,byHandle,pins,shared}=g.__sealed876,{w:rw,indexed,cold}=g.__regions876
  assert(w===world&&w===rw);assert.equal(byHandle.size,7784)
  assert.equal(m.size,handles.length);assert.equal(m.size,cold.size)
  const ids=[],f=[],l=[],off=[],on=[],mask=[],eligible=[],protectedPins=[],moving=[],changed=[],awake=[],sharedIDs=[]
  for(const [c,d]of cs){
   const id=d.id,h=c.handle,a=c.isEnabled()
   ids.push(id)
   if(!files.has(id))files.set(id,describe(c,d))
   const p=c.translation(),q=c.rotation(),org=files.get(id)
   if(![p.x,p.y,p.z,q.x,q.y,q.z,q.w].every((x,i)=>x===(i<3?org.p[i]:org.Q[i-3])))changed.push(id)
   if(c.parent()){moving.push(id);if(!c.parent().isSleeping())awake.push(id)}
   if(byHandle.has(h)){f.push(id);assert.equal(a,byHandle.get(h).live);if(a)l.push(id)}
   if(a)on.push(id)
   else if(m.has(h)){assert(!byHandle.has(h));mask.push(id)}
   else if(!byHandle.has(h))off.push(id)
   if(indexed.has(h))eligible.push(id)
   if(pins.includes(h))protectedPins.push(id)
   if(shared.has(h))sharedIDs.push(id)
  }
  assert.equal(protectedPins.length,2);assert(protectedPins.every(id=>on.includes(id)))
  assert.equal(mask.length,m.size);assert.equal(ids.length,on.length+off.length+mask.length+f.length-l.length)
  const rb=bs.map(([b,d])=>({id:d.id,loc:d.loc,meta:d.meta,motion:motion(b),enabled:b.isEnabled(),asleep:b.isSleeping(),pieces:b.numColliders()}))
  const snap={n,stage,step,registered:cs.length,bodies:bs.length,registeredForge:f.length,active:l.length,masked:mask.length,solverEnabled:on.length,otherDisabled:off.length,eligible:eligible.length,shared:sharedIDs.length}
  pending={step,w,cs,details:{snap,ids,rb,f,l,off,on,mask,eligible,protectedPins,moving,awake,changed,sharedIDs}}
  if(['meadow-idle','cave-idle'].includes(stage))binary(w,handles,cs)
 }
 thread=started();begin=performance.now()
}
g.__narrow=(w,step)=>{
 const wall=performance.now()-begin,c=process.threadCpuUsage(thread)
 timings.push([step,n,stage,wall,(c.system+c.user)/1000,!!pending])
 if(!pending)return
 assert(pending.step===step&&w===pending.w)
 const {cs,details:d}=pending,pairList=[],phase=w.narrowPhase,byHandle=new Map(cs.map(([c,v])=>[c.handle,v.id]))
 let skipped=0
 for(const [c,v]of cs)if(c.isEnabled())phase.contactPairsWith(c.handle,h=>{
  const j=byHandle.get(h)
  if(j===undefined)skipped++
  else if(v.id<j)pairList.push([c.handle,h,v.id,j])
 })
 const pairs=[]
 for(const [a,b,i,j]of pairList){
  let manifolds=0,points=0,solved=0,impulse=0
  phase.contactPair(a,b,m=>{
   manifolds++;points+=m.numContacts();solved+=m.numSolverContacts()
   for(let k=0;k<m.numContacts();k++)impulse+=Math.abs(m.contactImpulse(k))
  })
  pairs.push([i,j,manifolds,points,solved,impulse])
 }
 const valid=new Set(d.on)
 assert.equal(skipped,0)
 assert.equal(pairs.filter(([a,b])=>!valid.has(a)||!valid.has(b)).length,0)
 const snap=d.snap
 Object.assign(snap,{potential:pairs.length,touch:pairs.filter(x=>x[3]).length,withSolverRows:pairs.filter(x=>x[4]).length,rows:pairs.reduce((a,x)=>a+x[4],0),nonzeroImpulse:pairs.filter(x=>x[5]>0).length})
 snapshots.push(snap)
 save(root,'snapshot-'+n+'.json',{...d,pairs})
 pending=null
}
export function finish(w,s,reg){
 if(!sampled)return
 const snap=snapshots.at(-1)
 assert(snap&&snap.n===n&&snap.step===s.steps&&snap.step===reg.restored)
 const {cs}=live(w)
 snap.between=count(cs,c=>c.isEnabled())
 assert.equal(snap.between,snap.masked+snap.solverEnabled)
 assert.equal(s.active,snap.active);assert.equal(reg.masked,snap.masked)
 Object.assign(snap,{activated:reg.activated,invalidated:reg.invalidated,queries:s.queries,fullIndexes:s.fullIndexes,restored:reg.restored})
}
export function done(){
 save(root,'items.json',[...files.values()])
 save(root,'hits.json',[...logs].map(([k,v])=>[k,[...v]]))
 assert.equal(timings.length,maskSeries.length)
 return {indexCalls,index,snapshots,tagged:[coll.size,bodies.size],union:files.size,rapier:g.__rap876.version(),timings,maskSeries,replays}
}
