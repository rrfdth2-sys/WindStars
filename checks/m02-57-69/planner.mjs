// Read-only tests of the 57 planner. The actual ride always uses the unmodified world.
// Drop or change observations on an isolated port. Never insert a body or apply a plan.
import assert from 'node:assert/strict'
export function checks({R,T,w,phys,game,world,scene,frame,s,p,probe,planModule,snap}){
 const {dryStep,inPatch,parkingCue}=planModule,V=T.Vector3,f=frame(s)
 const before=snap(),seat=p.clone()
 assert(before.v===0&&before.arm==='brake'&&before.command==='PARK'&&before.s===s&&!before.station&&!before.block)
 assert(inPatch(s)&&inPatch(78.32)&&inPatch(81.04)&&!inPatch(78.31999)&&!inPatch(81.04001))
 assert(!inPatch(NaN)&&!inPatch(Infinity)&&!parkingCue(s,0)&&!parkingCue(s,Infinity)&&!parkingCue(NaN,3))
 const center=f.p.clone().addScaledVector(f.u,.63)
 const body=w.intersectionWithShape(center,new T.Quaternion(),new R.Ball(.01),undefined,undefined,undefined,undefined,
    c=>c.isEnabled()&&!c.isSensor()&&c.shapeType()===R.ShapeType.Cuboid&&center.distanceTo(c.translation())<.00001)
 const models=[]
 scene.traverse(m=>{if(m.isMesh&&m.material?.color?.getHex()===0xcd9b59&&
    m.getWorldPosition(new V()).distanceTo(new V(...probe.rim))<.00001)models.push(m.parent)})
 assert(body&&models.length===1)
 const near=f.p.clone().addScaledVector(f.right,-2.02)
 const raw=w.castRayAndGetNormal(new R.Ray(near.clone().add(new V(0,1,0)),new V(0,-1,0)),5,true,
   undefined,undefined,undefined,undefined,c=>c.isEnabled()&&!c.isSensor()&&c.handle!==phys.capsule.handle)
 const owner=phys.chunks.get('1,-3')[0]
 assert(!raw||raw.collider!==owner)
 const tests=[]
 function trial(name,late=false){
   let fault=late?'baseline':name,rays=0,car=0,foot=0,flight=0
   const view={
     intersectionWithShape:(...a)=>w.intersectionWithShape(...a),forEachRigidBody:fn=>w.forEachRigidBody(fn),
     castRayAndGetNormal:(...a)=>{
       rays++
       if(fault==='adjacent'&&rays===1)return raw
       if(fault==='support-lost'&&rays===1||fault==='perimeter'&&rays===18||fault==='trail-hole'&&rays===500)return null
       return w.castRayAndGetNormal(...a)
     },
     castShape:(...a)=>{
       if(a[4]===.022){car++;if(fault==='car'&&car===2)return {}}
       if(a[4]===.012){foot++;if(fault==='trail-out'&&foot===29||fault==='trail-back'&&foot===32||fault==='trail-closed')return {}}
       if(a[4]===.010){flight++;if(fault==='exit'&&flight===39||fault==='return'&&flight===48||fault==='trapped')return {}}
       return w.castShape(...a)
     }
   }
   const chunks=new Map(phys.chunks)
   if(fault==='missing-chunk')chunks.delete('0,-4')
   const surface={
     layer:a=>fault==='wrong-level'?'L+1':world.layer(a),identify:a=>fault==='wrong-region'?'other':world.identify(a),
     inside:a=>fault==='indoor'||world.inside(a),locate:(...a)=>world.locate(...a),
     restore:a=>fault==='restore'?null:world.restore(a)
   }
   const controller=dryStep({phys:{world:view,center:fault==='stale'?'0,-3':phys.center,chunks,
     capsule:phys.capsule,body:phys.body,grounded:phys.grounded,support:phys.support},
     game,core:surface,body,model:models[0],cargo:new R.Capsule(.545,.287),frame,
     ready:t=>t===s&&fault!=='claim-busy',weather:()=>fault!=='wet'})
   const q=controller.plan(s,seat,false)
   const rec={name,planned:!!q,rays,car,foot,flight}
   if(q){
     assert(q.foot.distanceTo(probe.goal.foot)<1e-5&&seat.distanceTo(q.seat)===0)
     assert(car===2&&foot===32&&flight===72&&rays===17*34)
   }
   assert.equal(!!q,late||name==='baseline',name)
   if(late){
     const until=name==='trail-closed'?61:24
     for(let i=1;i<=until;i++){
       const z=controller.advance(q)
       assert(!z.land&&!z.seat&&q.index===i&&!q.returning)
     }
     fault=name
     const blocked=controller.advance(q)
     assert(!blocked.land&&!blocked.seat&&q.returning)
     rec.wait=q.waiting;rec.changedAt=until+1;rec.next=q.index
     assert(q.waiting===(name==='trapped')&&q.index===(q.waiting?until:until-1))
     fault='baseline'
     let final
     for(let j=0;q.index>0;j++){assert(j<=until);final=controller.advance(q);assert(!final.land)}
     assert(final.seat&&final.p.distanceTo(seat)<1e-6)
     rec.returned=true
   }
   tests.push(rec)
 }
 for(const name of ['baseline','stale','missing-chunk','wet','claim-busy','adjacent','support-lost','perimeter',
       'wrong-level','wrong-region','indoor','restore','car','trail-hole','trail-out','trail-back','exit','return'])trial(name)
 trial('trail-closed',true)
 trial('trapped',true)
 assert.deepEqual(snap(),before)
 return {s,adjacentRay:{point:near.toArray(),hit:!!raw,terrain:false,shapeType:raw?.collider.shapeType()??null},
   tests,unchanged:true}
}
