// Uniform notation for gesture time, event delivery, animation timestamp and callback.
// JS adapter only. Every actual simulation step enters the unmodified production loop.
const config=JSON.parse(here('config.json'))
const {scheduler}=await import('./bindings.mjs')
const run=async({game:g,io,phys,hero,zone,handle:rail,book,canvas,beforeArm,mod,land})=>{
  assert(!book.data.position && g.health===100 && !rail.busy() && !rail.mounted())
  const {step}=await mod('physics')
  assert.equal(step,1/60)
  const rows=[],frames=[],events=[],cases=[],contacts=new Set()
  let n=0, now=0, wall=0, phase='settle'
  const state=()=>({n,phase,...io.read(),anim:g.anim,act:g.action,age:g.motion.age,left:g.left,
    p:g.p.toArray(),v:g.v.toArray(),look:g.look.toArray(),facing:g.yaw,air:g.air,grounded:phys.grounded,
    wall:!!phys.wall,deck:!!phys.support,swim:g.swim,climb:g.climb,glide:g.glide,fly:g.fly,
    hp:g.health,energy:g.energy,hold:g.hold,hitRange:g.foes.some(f=>f.hp>0&&!f.practice&&f.root.position.distanceTo(g.p)<1.78),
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
  function frame(delay,spent=delay){
    const from=n, result=advance(now+=delay,wall+=spent)
    assert.equal(result.fixed,n)
    frames.push({phase,from,n,now,received:wall,...result})
  }
  const pts={stick:[87,303],run:[708,330],jump:[782,322],attack:[761,256],dodge:[683,264],Q:[743,184],world:[538,146]}
  const edge=(time,k,id,type,x=pts[k]?.[0],y=pts[k]?.[1],source='touch')=>[time,k,id,type,x,y,source]
  const down=(time,key,id,x,y)=>edge(time,key,id,'pointerdown',x,y)
  const move=(time,key,id,x,y)=>edge(time,key,id,'pointermove',x,y)
  const done=(time,key,id,x,y,type='pointerup')=>[edge(time,key,id,type,x,y),edge(time,key,id,'lostpointercapture',x,y)]
  const tap=(k,id=3,t=23,up=43)=>[down(t,k,id),...done(up,k,id)]
  const drag=(x=42,y=0,id=2,t=0)=>[down(t+5,'stick',id),move(t+14,'stick',id,87+x,303+y),...done(t+81,'stick',id,87+x,303+y)]
  const right=drag(), start=right.slice(0,2), end=right.slice(2)
  function fire(edge,at,received=at){
    const [_,k,id,type,x,y,source]=edge
    const primary=contacts.size===0||contacts.values().next().value===id
    if(k==='blur')io.blur()
    else if(k==='mode')io.mode()
    else if(k==='key')io.key(id,type==='down')
    else {
      if(type==='pointerdown')contacts.add(id)
      io.send(k,id,type,x,y,source,at,primary)
      if(type==='pointerup'||type==='pointercancel'||type==='lostpointercapture')contacts.delete(id)
    }
    events.push({edge,at,received,primary,...state()})
  }
  function trial(name,seq,intervals,rest=2,lag=0){
    const initial=state(),origin=wall
    phase=name
    let j=0
    for(const interval of intervals){
      const [elapsed,callback]=Array.isArray(interval)?interval:[interval,interval]
      while(j<seq.length && origin+seq[j][0]+lag<=wall+callback){
        assert(!j||seq[j][0]>=seq[j-1][0])
        const at=origin+seq[j][0]
        fire(seq[j++],at,at+lag)
      }
      frame(elapsed,callback)
    }
    assert.equal(j,seq.length)
    for(let i=0;i<rest;i++)frame(100)
    const last=state(),delta=last.p.map((v,i)=>v-initial.p[i])
    const first=rows[initial.n]
    cases.push({name,origin,from:initial.n,to:n,delta})
    console.log(name,initial.n,n,first?.anim,delta.map(x=>+x.toFixed(5)),last.anim,last.hp)
  }
  for(let i=0;i<10;i++)frame(100)
  assert(n===60 && phys.grounded && g.anim==='idle' && !g.air && Math.hypot(g.p.x,g.p.z-115)<.1)
  const profile=config.scenario
  const pan=[down(1,'world',17),move(5,'world',17,453,146),...done(8,'world',17,453,146)]
  if(['split','gap','fine'].includes(profile)){
    const times=profile==='split'?[50,50]:profile==='gap'?[200]:[17,17,16,17,17,16]
    for(const [name,x,y] of [['right',42,0],['left',-42,0],['ahead',0,-42],['back',0,42],['diagonal',30,-30],['partial',23,0]])
      trial(name,drag(x,y),times)
    trial('pan',pan,[50],0)
    trial('panned',right,times)
  }else if(profile==='edges'){
    trial('lag200',right,[200],2,110)
    trial('pastRelease',right,[230])
    trial('stale350',right,[350],2,260)
    trial('stale600',right,[600],2,510)
    trial('sameTimestamp',[...start,...end].map(e=>[9,...e.slice(1)]),[90])
    trial('tooBrief',[...start,...done(28,'stick',2,129,303)],[100])
    trial('holdThroughGap',[...start,...done(165,'stick',2,129,303)],[210])
    trial('oneAfterZero',right,[[8,95],[10,15],[82,82]])
    trial('twoSteps',right,[[34,90],[66,66]])
    trial('zeroBeforeMove',right,[7,193])
    trial('zeroThenExpired',right,[[8,95],[20,240]])
    trial('partialSeen',right,[17,183])
    trial('centerSeen',[down(5,'stick',2),move(25,'stick',2,129,303),...end],[20,180])
    trial('secondWins',[...right,...drag(-42,0,7,90)],[200])
    trial('newNeutral',[...right,down(90,'stick',4),...done(114,'stick',4)],[195])
    trial('separateA',right,[200])
    trial('separateB',drag(-42),[200])
  }else if(profile==='reject'){
    const cancel=(t,key,id,x,y)=>done(t,key,id,x,y,'pointercancel')
    const change=(x,y=303)=>[...start,move(61,'stick',2,x,y),...done(81,'stick',2,x,y)]
    const inputs={
      center:tap('stick',2,5,81),rim:[down(5,'stick',2,129,303),...end],
      dead:drag(4),tiny:drag(9),tremor:drag(12),
      noMove:[down(5,'stick',2),...end],
      cancel:[...start,...cancel(81,'stick',2,129,303)],
      lost:[...start,end[1]],recenter:change(87),reverse:change(45),turn:change(87,261),retract:change(103),
      outside:change(170),outsideAndBack:[...start,move(31,'stick',2,164,303),move(52,'stick',2,129,303),...end],
      upOutside:[...start,...done(81,'stick',2,160,303)],upCenter:[...start,...done(81,'stick',2)],
      blur:[...right,[99,'blur']],duringBlur:[...start,[36,'blur'],...end],
      mode:[...right,[97,'mode']],modeBack:[[5,'mode']],
      cameraAfter:[...right,down(92,'world',5),move(98,'world',5,490,146),...done(111,'world',5,490,146)],
      secondary:[down(1,'world',4),...right,...done(87,'world',4)],
      triple:[...start,down(22,'world',4),down(24,'attack',3),move(34,'world',4,594,146),
        ...cancel(45,'attack',3),...cancel(54,'world',4,594,146),...end],
      key:[...right,[96,'key','KeyA','down'],[114,'key','KeyA','up']],
      run:[...start,...tap('run'),...end],
      mouse:right.map(e=>[...e.slice(0,6),'mouse']),pen:right.map(e=>[...e.slice(0,6),'pen'])}
    for(const [name,seq] of Object.entries(inputs))trial(name,seq,[200],1)
  }else if(profile==='live'){
    trial('walk',[...start,...done(525,'stick',2,129,303)],[17,33,100,100,100,100,100])
    trial('runPan',[...start,down(28,'run',7),down(36,'world',8),move(98,'world',8,469,146),
      ...done(150,'world',8,469,146),...done(216,'run',7),...done(250,'stick',2,129,303)],[17,33,50,100,100])
    trial('liveTurn',[...start,move(104,'stick',2,45,303),...done(224,'stick',2,45,303)],[50,100,100])
    trial('keyWins',[...right,[96,'key','KeyA','down'],[126,'key','KeyA','up']],[100,100])
    trial('attack',[...start,...tap('attack'),...end],[200],6)
    trial('skill',[...right,...tap('Q',4,100,120)],[200],9)
    trial('jump',[...start,...tap('jump'),...end],[200],1)
    trial('air',right,[200],10)
  }else if(profile==='hit'){
    phase='approach'
    for(const [at,key,id,type,x,y] of JSON.parse(here('approach.json'))){
      while(n<at)frame(100)
      assert.equal(n,at)
      fire(edge(0,key,id,type,x,y),wall)
    }
    while(n<522)frame(100)
    frame(84)
    assert.equal(n,527)
    trial('onImpact',right,[200],0)
    trial('duringHit',right,[200],7)
  }else throw Error(profile)
  flush('sample.json',{config,beforeArm,events,frames,rows,cases})
  console.log('recorded',profile,n,events.length)
}
await withHost(null,null,run,'tour')
