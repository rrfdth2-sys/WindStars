 {
 const {measured,pin,objects,fern,handles,witnessReturningWheels}=hooks.section
 const set=new Set(fern),ids=new Set(handles),raw=w.colliders.raw
 assert.equal(objects.size,6439);assert.equal(pin.size,1568);assert.equal(set.size,550);assert.equal(ids.size,550)
 assert([...pin].every(c=>!set.has(c)))
 const report={marks:[],rows:[],legs:[],events:[],forcedFixture:true}
 let n=0
 const flush=()=>write(join(process.argv[2],'cycle.json'),JSON.stringify(report))
 function stage(label){
  const h=guard(),owner=canvas.__p0Guard53(),f=regions().fern??null
  const off=handles.filter(k=>!raw.coIsEnabled(k)).length
  const outside=[...objects.values()].filter(c=>!set.has(c))
  assert(outside.every(c=>c.isValid()&&c.isEnabled()&&!c.isSensor()))
  assert.equal(off,f?.sleeping??0);assert.equal(!!f,trialRun)
  assert(owner.vehicles===5&&owner.lifts===2&&h.buffers.every(Boolean))
  const m={label,n,off,f,masked:regions().masked,queries:h.queries,builds:h.fullIndexes,steps:h.steps,
    checks:owner.checks,plans:owner.plans,covered:owner.covered,bodies:owner.bodies,protected:pin.size,
    active:h.active,fallback:h.fallback,ground:phys.grounded}
  report.marks.push(m);flush()
  console.log('mark',label,n,off,f?.ownersNear,f?.queries,f?.reads,f?.latest,f?.stopped,h.fallback,h.fullIndexes)
  return m
 }
 const totals=()=>{const h=guard(),q=regions().fern;return {queries:h.queries,builds:h.fullIndexes,
   writes:q?.writes??0,tree:q?.treeWrites??0,off:q?.sleeping??0,memberChecks:q?.memberChecks??0}}
 function play(phase,count){
  const first=totals(),start=clock(),thread=cpu()
  for(let i=0;i<count;i++){
   hooks.cars.length=hooks.maps.length=hooks.berths.length=0
   const y=sample('fixed',()=>simulate(step),++n)
   if(n%6===0)sample('presentation',()=>{phys.draw(0);rail.restoreHero();rail.draw(0);rail.updateUI();zone.tick(n*step,step*6)},n)
   const t=regions().fern,h=guard(),s=y.stages
   assert(s.solver[0]===1&&s.fixed[0]===1&&s.vehicleCheck[0]===5&&s.liftCheck[0]===2)
   assert(!t?.stopped&&!rail.busy()&&phys.capsule.isEnabled()&&h.buffers.every(Boolean))
   report.rows.push({n,phase,position:p.toArray(),ground:phys.grounded,air:game.air,body:phys.capsule.isEnabled(),busy:rail.busy(),
    total:y.total,forge:y.forge,masked:y.masked,queries:h.queries,builds:h.fullIndexes,world:h.steps,
    writes:t?.writes??0,tree:t?.treeWrites??0,off:t?.sleeping??0,near:t?.ownersNear??0,
    temp:s.maskWrites,wall:Math.round(y.ms*1000),thread:y.thread,solver:Math.round(s.solver[1]*1000)})
  }
  const duration=clock()-start,used=cpu()-thread,last=totals()
  const rows=report.rows.slice(-count)
  const leg={phase,n,count,first,last,wall:duration,cpu:used,ground:rows.filter(v=>!v.ground).length,
    maskedWrites:rows.reduce((v,r)=>v+r.temp,0)}
  report.legs.push(leg)
  if(!phase.endsWith('settle')&&phase!=='spawn')assert.equal(leg.ground,0,phase)
  return stage(phase)
 }
 const first=play('spawn',18)
 if(trialRun)assert.equal(first.off,550)
 const homePoint=p.clone(),home=world.locate(homePoint,0)
 let m=0,d=Infinity
 for(let s=0;s<measured.lengthM;s+=.025){
   const [x,y,z]=measured.at(s).position,v=Math.hypot(x-303,z-72.7)
   if(v<d){m=s;d=v}
 }
 assert(d<2)
 const a=measured.at(m).position,b=measured.at(m+9).position
 const fernSave=world.locate(new T.Vector3(...a),Math.atan2(b[0]-a[0],a[2]-b[2]))
 function place(loc,label){
   const q=world.restore(loc)
   assert(q&&q.distanceTo(loc===home?homePoint:new T.Vector3(...a))<.42,label)
   stage(label+'-read')
   yaw=loc.yaw;game.warp(...q.toArray(),-yaw);w.updateSceneQueries()
   return stage(label+'-placed')
 }
 const floor=(point)=>{
  const h=w.castRayAndGetNormal(new R.Ray(point.clone().add(new T.Vector3(0,.76,0)),new T.Vector3(0,-1,0)),
     1.7,true,undefined,undefined,phys.capsule,undefined,c=>set.has(c))
  assert(h&&h.normal.y>.85&&h.collider.isEnabled())
  return [fern.indexOf(h.collider),h.timeOfImpact,h.normal.y]
 }
 play('away',30)
 const enter=place(fernSave,'enter');assert.equal(enter.off,0)
 const settled=play('near-settle',10)
 assert(phys.grounded&&phys.canStand(p));assert(!trialRun||settled.f.ownersNear>0)
 const start=p.clone(),deck=floor(p)
 keys.add('ShiftLeft');keys.add('KeyW')
 play('run',32);keys.clear();play('brake',8)
 const distance=p.distanceTo(start);assert(distance>3.7&&phys.canStand(p))
 report.walk={distance,before:deck,after:floor(p)}
 if(faultRun)play('stay',94)
 const wheel=witnessReturningWheels(measured.lengthM-m)
 assert(wheel.ready&&wheel.samples===4)
 report.wheelSamples=wheel.samples
 place(home,'leave')
 play('leave-settle',10)
 const wait=play('grace',72);assert.equal(wait.off,0)
 const back=play('vacant',30)
 if(trialRun)assert.equal(back.off,550)
 const second=place(fernSave,'return')
 assert.equal(second.off,0)
 play('return-settle',10);assert(phys.canStand(p)&&phys.grounded)
 assert.deepEqual(floor(p),deck)
 keys.add('KeyW');play('walk',12);keys.clear();play('stand',6)
 assert(phys.canStand(p)&&phys.grounded)
 report.second=floor(p)
 if(faultRun){
  const plug=hooks.plug,origin=plug.translation(),prior=guard().fullIndexes
  plug.setTranslation(p.clone().add(new T.Vector3(0,.92,0)))
  assert(!phys.canStand(p)&&guard().fullIndexes>prior)
  plug.setTranslation(origin);assert(phys.canStand(p))
  report.events.push('late obstacle blocked, removal cleared')
  stage('clear')
  place(home,'exit')
  const idle=play('exit-settle',98)
  if(trialRun)assert.equal(idle.off,550)
  const q=floor(start)
  assert.deepEqual(q,deck)
  const active=stage('remote-read');assert.equal(active.off,0)
  play('quiet',65)
  const col=w.getCollider(handles[0]);assert(col===fern[0]&&col.isEnabled())
  const renewed=play('renewed',35);assert.equal(renewed.off,0)
  const departed=play('departed',60);if(trialRun)assert.equal(departed.off,550)
  assert(fern[0].isEnabled())
  const awake=stage('cached-reference');assert.equal(awake.off,0)
  report.events.push('remote deck ray','lookup renewal','cached collider woke')
  const final=play('again',92);if(trialRun)assert.equal(final.off,550)
  w.createRigidBody(R.RigidBodyDesc.fixed())
  const failed=stage('unknown')
  assert(failed.fallback==='createRigidBody'&&failed.active===7784&&failed.off===0)
  report.events.push('unknown body restored both sets')
 }
 const checked=report.rows.map(r=>[r.n,r.phase,r.position,r.ground,r.air,r.body,r.busy,r.total,r.forge,r.queries,r.builds,r.world])
 report.finish={n,solves,callbacks,trace:createHash('sha256').update(JSON.stringify(checked)).digest('hex')}
 assert.equal(n,solves);flush()
 }
