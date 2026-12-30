// Test clock for the CPU host only. No production frame scheduling or game-state overrides.
const config=JSON.parse(here('config.json'))
const {scheduler}=await import('./bindings.mjs')
const run=async({game:g,io,phys,hero,zone,handle:rail,book,canvas,beforeArm,mod,land})=>{
  assert(!book.data.position && g.health===100 && !rail.busy() && !rail.mounted())
  const {step}=await mod('physics')
  assert.equal(step,1/60)
  const rows=[],frames=[],events=[],cases=[]
  let n=0, now=0, phase='settle'
  const state=()=>({n,phase,...io.read(),anim:g.anim,act:g.action,age:g.motion.age,left:g.left,
    p:g.p.toArray(),v:g.v.toArray(),look:g.look.toArray(),facing:g.yaw,air:g.air,grounded:phys.grounded,
    swim:g.swim,climb:g.climb,glide:g.glide,fly:g.fly,hp:g.health,energy:g.energy,hold:g.hold,
    strike:g.strike,charge:g.chargeStage,burst:g.burst,queue:g.queue.map(r=>[r.code,r.until])})
  const tick=dt=>{
    ++n
    io.simulate(dt)
    hero.root.position.copy(g.p)
    hero.root.rotation.y=g.yaw
    phys.draw(0)
    rail.restoreHero()
    hero.update(dt,g.time,g.anim,Math.hypot(g.v.x,g.v.z),phys,!g.air,g.traversalAnim,g.motion,0)
    rail.draw(0)
    rail.updateUI()
    zone.tick(g.time,dt)
    const seal=canvas.__p0SealedRead(),yard=JSON.parse(canvas.dataset.m02UnifiedYard),r=yard.receiver
    const guarded=!rail.busy()&&!rail.mounted()&&!yard.routeGrant&&r.closed&&r.bufferEnabled&&r.bufferSolid&&!r.authority&&!r.donorMounted
    assert(guarded&&seal.steps===n&&seal.buffers.length===2&&seal.buffers.every(Boolean))
    rows.push({...state(),guarded,solver:seal.steps,buffers:seal.buffers})
  }
  const advance=scheduler(land.clamp,step,tick,flags)
  function frame(delay){
    const from=n, result=advance(now+=delay)
    assert.equal(result.fixed,n)
    frames.push({phase,from,n,now,...result})
  }
  const pts={stick:[87,303],run:[708,330],jump:[782,322],attack:[761,256],dodge:[683,264],Q:[743,184],world:[538,146]}
  const edge=(time,k,id,type,x=pts[k]?.[0],y=pts[k]?.[1],source='touch')=>[time,k,id,type,x,y,source]
  const down=(time,key,id,x,y)=>edge(time,key,id,'pointerdown',x,y)
  const move=(time,key,id,x,y)=>edge(time,key,id,'pointermove',x,y)
  const done=(time,key,id,x,y,type='pointerup')=>[edge(time,key,id,type,x,y),edge(time,key,id,'lostpointercapture',x,y)]
  const tap=(k,id=3,t=23,up=43)=>[down(t,k,id),...done(up,k,id)]
  const right=[down(5,'stick',2),move(14,'stick',2,129,303)]
  const end=done(81,'stick',2,129,303)
  const dodge=[...right,...tap('dodge'),...end]
  function fire(edge,at){
    const [_,k,id,type,x,y,source]=edge
    if(k==='blur')io.blur()
    else if(k==='mode')io.mode()
    else if(k==='key')io.key(id,type==='down')
    else io.send(k,id,type,x,y,source)
    events.push({edge,at,...state()})
  }
  function trial(name,seq,intervals,rest=6){
    const initial=state(),origin=now
    phase=name
    let j=0
    for(const interval of intervals){
      while(j<seq.length && origin+seq[j][0]<=now+interval){
        assert(!j||seq[j][0]>=seq[j-1][0])
        fire(seq[j],origin+seq[j][0])
        j++
      }
      frame(interval)
    }
    assert.equal(j,seq.length)
    for(let i=0;i<rest;i++)frame(100)
    const last=state(),delta=last.p.map((v,i)=>v-initial.p[i])
    const first=rows[initial.n]
    cases.push({name,origin,from:initial.n,to:n,delta})
    console.log(name,initial.n,n,first?.anim,first?.look.map(x=>+x.toFixed(3)),delta.map(x=>+x.toFixed(4)),last.anim,last.hp)
  }
  for(let i=0;i<10;i++)frame(100)
  assert(n===60 && phys.grounded && g.anim==='idle' && !g.air && Math.hypot(g.p.x,g.p.z-115)<.1)
  const profile=config.scenario
  if(profile==='split'||profile==='gap'){
    const ms=profile==='split'?[50,50]:[350]
    trial('side',dodge,ms)
    trial('shortPush',[...right,...end],ms,3)
  }
  else throw Error(profile)
  flush('sample.json',{config,beforeArm,events,frames,rows,cases})
  console.log('recorded',profile,n,events.length)
}
await withHost(null,null,run,'tour')
