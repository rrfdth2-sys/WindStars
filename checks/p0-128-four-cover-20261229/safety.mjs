 // Only equality/fail-safe probes. Never time this host as gameplay.
 const d=canvas.dataset,j=x=>JSON.parse(x??'null'),handle=rail,h=guard,early=hooks.early,plug=hooks.plug,actions=[]
 let n=0,phase='walking'
 const mark=()=>{}
 function advance(count){
  for(let c=0;c<count;c++){
   hooks.cars.length=hooks.maps.length=hooks.berths.length=0
   sample('fixed',()=>simulate(step),++n)
   sample('presentation',()=>{phys.draw(0);rail.restoreHero();rail.draw(0);rail.updateUI();zone.tick(n*step,step)},n)
  }
 }
 advance(12)
 const start=p.clone()
 keys.add('KeyD');advance(20);keys.clear();advance(10)
 const walk={startBin:Math.floor(start.x/6),endBin:Math.floor(p.x/6),distanceM:start.distanceTo(p),ground:phys.grounded,free:phys.canStand(p),compared:hooks.seen}
 console.log('walk',JSON.stringify(walk))
 assert(walk.ground&&walk.free&&walk.startBin===-1&&walk.endBin===0&&walk.distanceM>.5&&hooks.grid===hooks.seen&&hooks.seen)
 const real=hooks.frame,registry=hooks.registry,all=registry.byHandle.size
 const withRole=(role,edit)=>{const i=real.actors.findIndex(a=>a.role===role);assert(i>=0);return {...real,actors:real.actors.map((a,k)=>k===i?{...a,...edit}:a)}}
 let matches=0
 function check(frame,reason=''){
  const q=hooks.compare(frame)
  assert.equal(q.reason,reason);assert.equal(q.fallback,!!reason)
  if(reason)assert(q.handles.length===all&&q.halos.every(Boolean))
  matches++;return q
 }
 const bad=[
  [{...real,complete:false},'incomplete-roster'],
  [{...real,actors:real.actors.slice(1)},'incomplete-roster'],
  [{...real,geometryEpoch:undefined},'geometry-epoch'],
  [{...real,geometryEpoch:real.geometryEpoch+1},'geometry-epoch'],
  [withRole('lift',{at:[0,NaN,0]}),'invalid-actor'],
  [withRole('vehicle',{role:'alien'}),'invalid-actor'],
  [withRole('vehicle',{at:[0,0,0],next:[0,0,0],radiusM:66}),'out-of-domain-or-motion'],
  [withRole('dynamic',{at:[0,0,0],next:[32768,0,0]}),'out-of-domain-or-motion']
 ]
 for(const [f,r] of bad)check(f,r)
 const center=b=>b.min.map((v,i)=>(v+b.max[i])/2)
 const anchors=registry.pinHalos.map(center)
 for(const [i,a] of anchors.entries()){
  const lead=a.map((v,k)=>k?v:v+42)
  assert(check(withRole('vehicle',{at:lead,next:a,radiusM:4})).halos[i])
  assert(check(withRole('dynamic',{at:lead,next:lead,radiusM:1,itinerary:[{from:a,to:a,radiusM:1}]})).halos[i])
 }
 for(const [id,b] of [...registry.byHandle].filter(([id],i)=>i%1250===301)){
  const point=center(b)
  for(const off of [-1e-7,0,1e-7]){
   const at=point.map(x=>6*Math.floor(x/6)+off)
   for(const role of ['vehicle','dynamic','player','lift']){
    const q=check(withRole(role,{at,next:point,radiusM:3.25}))
    assert(q.handles.includes(id))
   }
  }
 }
 // Same-sized substitution in a *copy* of the grid must revert to full ownership.
 const {createGuardedForgePlanner}=await studio('p0-playable-guarded')
 const {solverDomain53}=await mod('world/solver-regions')
 const cells=new Map(registry.cells)
 const independent=createGuardedForgePlanner(w,{...registry,cells},[...registry.byHandle.keys()],{enabled:true,occupiedKeys:true,geometryEpoch:real.geometryEpoch,domain:solverDomain53,playerPath58:()=>true})
 const old=cells.keys().next().value;cells.delete(old);cells.set('999,999,999',[])
 const changed=independent.planFrame(real)
 assert(changed.fallback&&changed.reason==='geometry-epoch'&&changed.handles.length===all)
 console.log('inputs',matches,changed.reason)
 // Explicit position fixture via the game API. Use actual UI for the call.
 const station=world.restore({region:'windstars.base.site.silver',layer:'L0',xyz:[49.5,19.589317319238802,-182.057755],yaw:0})
 assert(station)
 game.warp(...station.toArray(),0)
 w.updateSceneQueries();advance(32)
 console.log('remote',phys.grounded,d.m02DualActive,!!d.m02TideCall)
 // BUTTONS
 // TIDE
 const here=p.clone().add(new T.Vector3(0,.92,0))
 relocate(here);w.updateSceneQueries()
 assert(plug.intersectsShape(new R.Capsule(.545,.289),here,{x:0,y:0,z:0,w:1})&&!phys.canStand(p))
 relocate(home);w.updateSceneQueries();assert(phys.canStand(p))
 const callEvidence={standingRejectedAndRestored:true,refused,proof,revokedAt,restoredAt,started:car()[2]>.2,permitRestored:lift().permit}
 console.log('call',JSON.stringify(callEvidence))
 pin.setEnabled(false);advance(1)
 const lost=call()
 console.log('lost',JSON.stringify(lost))
 assert(['device','interlock'].includes(lost.fault))
 pin.setEnabled(true);advance(59)
 assert(phys.grounded&&car()[2]===0&&!call().calling&&h().buffers.every(Boolean))
 const livePlans=hooks.seen
 assert(livePlans>walk.compared&&livePlans===canvas.__p0Guard53().plans)
 // A separate real mounted device. Seated/installed input is diagnostic.
 const motion=await testMotion()
 console.log('lift',JSON.stringify(motion))
 w.createRigidBody(R.RigidBodyDesc.fixed())
 const fallback=h()
 assert(fallback.fallback==='createRigidBody'&&fallback.active===all&&fallback.buffers.every(Boolean))
 assert(solves===n&&fallback.steps===n+1)
 const result={kind:'diagnostic only',walk,livePlans,projectedPlans:hooks.grid,scenarioChecks:matches,unknown:bad.length,changedGrid:changed.reason,callEvidence,
    lockLoss:lost.fault,braked:car()[2]===0,motion,fallback:fallback.fallback,enabled:fallback.active,buffers:fallback.buffers,solves,steps:fallback.steps}
 write(join(process.argv[2],'safety.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'})
 async function testMotion(){
  const {buildShaftLeads}=await studio('m02-shaft-leads')
  const {mountM02LoadedLiftDevice}=await mod('cartography/m02-loaded-lift-device')
  const {loadedThroughRail}=await mod('cartography/m02-lift-through'),{railFrame}=await mod('cartography/rail-volume')
  const spec=name=>JSON.parse(read('studio/examples/m02/'+name))
  const pair=buildShaftLeads(spec('tide-ledge.route.json').map.runs[0],spec('silver-ridge.route.json').map.runs[0],spec('ridge-tide-link.recipe.json'))
  const {g,c,plan}=pair
  const world=new R.World({x:0,y:-9.81,z:0});world.timestep=step
  try{
   const device=mountM02LoadedLiftDevice(new T.Group(),world,c,g,plan)
   const ride=loadedThroughRail({low:pair.bottom.lane,high:pair.surface.lane,center:g.center,deckLength:c.deckLengthM,world,lift:device,
    startM:1.8,finishM:pair.surface.lane.lengthM-1,commissionedUpperM:pair.surface.lane.lengthM-1,installed:()=>[true,true],
    canvas:{dataset:{}},axis:{forward:g.forward,cartId:'fixture.cart',deckId:plan.id+'.deck'}})
   const at=()=>railFrame(ride.line.routes.main.at(ride.seam))
   const body=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(...at().p.clone().addScaledVector(at().u,.72).toArray()).setRotation(at().q))
   const cart=world.createCollider(R.ColliderDesc.cuboid(1.2,.36,.65),body)
   const tower=real.actors.find(a=>a.role==='lift'&&Math.hypot(a.at[0]-g.center[0],a.at[2]-g.center[2])<.01)
   console.log('tower',!!tower)
   assert(tower&&tower.next[1]-tower.at[1]>=c.measuredRiseM-.01)
   let k=0,moving=0,requested=false,prior=device.datum()
   function tick(){
    const f=at();body.setTranslation(f.p.clone().addScaledVector(f.u,.72),true);body.setRotation(f.q,true)
    world.step();k++
    const seat=f.p.clone().addScaledVector(f.u,.999)
    ride.step(step,{s:ride.seam,v:0,arm:'brake',position:f.p,actor:seat,seat,seated:true,body:cart})
    const q=device.view(),parts=device.fixtures(),now=device.datum()
    if(q.dy!==0){
     assert(parts.allBoltsClear&&parts.gateClosed.every(Boolean)&&!ride.available())
     assert(now[1]>=tower.at[1]-.01&&now[1]<=tower.next[1]+.01)
     check(withRole('vehicle',{at:prior,next:now,radiusM:16}));moving++
    }
    prior=now;return q
   }
   while(k<144&&device.view().y<.06){
    tick()
    if(!requested&&k>=6&&ride.available()){assert(ride.request());requested=true}
   }
   const traveled=device.view().y
   console.log('motion',k,moving,traveled,device.view().phase)
   assert(requested&&traveled>.04&&moving>2)
   const obstacle=new T.Vector3(...device.datum());obstacle.y+=1.205
   world.createCollider(R.ColliderDesc.cuboid(.08,.08,.08).setTranslation(...obstacle.toArray()))
   world.updateSceneQueries()
   const first=tick().phase
   for(let i=0;i<35&&device.view().v!==0;i++)tick()
   const q=device.view()
   console.log('motion-fault',first,q.phase,q.v)
   assert(['emergencyBrake','fault'].includes(first)&&q.phase==='fault'&&!ride.available()&&q.v===0)
   return {k,moving,traveled,first,end:q.phase,speed:q.v,clearBolts:true,closedGates:true}
  }finally{world.free()}
 }
