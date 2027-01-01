// Direct collider-pair distances. No scene-index write, no positional change.
const v=t=>[t.x,t.y,t.z]
export function watch(ph,p,u,d,dt,registry,jaw,out,n) {
 const k=ph.controller, count=k.numComputedCollisions()
 if(count<2 || out.length>=6 || Math.hypot(u.x,u.z)<2 || Math.hypot(d.x,d.z)>=k.offset())return
 const first=k.computedCollision(0)
 if(!first||!registry.has(first.collider))return
 if(out.some(q=>q.head===registry.get(first.collider)&&q.count===count&&q.ground===k.computedGrounded()))return
 const c=ph.capsule,P=c.translation(),Q=c.rotation(),Delta=u.clone().multiplyScalar(dt)
 const end={x:P.x+Delta.x,y:P.y+Delta.y,z:P.z+Delta.z}
 const sequence=[]
 for(let i=0;i<count;i++){
  const hit=k.computedCollision(i)
  sequence.push([registry.get(hit.collider),hit.toi,v(hit.translationDeltaApplied),v(hit.translationDeltaRemaining),v(hit.normal1),v(hit.witness1)])
 }
 const bodies=[]
 for(const [b,label] of registry){
  if(!b.isValid()||!b.isEnabled()||b.isSensor())continue
  const pos=b.translation()
  if(Math.hypot(P.x-pos.x,P.z-pos.z)>1.2)continue
  const start=b.contactShape(c.shape,P,Q,.13),stop=b.contactShape(c.shape,end,Q,.13)
  if(!start&&!stop)continue
  const shape=b.shape,rot=b.rotation()
  const info=s=>s?[s.distance,v(s.normal1),v(s.point1)]:null
  bodies.push({label,kinematic:b.parent()?.isKinematic()||false,type:b.shapeType(),pos:v(pos),rot:[...v(rot),rot.w],half:shape.halfExtents?v(shape.halfExtents):null,start:info(start),stop:info(stop)})
 }
 out.push({n,count,head:registry.get(first.collider),stage:jaw.stage,ground:k.computedGrounded(),was:ph.grounded,from:v(P),foot:v(p),requested:v(Delta),delta:v(d),offset:k.offset(),r:c.radius(),hh:c.halfHeight(),minFloor:Math.cos(k.maxSlopeClimbAngle()),nudge:k.normalNudgeFactor(),step:k.autostepMaxHeight(),bodies,sequence})
}
