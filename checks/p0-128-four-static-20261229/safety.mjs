 {
 // Untimed native diagnostics. A placement using the ordinary warp API is
 // a fixture, not a claim of having traveled between the selected regions.
 const {objects,routeTrack,closed,measured,watchReturning,witnessReturningWheels}=hooks.line
 const direct=new Set([...routeTrack,...closed.map(id=>objects.get(id))])
 const rest=[...objects.values()].filter(c=>!direct.has(c))
 assert.equal(rest.length,4871)
 const paused=()=>rest.filter(c=>!c.isEnabled()).length
 const d=canvas.dataset,j=x=>JSON.parse(x??'null'),handle=rail,actions=[],evidence=[],statesLog=[]
 let n=0
 function stage(tag){
  const h=guard(),a=regions().stationary
  const record={tag,n,paused:paused(),a,active:h.active,fallback:h.fallback}
  console.log(tag,JSON.stringify(record))
  assert.equal(record.paused,a?.sleeping??0)
  assert(h.buffers.every(Boolean)&&[...direct].every(c=>c.isValid()&&c.isEnabled()&&!c.isSensor()))
  if(checking)assert(a&&(!a.stopped||h.fallback))
  evidence.push(record)
  return record
 }
 function advance(count){
  for(let i=0;i<count;i++){
   hooks.cars.length=hooks.maps.length=hooks.berths.length=0
   sample('fixed',()=>simulate(step),++n)
   sample('presentation',()=>{hero.root.position.copy(p);hero.root.rotation.y=game.yaw;phys.draw(0);rail.restoreHero();rail.draw(0);rail.updateUI();zone.tick(n*step,step)},n)
   statesLog.push([n,p.toArray(),phys.grounded,handle.busy(),handle.mounted(),phys.capsule.isEnabled(),d.m02Station,d.m02AvatarCollider,j(d.m02DualTrains)])
  }
 }
 function atX(x,z){
  let best=Infinity,m=-1
  for(let i=0;i<measured.lengthM;i+=.025){
   const [a,b,c]=measured.at(i).position,r=Math.hypot(a-x,c-z)
   if(r<best){best=r;m=i}
  }
  assert(best<2)
  return m
 }
 const rayDown=new T.Vector3(0,-1,0)
 const hits=(q,allowed)=>w.castRayAndGetNormal(new R.Ray(new T.Vector3(...q).add(new T.Vector3(0,.76,0)),rayDown),1.7,true,undefined,undefined,phys.capsule,undefined,allowed)
 const boxOf=c=>{
  const v=c.vertices(),o=c.translation(),b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]
  for(let i=0;i<v.length;i++){const k=i%3;b[k]=Math.min(b[k],v[i]);b[k+3]=Math.max(b[k+3],v[i])}
  return b.map((x,k)=>x+[o.x,o.y,o.z][k%3])
 }
 advance(12)
 const initial=stage('spawn')
 if(checking)assert(initial.paused>3000)
 // Refresh must include every original solid without permanently lifting the mask.
 w.updateSceneQueries();const after=stage('index')
 assert.equal(after.paused,initial.paused)
 const testM=atX(304,72),q=measured.at(testM)
 const decks=new Set(rest)
 const deckHit=hits(q.position,c=>decks.has(c))
 assert(deckHit&&deckHit.normal.y>.85&&deckHit.collider.isEnabled())
 const query=stage('query')
 if(checking)assert(query.a.asked>0&&query.paused<initial.paused)
 const contact=hits(q.position,c=>decks.has(c))
 assert.equal(contact.collider,deckHit.collider)
 assert.equal(contact.timeOfImpact,deckHit.timeOfImpact)
 const wheel=witnessReturningWheels(measured.lengthM-testM)
 assert(wheel.ready&&wheel.samples===4)
 const seams=watchReturning(0,measured.lengthM)
 assert(seams.length===29&&seams.every(x=>x.proved&&x.negativeWhenMissingMate))
 const picked=rest.find(c=>!checking||!c.isEnabled())
 assert(picked&&w.getCollider(picked.handle)===picked&&picked.isEnabled())
 const byId=stage('by-id')
 if(checking)assert(byId.a.lookups>0)
 const station=atX(158.25,151.86),a=measured.at(station)
 const group=rest.filter(c=>{const b=boxOf(c);return b[0]<161&&b[3]>158&&b[2]<153&&b[5]>150})
 const wasOff=group.filter(c=>!c.isEnabled()).length
 console.log('walk group',group.length,wasOff)
 if(checking)assert(wasOff>0)
 game.warp(a.position[0],a.position[1]+.25,a.position[2],0)
 // On the very first active step the entire floor must already be live.
 const wake=stage('deck-first')
 assert(group.length>0&&group.every(c=>c.isEnabled()))
 if(checking)assert(wake.a.entered>byId.a.entered)
 advance(18)
 assert(phys.grounded&&phys.canStand(p))
 const origin=p.clone(),firstBin=Math.floor(origin.x/16)
 const centerSupport=()=>{const h=hits(p.toArray(),c=>decks.has(c));assert(h&&h.normal.y>.85&&h.collider.isEnabled());return h.timeOfImpact}
 const before=centerSupport()
 yaw=Math.atan2(a.tangent[0],-a.tangent[2])
 keys.add('KeyW')
 let grounded=0
 for(let i=0;i<50;i++){advance(1);grounded+=+phys.grounded}
 keys.clear();advance(8)
 const displacement=p.distanceTo(origin),lastBin=Math.floor(p.x/16),beyond=centerSupport()
 console.log('walk',firstBin,lastBin,displacement,grounded,phys.grounded)
 assert(phys.grounded&&phys.canStand(p)&&firstBin!==lastBin&&displacement>2&&grounded>46)
 const walk=stage('walk')
 // Physical late obstacle and recovery through the normal standing query.
 const plug=hooks.plug,home=plug.translation()
 const event=guard().fullIndexes
 plug.setTranslation(p.clone().add(new T.Vector3(0,.92,0)))
 assert(!phys.canStand(p));assert(guard().fullIndexes>event)
 plug.setTranslation(home);assert(phys.canStand(p))
 stage('unblocked')
 // Existing low station fixture and the actual board/exit controls.
 const location=world.restore({region:'windstars.base.network.tide-hall',layer:'L-2',xyz:[15.98,.474,.76],yaw:0})
 assert(location)
 game.warp(...location.toArray(),0);w.updateSceneQueries();advance(28)
 // BUTTONS
 console.log('station',d.m02Station,phys.grounded)
 assert.equal(d.m02Station,'m02.tide-ledge.b')
 assert(phys.canStand(p)&&phys.grounded)
 press('board');advance(54)
 assert(handle.mounted()&&handle.busy()&&!phys.capsule.isEnabled())
 stage('board')
 press('exit');advance(54)
 assert(phys.grounded&&!handle.busy()&&phys.capsule.isEnabled()&&phys.canStand(p))
 assert(j(d.m02ShaftDismount)?.capsuleEnabled);button('board')
 const exit=stage('exit')
 if(checking)assert(exit.paused>0)
 w.createRigidBody(R.RigidBodyDesc.fixed())
 const fallback=stage('unknown')
 assert(fallback.fallback==='createRigidBody'&&fallback.active===7784&&!fallback.paused)
 const observations={n,solves,steps:guard().steps,seams:seams.length,wheels:wheel.samples,before,beyond,firstBin,lastBin,grounded,displacement,group:group.length,lateObstacle:true,stood:true,boarded:true,disembarked:true,actions,
  trace:createHash('sha256').update(JSON.stringify(statesLog)).digest('hex')}
 console.log('done',JSON.stringify(observations))
 write(join(process.argv[2],'safety.json'),JSON.stringify({observations,evidence},null,2)+'\n',{flag:'wx'})
 }
