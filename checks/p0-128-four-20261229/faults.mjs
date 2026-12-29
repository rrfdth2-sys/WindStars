// Isolated fault cases only. No timings from this run enter a game comparison.
 const low=j(d.m02TideShaft)
 const car=()=>j(d.m02DualTrains)[2],call=()=>j(d.m02TideCall),lift=()=>j(d.m02LiftRide)
 const raw=w.colliders.raw, current=raw.coSetTranslation
 const point=new T.Vector3(...low.center).add(new T.Vector3(0,1.205,0))
 const home=plug.translation(), pinMeshes=[]
 scene.getObjectByName("m02.ridge-tide.switch").traverse(mesh=>{
   if(mesh.material?.color?.getHex()===0xdc985c&&Math.abs(mesh.scale.y-.044)<1e-6)pinMeshes.push(mesh)
 })
 assert.equal(pinMeshes.length,1)
 const pins=membership.filter(c=>c.isValid()&&c.isEnabled()&&c.parent()?.isKinematic()&&
   pinMeshes[0].position.distanceTo(c.translation())<.0005&&c.shapeType()===R.ShapeType.Cuboid&&Math.abs(c.halfExtents().y-.022)<.0001)
 assert.equal(pins.length,1);const pin=pins[0]
 // Drop the live lock after the UI painted its offer. Do not step between reads.
 const still=car()
 assert(!call().calling&&button('call')&&pin.isEnabled())
 pin.setEnabled(false);press('call');const refused=!handle.calling?.()&&!button('call').disabled
 assert(refused);pin.setEnabled(true)
 phase='refused';advance(2)
 assert(!call().calling&&car()[2]===0&&car()[1]===still[1])
 phase='call';press('call');advance(31);mark('underway')
 assert(call().calling&&lift().permit&&car()[2]>.2&&phys.grounded)
 const prior=new R.QueryPipeline()
 prior.update(w.colliders)
 const initial=h().fullIndexes
 const captured=w.intersectionWithShape
 let proof
 w.intersectionWithShape=function(...a){
  const [p,q,box,flags,groups,ignored,host,test]=a
  if(proof||!(box instanceof R.Cuboid)||box.halfExtents.y!==1.195||point.distanceTo(p)>.001)return captured.apply(this,a)
  const direct=plug.intersectsShape(box,p,q)&&test(plug)
  const stale=prior.intersectionWithShape(w.bodies,w.colliders,p,q,box,flags,groups,ignored?.handle,host?.handle,w.colliders.castClosure(test))
  const when=h().fullIndexes,live=captured.apply(this,a)
  proof={direct,staleMiss:stale==null,liveHit:live===plug,priorBuilds:when-initial,buildsAtRead:h().fullIndexes-when}
  return live
 }
 const relocate=p=>early.call(raw,plug.handle,p.x,p.y,p.z)
 relocate(point);assert.equal(current,raw.coSetTranslation);assert.equal(initial,h().fullIndexes)
 phase='remote-blocker';advance(1)
 assert(proof?.direct&&proof.staleMiss&&proof.liveHit&&proof.priorBuilds>0&&!lift().permit&&phys.grounded,JSON.stringify({proof,permit:lift().permit}))
 const revokedAt=n;relocate(home);advance(1)
 assert(lift().permit&&phys.grounded&&call().calling)
 const restoredAt=n
 prior.free();w.intersectionWithShape=captured
 phase='standing';assert(phys.canStand(p))
 const here=p.clone().add(new T.Vector3(0,.92,0))
 relocate(here);w.updateSceneQueries()
 assert(plug.intersectsShape(new R.Capsule(.545,.289),here,{x:0,y:0,z:0,w:1})&&!phys.canStand(p))
 relocate(home);w.updateSceneQueries();assert(phys.canStand(p));assert.deepEqual(plug.translation(),home)
 // No software flags. A live pin vanishes while the train is travelling.
 const v=car()[2],at=car()[1]
 assert(v>0&&pin.isEnabled()&&call().calling)
 pin.setEnabled(false);phase='pin';advance(1)
 const fault=call().fault
 assert(fault==='device'||fault==='interlock',JSON.stringify(call()))
 pin.setEnabled(true)
 advance(59);mark('fault-stop')
 assert.equal(car()[2],0);assert(!call().calling&&phys.grounded&&pin.isEnabled())
 const rest=car()[1];assert(rest>=at&&rest-at<.5)
 phase='held';advance(24);assert.equal(car()[1],rest);mark('held')
 const summary={kind:'DIAGNOSTIC ONLY',refused,revokedAt,restoredAt,proof,standingBlocked:true,standingRecovered:true,
   lostPin:{fault,speed:v,startM:at,restM:rest,stoppedAfter:60,held:24},simSteps:n,solves:perf.ns,activeForge:h().active,
   protected:h().buffers,oldKeys:old.length,fullIndexes:h().fullIndexes,queries:h().queries,states:feed.digest('hex')}
 assert.equal(summary.simSteps,summary.solves)
 write(join(out,'negative.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx'})
 console.log('denied',JSON.stringify(summary))
