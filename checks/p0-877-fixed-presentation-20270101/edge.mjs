// Optional QA-only guard for the adjacent stationary branch's exposed first rail head.
// This module is not linked into the shipped game. No name matching in collision queries.
export function edgeRequest(k,head,foot,velocity,prior,dt){
 if(k.numComputedCollisions()!==20||!k.computedGrounded())return
 const eps=k.offset(),minY=Math.cos(k.maxSlopeClimbAngle()),x=velocity.x*dt,y=velocity.y*dt,z=velocity.z*dt,h=Math.hypot(x,z)
 if(!(h>eps&&y<=0&&y>=-eps&&Math.hypot(prior.x,prior.z,prior.y)<eps))return
 let fixed,normal
 for(let i=0;i<20;i++){
  const t=k.computedCollision(i)
  if(!t||!head.has(t.collider)||!(t.normal1.y>=minY&&Math.abs(t.witness1.y-foot.y)<.32))return
  if(i===0){
   fixed=t.collider;normal=t.normal1
   if(!fixed.isValid()||!fixed.isEnabled()||fixed.parent()||fixed.isSensor())return
  }else if(t.collider!==fixed||normal.x*t.normal1.x+normal.z*t.normal1.z+normal.y*t.normal1.y<.99)return
 }
 // Only grazing contacts. Slide toward the clear side, no lift, no speed gain.
 const scale=Math.hypot(normal.x,normal.z),nx=normal.x/scale,nz=normal.z/scale
 const inward=-(x*nx+z*nz)
 if(!(inward>0&&inward<h*.5))return
 const dx=x+nx*(inward+eps),dz=z+nz*(inward+eps),c=Math.min(1,h/Math.hypot(dx,dz))
 return {x:dx*c,y,z:dz*c}
}
export function retry(phys,game,rail,head,foot,v,prior,dt){
 if(!phys.grounded||phys.support||rail.busy()||rail.mounted()||
    game.air||game.swim||game.climb||game.fly||game.glide||game.left>0||game.burst>0||
    !(game.anim==='run'||game.anim==='walk')||game.chargeProgress>0||game.queue.length)return
 const k=phys.controller,request=edgeRequest(k,head,foot,v,prior,dt)
 if(!request)return
 // Original sweep saw one fixed head exclusively. Never exclude it or any other shape.
 k.computeColliderMovement(phys.capsule,request,undefined,undefined,undefined)
 return {request,delta:k.computedMovement(),grounded:k.computedGrounded()}
}
