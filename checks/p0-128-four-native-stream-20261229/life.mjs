import assert from 'node:assert/strict'
import {R,T,mount,parts,roles,ids,vec,sha} from './entry.mjs'
import {pilot,current} from './owner.mjs'
import {audit} from './audit.mjs'
import {empty} from './metrics.mjs'
const v=(x,y,z)=>new T.Vector3(x,y,z)
const down=v(0,-1,0)
const target=parts.find(p=>p.role==='carriage-deck')
const mid=(p,k)=>p.positions.filter((_,i)=>i%3===k).reduce((a,b)=>a+b,0)/(p.positions.length/3)
const center=v(mid(target,0),29,mid(target,2))
const near={min:center.toArray(),max:center.toArray()}
const far=i=>v(8*i,5,2)
function rayFor(c){
 const verts=c.vertices(),tri=c.indices()
 const [a,b,d]=[0,1,2].map(j=>new T.Vector3().fromArray(verts,3*tri[j]))
 const n=b.clone().sub(a).cross(d.clone().sub(a)).normalize()
 const p=a.clone().add(b).add(d).multiplyScalar(1/3).add(c.translation()).addScaledVector(n,.06)
 return new R.Ray(p,n.negate())
}
function filtered(o,reverse,rays){
 const rows=rays.map(([id,ray])=>{
  const hit=o.call('castRayAndGetNormal',ray,.12,true,undefined,undefined,undefined,undefined,c=>reverse.get(c.handle)===id)
  assert(hit&&reverse.get(hit.collider.handle)===id)
  return [id,hit.timeOfImpact,...vec(hit.normal)]
 })
 return {n:rows.length,digest:sha(JSON.stringify(rows))}
}
function openHits(o,reverse,rays){
 return rays.map(([id,ray])=>{
  const hit=o.call('castRayAndGetNormal',ray,.12,true)
  assert(hit&&reverse.has(hit.collider.handle))
  return [reverse.get(hit.collider.handle)===id,reverse.get(hit.collider.handle),hit.timeOfImpact,...vec(hit.normal)]
 })
}
function compare(a,b){
 return {n:a.length,own:b.filter(r=>r[0]).length,changedOwner:b.filter((r,i)=>r[1]!==a[i][1]).length,
  changedToi:b.filter((r,i)=>r[2]!==a[i][2]).length,changedNormal:b.filter((r,i)=>r.slice(3).some((x,j)=>x!==a[i][j+3])).length,
  substitutions:b.flatMap((r,i)=>r[1]===a[i][1]?[]:[{probe:i,before:roles.get(a[i][1]),after:roles.get(r[1]),toi:r[2],ny:r[4]}]),
  digest:sha(JSON.stringify(b))}
}
function deck(o,reverse){
 const hit=o.call('castRayAndGetNormal',new R.Ray(center,down),24,true)
 assert(hit)
 return {role:roles.get(reverse.get(hit.collider.handle)),ny:hit.normal.y,toi:hit.timeOfImpact}
}
export function life(){
 const lab=mount(),{w,objects,reverse}=lab,verify=audit(lab)
 const actors=['player','car','lift','prop'].map((kind,i)=>{
  const desc=i===3?R.RigidBodyDesc.dynamic():R.RigidBodyDesc.kinematicPositionBased()
  const body=w.createRigidBody(desc.setTranslation(...far(i).toArray()))
  const c=w.createCollider(i===0?R.ColliderDesc.capsule(.56,.30):R.ColliderDesc.cuboid(.4,.4,.4),body)
  assert(c.isValid())
  if(i===3)body.sleep()
  return {kind,body,radius:1}
 })
 w.updateSceneQueries()
 const o=pilot(lab,actors,{enabled:true}),marks=[]
 const mark=(label,hot=true)=>{
  const row=verify(label,o)
  assert.equal(row.hot,hot,label)
  marks.push(row)
 }
 const run=(n=1,state=empty)=>{for(let i=0;i<n;i++)o.advance(state)}
 const untilCold=()=>{
  const t=o.snapshot()
  assert(t.hot&&!t.stop&&t.ready>=t.n)
  run(t.ready-t.n)
  assert(o.snapshot().hot)
  run()
  assert(!o.snapshot().hot)
 }
 const shift=(i,p)=>{
  const b=actors[i].body
  b.setTranslation(p,true)
  if(i===3)b.sleep();else b.setNextKinematicTranslation(p)
 }
 const rays=ids.map(id=>[id,rayFor(objects.get(id))])
 const original=openHits(o,reverse,rays),open=[compare(original,original)]
 const reference=filtered(o,reverse,rays),baseDeck=deck(o,reverse)
 mark('initial')
 const token=o.token(ids[0]),lease=o.borrow(token)
 // Diagnostics only: retain the JS object after release to test the unsafe legacy path.
 const cached=lease.read(),old=cached.handle
 run(97);mark('borrowed')
 assert.equal(lease.read(),cached)
 lease.release();assert.throws(()=>lease.read())
 run(90);mark('grace-end')
 run();mark('vacant',false)
 assert(!cached.isValid()&&!current(w,old)&&!w.colliders.raw.contains(old)&&!reverse.has(old))
 // Add a real late obstruction at the bridge. Its first free slot belonged to the truss.
 const blocker=w.createCollider(R.ColliderDesc.cuboid(.15,.1,.15).setTranslation(center.x,28,center.z))
 w.updateSceneQueries()
 assert.notEqual(old,blocker.handle)
 const alias={
  oldObjectValid:cached.isValid(),rawContainsOld:w.colliders.raw.contains(old),jsContainsOld:w.colliders.contains(old),
  legacyLookupPointsToBlocker:w.getCollider(old)===blocker,checkedRejectsOld:!current(w,old),
  blockerHasDifferentHandle:old!==blocker.handle,blockerHasNoTrussName:!reverse.has(blocker.handle)
 }
 assert.deepEqual(Object.values(alias),[false,false,true,true,true,true,true])
 mark('late-blocker-before-read',false)
 const hit=o.call('castRayAndGetNormal',new R.Ray(center,down),24,true)
 assert(hit?.collider===blocker&&Math.abs(hit.timeOfImpact-.9)<.0001)
 mark('first-query-blocked')
 const restored=objects.get(token.id)
 assert(restored!==cached&&restored.isValid()&&restored.handle!==old&&reverse.get(restored.handle)===token.id)
 assert.equal(current(w,blocker.handle),blocker)
 open.push(compare(original,openHits(o,reverse,rays)))
 const after=filtered(o,reverse,rays)
 assert.deepEqual(after,reference)
 w.removeCollider(blocker,false);w.updateSceneQueries()
 assert.deepEqual(deck(o,reverse),baseDeck)
 mark('blocker-cleared')
 untilCold();mark('cold-for-reference',false)
 const next=o.borrow(token)
 assert.equal(reverse.get(next.read().handle),token.id)
 assert(!current(w,old))
 next.release();mark('direct-reacquire')
 untilCold()
 const back=filtered(o,reverse,rays)
 assert.deepEqual(back,reference)
 open.push(compare(original,openHits(o,reverse,rays)))
 mark('first-query-is-truss')
 untilCold()
 actors[0].body.setNextKinematicTranslation(center)
 run();mark('next-player')
 for(let i=1;i<4;i++)shift(i,center.clone().add(v(i*2,0,0)))
 run(99);mark('four-actors')
 shift(0,far(0));shift(1,far(1));run(99);mark('lift-and-prop')
 shift(2,far(2));run(99)
 assert(actors[3].body.isSleeping())
 mark('sleeping-prop')
 shift(3,far(3));untilCold();mark('all-away',false)
 for(const key of ['requests','occupied','reserved']){
  run(94,{...empty,[key]:[near]});mark(key);untilCold()
 }
 actors[1].body.setNextKinematicTranslation(center)
 run();mark('next-car')
 shift(1,far(1));run(2);untilCold()
 actors[2].body.setNextKinematicTranslation(center)
 run();mark('next-lift')
 shift(2,far(2));run(2);untilCold()
 // Outside the fixed halo, a moving body must still protect the predicted range.
 const prop=actors[3].body
 prop.setTranslation(center.clone().add(v(-38,0,0)),true);prop.setLinvel(v(8,0,0),true)
 run();mark('speed-prediction')
 prop.setLinvel(v(0,0,0),true);shift(3,far(3));untilCold()
 const farRead=o.call('castRay',new R.Ray(v(-50,100,0),down),.5,true)
 assert(!farRead);mark('far-query',false)
 const project=o.call('projectPoint',center,true)
 assert(project)
 mark('unsupported-query-restores')
 run(93);mark('fallback-sticky')
 assert.equal(o.snapshot().stop,'unknown-query')
 const result={marks,events:o.events,alias,baseDeck,firstObstructionToi:hit.timeOfImpact,open,reference,after,back}
 w.free()
 return result
}

export function negatives(){
 const out=[]
 for(const scenario of ['default-off','edited-member','incomplete-roster','unknown-request','unknown-access']){
  const a=mount(),{w,objects}=a,verify=audit(a)
  const o=scenario==='default-off'?pilot(a,[]):pilot(a,[],{enabled:true})
  if(scenario==='edited-member')objects.get(ids.at(-1)).setFriction(.25)
  for(let i=0;i<91;i++)o.advance(empty)
  const before=verify('before',o)
  if(scenario==='incomplete-roster'){
   w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased())
   o.advance(empty)
  }else if(scenario==='unknown-request'){
   o.advance({...empty,requests:[{min:[NaN,0,0],max:[0,0,0]}]})
  }else if(scenario==='unknown-access'){
   assert(!o.borrow({id:ids[0]}))
  }
  if(scenario==='edited-member')assert.equal(objects.get(ids.at(-1)).friction(),.25)
  const after=verify('after',o)
  assert(after.hot&&after.stop===scenario)
  assert.equal(before.hot,scenario==='edited-member'||scenario==='default-off')
  out.push({scenario,before,after,events:o.events})
  w.free()
 }
 return out
}
