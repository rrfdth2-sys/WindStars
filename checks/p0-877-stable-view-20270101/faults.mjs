// Post-timing only. The hook observes the end of a real fixed step inside
// the original frame. No fake motion, teleport, permission or success bits.
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {writeFileSync} from 'node:fs'
export async function exercise({snap,members,frame,out,after,el,env}){
 const {phys,canvas,Rap:R,game}=snap(),w=phys.world,raw=w.colliders.raw
 const s=()=>canvas.__p0SolverRead(),cells=()=>canvas.__p0SealedRead()
 const rawEnabled=Object.getPrototypeOf(raw).coIsEnabled.bind(raw)
 const on=c=>rawEnabled(c.handle)
 const original=members.filter(c=>c.isValid()&&w.colliders.get(c.handle)===c&&on(c))
 const report={base:s(),visible:original.length,cases:[]}
 const save=()=>writeFileSync(join(out,'guards.json'),JSON.stringify(report,null,1)+'\n')
 const fence=()=>{const y=JSON.parse(canvas.dataset.m02UnifiedYard)
   return !y.routeGrant&&y.receiver.closed&&y.receiver.bufferSolid&&y.receiver.bufferEnabled&&
    !y.receiver.donorMounted&&!y.receiver.authority&&cells().buffers.every(Boolean)&&!cells().fallback}
 const balanced=()=>!s().held&&!s().borrow&&s().armed&&s().on===s().off&&s().ends===s().entries
 assert(fence()&&balanced());save()
 let i=0
 async function gate(name,run){
   const row={name};report.cases.push(row)
   const start=s()
   let done=false
   after(()=>{
    if(done||!s().held)return
    done=true
    const pre=s()
    const pool=original.filter(c=>c.isValid()&&c.shapeType()===R.ShapeType.Cuboid&&!on(c))
    assert(pool.length>8)
    const a=pool[0],p=a.translation(),b=pool.find(c=>{const v=c.translation();return Math.hypot(p.x-v.x,p.y-v.y,p.z-v.z)>120})
    assert(b&&!on(a)&&!on(b))
    const v={x:0,y:-1,z:0},o={x:p.x,y:p.y+1.6,z:p.z},ray=new R.Ray(o,v)
    Object.assign(row,{at:pre.steps,before:pre.held,target:members.indexOf(a),outside:members.indexOf(b)})
    save()
    row.evidence=run({a,b,p,ray,o,v})
    const now=s()
    Object.assign(row,{after:now.held,foreign:now.unexpected-pre.unexpected,
     direct:now.direct-pre.direct,interrupts:now.interrupts-pre.interrupts,index:now.fullBuild-pre.fullBuild,
     borrowed:now.borrow-pre.borrow,range:now.range-pre.range,writes:now.on-pre.on})
    save()
    assert(!now.borrow&&on(a)&&on(b)&&balanced()&&fence())
   })
   try{for(let m=0;!done&&m<15;m++)await frame('post-'+name+'-'+(++i),'post',6)}
   finally{after(null)}
   assert(done&&balanced()&&fence(),JSON.stringify({name,stats:s()}))
   row.untilFrameEnd=[s().steps-start.steps,s().held,s().off-s().on]
   save()
 }
 await gate('borrowed-predicate',({a,b,ray})=>{
   const cached=b.isEnabled.bind(b)
   let during,calls=0
   const touched=w.castRayAndGetNormal(ray,2,true,undefined,undefined,undefined,undefined,x=>{
    calls++
    if(x!==a)return false
    during={held:s().held,rawOther:on(b),publicOther:cached(),self:on(x),rawAgain:on(b)}
    return x.isEnabled()&&!x.isSensor()
   })
   assert(touched?.collider===a&&calls>=1)
   assert.deepEqual(during,{held:0,rawOther:true,publicOther:true,self:true,rawAgain:true})
   return {calls,during,toi:touched.timeOfImpact}
 })
 await gate('cached',({b})=>{
   const cached=b.isEnabled.bind(b)
   const result=cached()
   assert(result&&on(b));return {result}
 })
 await gate('handle',({b})=>{
   const result=w.getCollider(b.handle)===b&&on(b)
   assert(result);return {result}
 })
 await gate('index-before-rebuild',({a,b})=>{
   w.updateSceneQueries()
   assert(on(a)&&on(b)&&s().held===0)
   return {restoredBoth:true}
 })
 await gate('point-multi',({a,b,p})=>{
   let count=0,inside=false
   w.intersectionsWithPoint(p,c=>{count++;if(c===a)inside=!s().held&&on(b)&&on(a);return true})
   assert(inside);return {count,inside}
 })
 await gate('late-physical-obstacle',({a,b,p,ray})=>{
   const late=w.createCollider(R.ColliderDesc.cuboid(.2,.06,.2).setTranslation(p.x,p.y+.8,p.z))
   const hits=[]
   const who=c=>(c===a||c===late)&&c.isEnabled()&&!c.isSensor()
   const see=(want)=>{
     const h=w.castRayAndGetNormal(ray,2,true,undefined,undefined,undefined,undefined,who)
     hits.push([h?.collider===a?'support':h?.collider===late?'late':'miss',h?.timeOfImpact])
     assert.equal(h?.collider?.handle,want.handle)
   }
   const creation={other:on(b),self:on(a),held:s().held}
   assert(creation.other&&creation.self&&!creation.held)
   see(late);late.setSensor(true);see(a)
   const sensorSeen=w.intersectionWithShape(late.translation(),{x:0,y:0,z:0,w:1},new R.Ball(.03),undefined,undefined,undefined,undefined,c=>c===late&&c.isSensor())===late
   assert(sensorSeen)
   late.setSensor(false);see(late);late.setTranslation({x:p.x+1,y:p.y+.8,z:p.z});see(a)
   late.setTranslation({x:p.x,y:p.y+.8,z:p.z});see(late)
   late.setEnabled(false);see(a);late.setEnabled(true);see(late)
   w.removeCollider(late,true);see(a)
   assert(hits[0][1]<hits[1][1]);return {creation,hits,sensorSeen}
 })
 await gate('oversize-query',({a,b})=>{
   let called=false
   w.collidersWithAabbIntersectingAabb({x:0,y:0,z:0},{x:34000,y:1,z:1},()=>{called=true;return false})
   assert(on(a)&&on(b)&&!s().held)
   return {called,restored:true}
 })
 const recent=s().retained
 for(let k=0;k<15&&s().retained===recent;k++)await frame('rest'+(++i),'post',6)
 assert(s().retained>recent)
 const jump=[],prior=s(),bottom=game.p.y
 try{
   globalThis.onkeydown(new KeyboardEvent('keydown',{code:'Space'}))
   const f=await frame('jump-press','post',6);jump.push([f.steps,f.anim,f.grounded,f.p[1],s().retained-prior.retained])
 }finally{globalThis.onkeyup(new KeyboardEvent('keyup',{code:'Space'}))}
 for(let k=0;k<18;k++){
   const f=await frame('jump-release-'+k,'post',6)
   jump.push([f.steps,f.anim,f.grounded,f.p[1],s().retained-prior.retained])
   if(jump.some(x=>!x[2])&&f.grounded)break
 }
 report.jump={bottom,jump};save()
 assert(jump.some(x=>!x[2]&&x[3]>bottom+.05)&&jump.at(-1)[2]&&jump.every(x=>!x[4]))
 assert(balanced()&&fence()&&!env.errors.length)
 report.end=s();report.locks=fence();report.complete=true;save()
 console.log('faults',report.cases.length,'held',s().held,'retained',s().retained,'borrow',s().borrow)
}
