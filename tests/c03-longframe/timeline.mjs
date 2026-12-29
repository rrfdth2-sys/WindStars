
// Appended to the pre-existing local native Four host. The clock below is an input
// schedule for a Node test. No timing shim is installed in a production page.
const config=JSON.parse(here('config.json'))
const {scheduler}=await import('./bindings.mjs')
const run=async({game:g,io,phys,hero,zone,handle:rail,book,canvas,beforeArm,mod,land})=>{
 assert(!book.data.position&&g.health===100&&!rail.busy())
 const {step}=await mod('physics')
 assert.equal(step,1/60)
 const events=[],rows=[],frames=[],stages=[]
 let n=0,now=0,phase='settle'
 const state=()=>({n,phase,...io.read(),anim:g.anim,act:g.action,left:g.left,age:g.motion.age,
    grounded:phys.grounded,p:g.p.toArray(),v:g.v.toArray(),facing:g.yaw,look:g.look.toArray(),
    hp:g.health,energy:g.energy,hold:g.hold,burst:g.burst,strike:g.strike,charge:g.chargeStage,
    air:g.air,climb:g.climb,queue:g.queue.map(r=>[r.code,r.until])})
 const tick=dt=>{
   ++n
   io.simulate(dt)
   hero.root.position.copy(g.p);hero.root.rotation.y=g.yaw;phys.draw(0);rail.restoreHero()
   hero.update(dt,n*step,g.anim,Math.hypot(g.v.x,g.v.z),phys,!g.air,g.traversalAnim,g.motion,0)
   rail.draw(0);rail.updateUI();zone.tick(n*step,dt)
   const s=canvas.__p0SealedRead(),y=JSON.parse(canvas.dataset.m02UnifiedYard),r=y.receiver
   assert(s.steps===n&&!rail.busy()&&!y.routeGrant&&r.closed&&r.bufferEnabled&&r.bufferSolid&&!r.authority&&!r.donorMounted)
   assert(s.buffers.length===2&&s.buffers.every(Boolean))
   rows.push({...state(),solver:s.steps,buffers:s.buffers})
 }
 const advance=scheduler(land.clamp,step,tick,flags)
 function frame(ms){
   const from=n
   const f=advance(now+=ms)
   assert.equal(f.fixed,n)
   frames.push({phase,from,n,now,...f})
 }
 const point={stick:[87,303],jump:[782,322],run:[708,330],attack:[761,256],dodge:[683,264],Q:[743,184],world:[538,146]}
 const ev=(t,k,id,type,x=point[k][0],y=point[k][1])=>[t,k,id,type,x,y]
 const tap=(k,id=3)=>[ev(23,k,id,'down'),ev(43,k,id,'up'),ev(43,k,id,'lost')]
 const right=[ev(5,'stick',2,'down'),ev(14,'stick',2,'move',129,303)]
 const end=[ev(81,'stick',2,'up',129,303),ev(81,'stick',2,'lost',129,303)]
 const injected=(args,at)=>{
   const [,k,id,type,x,y]=args
   if(k==='blur')io.releaseControls()
   else if(k==='key')io.key(id,type==='down')
   else if(type==='lost')io.lost(k,id)
   else io.event(k,id,'pointer'+type,x,y,'touch')
   events.push({at,args,...state()})
 }
 function trial(label,seq,ms,rest,split=config.profile==='split'){
   phase=label
   const initial=state(),origin=now
   let j=0
   for(const delay of split?[50,50]:[ms]){
     while(j<seq.length&&origin+seq[j][0]<=now+delay){
       assert(!j||seq[j][0]>=seq[j-1][0])
       injected(seq[j],origin+seq[j][0])
       j++
     }
     frame(delay)
   }
   assert.equal(j,seq.length)
   for(let k=0;k<rest;k++)frame(100)
   const endStep=state(),delta=endStep.p.map((x,i)=>x-initial.p[i])
   const span=rows.slice(initial.n)
   stages.push({label,origin,initial,endStep,delta})
   console.log(phase,initial.n,n,span[0].act,span[0].look.map(x=>+x.toFixed(2)),delta.map(x=>+x.toFixed(3)),span.at(-1).anim)
 }
 for(const ms of [69,80,57,99,95,100,70,30,100,100,100,100])frame(ms)
 assert(phys.grounded&&!g.air&&g.anim==='idle')
 if(config.profile==='limits'){
    trial('cancelStick',[...right,...tap('dodge'),ev(81,'stick',2,'cancel',129,303),end[1]],211,6)
    trial('lostStick',[...right,...tap('dodge'),end[1]],344,6)
    trial('recenter',[...right,...tap('dodge'),ev(67,'stick',2,'move'),ev(81,'stick',2,'up'),ev(81,'stick',2,'lost')],511,6)
    trial('blur',[...right,...tap('dodge'),[68,'blur'],...end],310,1)
    trial('otherFinger',[...right,...tap('dodge'),...end,ev(88,'stick',8,'down',45,303)],216,0)
    trial('liftFinger',[ev(6,'stick',8,'up',45,303),ev(6,'stick',8,'lost',45,303)],75,6)
    trial('deadzone',[ev(5,'stick',2,'down',89,303),...tap('dodge'),ev(81,'stick',2,'up',89,303),ev(81,'stick',2,'lost',89,303)],440,6)
    trial('afterRelease',[...right,ev(17,'stick',2,'up',129,303),ev(17,'stick',2,'lost',129,303),...tap('dodge')],600,6)
    trial('newKey',[...right,...tap('dodge'),...end,[83,'key','KeyA','down']],203,0)
    trial('keyUp',[[2,'key','KeyA','up']],75,6)
    trial('runHeld',[...right,ev(20,'run',3,'down'),...tap('dodge',4)],330,0)
    trial('runRelease',[ev(7,'run',3,'up'),ev(7,'run',3,'lost'),...end],600,6)
 } else {
    trial('sideDodge',[...right,...tap('dodge'),...end],350,6)
    trial('sideQ',[...right,ev(14,'stick',2,'move',45,303),...tap('Q'),ev(81,'stick',2,'up',45,303),ev(81,'stick',2,'lost',45,303)],600,8)
    trial('nudge',[...right,...end],200,2)
    trial('release',[...right,ev(23,'run',3,'down'),ev(36,'attack',4,'down'),ev(42,'world',5,'down'),
     ev(49,'world',5,'move',453,146),ev(63,'attack',4,'cancel'),ev(63,'attack',4,'lost'),
     ev(65,'run',3,'cancel'),ev(65,'run',3,'lost'),ev(72,'world',5,'cancel',453,146),ev(72,'world',5,'lost',453,146),
     ev(81,'stick',2,'cancel',129,303),end[1]],511,2)
    trial('camera',[ev(7,'world',6,'down',453,146),ev(18,'world',6,'move',538,146),ev(23,'world',7,'down',644,146),
      ev(36,'world',7,'move',684,146),ev(68,'world',7,'up',684,146),ev(68,'world',7,'lost',684,146),ev(77,'world',6,'up'),ev(77,'world',6,'lost')],245,0)
    trial('tapSword',tap('attack'),405,7)
    trial('tapJump',tap('jump'),290,9)
 }
 const result={config,initial:beforeArm,rows,events,frames,stages}
 flush('sample.json',result)
 console.log('done',n,events.length,frames.length)
}
await withHost(null,null,run,'tour')
