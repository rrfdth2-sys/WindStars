const run=async({game:g,io,phys,hero,zone,handle:rail,book,canvas,beforeArm,R})=>{
 const recipe=JSON.parse(here("route.json"))
 assert(book.data.position && g.health===100 && !rail.busy() && g.courtSkills && beforeArm>19000)
 const start=g.p.toArray(), rows=[],events=[],shapes=[], ids=new Map(),down=new T.Vector3(0,-1,0)
 const vec=v=>[v.x,v.y,v.z]
 const identify=c=>{
   if(!c)return null
   if(ids.has(c.handle))return ids.get(c.handle)
   const ix=ids.size
   ids.set(c.handle,ix)
   let chunk=null,slot=null
   for(const [key,list] of phys.chunks){
     const j=list.findIndex(h=>h.handle===c.handle)
     if(j!==-1){chunk=key;slot=j;break}
   }
   const body=c.parent(), s=c.shape, kind=R.ShapeType?.[c.shapeType()]||c.shapeType()
   shapes.push({ix,kind,at:vec(c.translation()),body:!!body,rotation:[c.rotation().x,c.rotation().y,c.rotation().z,c.rotation().w],chunk,slot,sensor:c.isSensor(),fixed:!body||body.isFixed(),
     half:s.halfExtents?vec(s.halfExtents):undefined,radius:s.radius,halfHeight:s.halfHeight,excluded:!!phys.barriers?.has(c)})
   return ix
 }
 const probe=(at,d,length)=>{
   const hit=phys.world.castRayAndGetNormal(new R.Ray(at,d),length,true,undefined,undefined,phys.capsule)
   return hit?{c:identify(hit.collider),distance:hit.timeOfImpact,normal:vec(hit.normal)}:null
 }
 const k=phys.controller, describe=(t,p0)=>{
   const {stickX,stickY,yaw,heading,stickId,pointers}=io.read()
   const contacts=[]
   if(phys.wall||g.climb||t>=recipe.detail[0]&&t<=recipe.detail[1]) {
     for(let i=0;i<k.numComputedCollisions();++i) {
       const h=k.computedCollision(i)
       if(h)contacts.push({c:identify(h.collider),normal:vec(h.normal1),witness:vec(h.witness1),
          relY:h.witness1.y-p0.y,applied:vec(h.translationDeltaApplied),left:vec(h.translationDeltaRemaining)})
     }
   }
   const dir=new T.Vector3(stickX*Math.cos(heading)+stickY*Math.sin(heading),0,stickX*Math.sin(heading)-stickY*Math.cos(heading)).normalize()
   const near=phys.wall||g.climb||t>=recipe.detail[0]&&t<=recipe.detail[1]
   const ray=(y)=>dir.lengthSq()?probe(g.p.clone().add(new T.Vector3(0,y,0)),dir,.75):null
   const base=near?probe(g.p.clone().add(new T.Vector3(0,.18,0)),down,16):undefined
   const atFeet=near?phys.ray(g.p,down,.32):undefined
   const front=(t+recipe.startN===31561 || t+recipe.startN===31381)?[ray(.4),ray(.86),ray(1.3)]:undefined
   const s=canvas.__p0SealedRead(),y=JSON.parse(canvas.dataset.m02UnifiedYard),r=y.receiver
   assert(s.steps===t && !rail.busy() && !y.routeGrant && r.closed && r.bufferEnabled && r.bufferSolid && !r.authority && !r.donorMounted)
   assert(s.buffers.length===2&&s.buffers.every(Boolean))
   assert(phys.capsule.isEnabled() && !phys.support && !rail.mounted())
   return {t:t+recipe.startN,computed:k.computedGrounded(),move:vec(k.computedMovement()),relative:vec(phys.relative),capsule:vec(phys.capsule.translation()),face:g.yaw,anim:g.anim,action:g.action,age:g.motion.age,grounded:phys.grounded,wall:phys.wall,climb:g.climb,
     air:g.air,glide:g.glide,swim:g.swim,fly:g.fly,focus:g.focus,energy:g.energy,queue:g.queue.map(v=>v.code),
     p:g.p.toArray(),v:g.v.toArray(),stickX,stickY,yaw,heading,stickId,pointers,contacts,base,atFeet,front,
     hp:g.health,support:!!phys.support,closed:true}
 }
 const rowAt=()=>rows.at(-1)
 for(let t=1;t<=recipe.end-recipe.startN;t++){
   for(const e of recipe.events.filter(e=>e.step===t-1+recipe.startN)){
     const {control,id,type,x,y}=e
     if(type==='lostpointercapture') io.lost(control,id)
     else io.event(control,id,type,x,y,'touch')
     events.push({...e,prior:rowAt()?.anim,queue:g.queue.map(v=>v.code)})
   }
   const p0=g.p.clone()
   io.simulate(1/60)
   hero.root.position.copy(g.p);hero.root.rotation.y=g.yaw;phys.draw(0);rail.restoreHero()
   hero.update(1/60,t/60,g.anim,Math.hypot(g.v.x,g.v.z),phys,!g.air,g.traversalAnim,g.motion,0)
   rail.draw(0);rail.updateUI();zone.tick(t/60,1/60)
   const r=describe(t,p0)
   if(r.anim!==rowAt()?.anim||r.wall!==rowAt()?.wall||r.grounded!==rowAt()?.grounded||r.climb!==rowAt()?.climb)console.log(t+recipe.startN,r.anim,r.p.map(x=>+x.toFixed(3)),r.v[1].toFixed(3),r.grounded?'G':'-',r.wall?'wall':'',r.climb?'climb':'')
   rows.push(r)
 }
 flush('record.json',{name:recipe.name,variant:recipe.variant,source:recipe.source,seed:recipe.start,origin:recipe.startN,region:book.data.position.region,layer:book.data.position.layer,start,beforeArm,bindings:sha(here('bindings.ts')),driver:sha(here('host.mjs').split('const makeControls=ctx=>')[1]),web:recipe.web,steps:rows.length,events,rows,shapes})
 console.log('Complete',recipe.name,rows.length,events.length,shapes.length)
}
await withHost(null,null,run,'tour')
