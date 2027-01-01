// Deliberate post-route fault cases on the live, isolated production owner.
// No test mutation or extra update runs inside a timed player callback.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
export function check(st,members,out){
 const {phys,canvas,Rap:R}=st,w=phys.world,raw=w.colliders.raw,report={}
 const native=Object.getPrototypeOf(raw).coIsEnabled.bind(raw)
 const stats=()=>canvas.__p0SolverRead(), owner=()=>canvas.__p0SealedRead()
 const active=c=>native(c.handle)
 const rows=members.filter(c=>c.isValid()&&w.colliders.get(c.handle)===c)
 const key=c=>rows.indexOf(c)
 const save=()=>writeFileSync(join(out,'guards.json'),JSON.stringify(report,null,1)+'\n')
 const coldStep=()=>{
  for(let i=1;i<=5;i++){
   w.step()
   assert(!owner().fallback&&stats().armed&&!stats().bypass&&!stats().failed)
   if(stats().held)return
  }
  throw Error('no retained window')
 }
 const noLocks=()=>{const y=JSON.parse(canvas.dataset.m02UnifiedYard)
   return !y.routeGrant&&y.receiver.closed&&y.receiver.bufferEnabled&&y.receiver.bufferSolid&&!y.receiver.authority&&!y.receiver.donorMounted&&owner().buffers.every(Boolean)}
 assert(noLocks()); w.updateSceneQueries()
 const original=rows.filter(active)
 report.initial={n:rows.length,visible:original.length,masked:stats().held,region:stats().remaining}
 assert.equal(stats().held,0);coldStep()
 const off=original.filter(c=>!active(c)),pool=off.filter(c=>c.shapeType()===R.ShapeType.Cuboid)
 report.first={off:off.length,held:stats().held,boxes:pool.length}
 assert.equal(off.length,stats().held);assert(pool.length>8)
 save()
 const a=pool[0],p=a.translation()
 const far=pool.filter(c=>{const v=c.translation();return Math.hypot(p.x-v.x,p.y-v.y,p.z-v.z)>120})
 assert(far.length>2)
 const b=far[0],c=far.at(-1),d=far[1],q={x:0,y:0,z:0,w:1},v={x:0,y:-1,z:0}
 const o={x:p.x,y:p.y+1.6,z:p.z},ray=new R.Ray(o,v),ball=new R.Ball(.03)
 const who=x=>x===a&&x.isEnabled()&&!x.isSensor()
 let observed=false
 const pick=w.castRayAndGetNormal(ray,2,true,undefined,undefined,undefined,undefined,x=>{
  if(x===a)observed=active(x)
  return who(x)
 })
 assert(pick?.collider===a&&observed&&active(a))
 const shape=w.castShape(o,q,v,ball,0,2,true,undefined,undefined,undefined,undefined,who)
 assert(shape?.collider===a)
 assert.equal(w.intersectionWithShape(p,q,ball,undefined,undefined,undefined,undefined,who),a)
 const hits=[[],[],[],[]]
 w.intersectionsWithRay(ray,2,true,h=>{hits[0].push(key(h.collider));return true},undefined,undefined,undefined,undefined,who)
 w.intersectionsWithShape(p,q,ball,k=>{hits[1].push(key(k));return true},undefined,undefined,undefined,undefined,who)
 w.intersectionsWithPoint(p,k=>{hits[2].push(key(k));return true},undefined,undefined,undefined,undefined,who)
 w.collidersWithAabbIntersectingAabb(p,{x:.05,y:.05,z:.05},k=>{if(k===a)hits[3].push(key(k));return true})
 assert(hits.every(h=>h.includes(key(a))))
 report.cold={id:key(a),observed,ray:pick.timeOfImpact,shape:shape.time_of_impact??shape.timeOfImpact,hits,after:stats().held,range:stats().range}
 report.cold.afterFullBuild=stats().fullBuild;save()
 // Multi-hit and AABB reads are allowed to force a complete native index.
 // Measure the direct access in a new, positively identified cold step.
 coldStep()
 assert(!active(b)&&!active(c)); const cached=b.isEnabled.bind(b)
 assert(cached()&&active(b));assert(!active(c));assert(w.getCollider(c.handle)===c&&active(c))
 report.direct={cached:key(b),handle:key(c),remaining:stats().held};save()
 coldStep()
 assert(!active(a)&&!active(b))
 const before=stats()
 let nested
 const z=w.castRay(ray,2,true,undefined,undefined,undefined,undefined,x=>{
  if(x!==a)return false
  nested={borrowedWasMasked:!active(b),publicRead:cached(),seenDuring:active(b)}
  return true
 })
 report.borrowed={...nested,after:active(b),held:stats().held,returns:stats().returns-before.returns}
 save()
 assert(z?.collider===a&&nested?.borrowedWasMasked&&nested.publicRead&&active(b)&&!stats().held&&report.borrowed.returns===1)
 coldStep();assert(!active(a))
 w.updateSceneQueries()
 assert(original.every(active)&&!stats().held)
 report.full={count:original.filter(active).length,visible:original.length,allOn:true,restores:stats().restored}
 coldStep()
 // In front of a previously cold support, insert, change to sensor, move,
 // move back, disable, then remove via actual Rapier. No stale-hit shortcuts.
 const get=()=>w.castRay(ray,2,true,undefined,undefined,undefined,undefined,x=>(x===a||x===late)&&x.isEnabled()&&!x.isSensor())
 const late=w.createCollider(R.ColliderDesc.cuboid(.2,.06,.2).setTranslation(p.x,p.y+.8,p.z))
 const lateHits=[]
 report.pending=lateHits;save()
 function see(expected){const h=get();lateHits.push([h?.collider===late?'late':h?.collider===a?'support':'miss',h?.timeOfImpact]);save();assert(h?.collider===expected)}
 see(late);late.setSensor(true);see(a)
 assert(w.intersectionWithShape(late.translation(),q,ball,undefined,undefined,undefined,undefined,x=>x===late&&x.isSensor())===late)
 late.setSensor(false);see(late)
 late.setTranslation({x:p.x+1,y:p.y+.8,z:p.z});see(a)
 late.setTranslation({x:p.x,y:p.y+.8,z:p.z});see(late)
 late.setEnabled(false);see(a);late.setEnabled(true);see(late);w.removeCollider(late,true);see(a)
 delete report.pending;report.late={lateHits,sensorSeen:true,locks:noLocks()};save()
 coldStep()
 assert(!active(d));const invalidated=stats().invalidated
 d.setEnabled(false);assert(!active(d)&&stats().invalidated===invalidated+1)
 w.updateSceneQueries();assert(!active(d))
 coldStep();assert(!active(d));d.setEnabled(true);assert(active(d))
 report.publicEdit={id:key(d),invalidated:stats().invalidated-invalidated,disableHeld:true}
 coldStep()
 const beforeWide=stats().held
 w.collidersWithAabbIntersectingAabb({x:0,y:0,z:0},{x:33000,y:1,z:1},()=>true)
 assert(!stats().held&&original.every(active)&&noLocks())
 report.wide={before:beforeWide,after:stats().held,locks:noLocks(),owner:owner().fallback}
 coldStep();const last=stats().held
 w.projectPoint(p,true)
 report.unknown={before:last,after:stats().held,armed:stats().armed,why:owner().fallback,forge:[owner().active,owner().total],allOn:original.every(active),locks:noLocks()}
 save()
 assert(last>0&&!stats().held&&!stats().armed&&owner().fallback==='projectPoint'&&owner().active===owner().total&&original.every(active)&&noLocks())
 console.log('real full world guards ok')
}
