 // Isolated diagnostic only. Never feed these ticks into a time comparison.
 const {site,rig,desk,button,safeFloor}=hooks.inspect
 const plug=hooks.plug,pin=rig.points.east.pin
 const events=[]
 let n=0
 function next(tag){
  hooks.cars.length=hooks.maps.length=hooks.berths.length=0
  const fixed=sample('fixed',()=>simulate(step),++n).stages
  const d=hooks.yard[0]()
  assert(d.tick===n&&fixed.solver[0]===1&&fixed.prepare[0]===1)
  if(tag){
   const ev={tag,n,asleep:!!fixed.closed,queries:fixed.snapshot?.[2]??0,phase:d.state.phase,
     hold:d.state.hold,grant:d.authorized,grounded:phys.grounded}
   console.log(JSON.stringify(ev));events.push(ev)
   assert(!ev.grant)
   return ev
  }
 }
 for(let i=0;i<11;i++)next()
 assert(next('remote').asleep)
 pin.setEnabled(false)
 const lost=next('missing-pin')
 assert(!lost.asleep&&lost.queries>60)
 pin.setEnabled(true)
 assert(next('restored-pin').asleep)
 const pos=new T.Vector3(...site.deck.rail.position).add(new T.Vector3(0,1.03,0))
 const before=desk.snapshot(rig.tick).obstacle.platform
 assert.equal(before,false)
 plug.setTranslation(pos)
 w.updateSceneQueries()
 assert(plug.isEnabled()&&plug.isValid())
 assert(next('intrusion-remote').asleep)
 // A direct public snapshot still checks the live intrusion even while remote.
 const publicHit=desk.snapshot(rig.tick).obstacle.platform
 assert.equal(publicHit,true)
 const [x,y,z]=site.deck.center
 // Explicit fixture change via Adventure.warp, never a claim of user travel.
 game.warp(x,y,z,0)
 w.updateSceneQueries()
 const awake=next('first-at-platform')
 assert(!awake.asleep&&awake.queries>30)
 for(let i=0;i<28&&!safeFloor();i++)next()
 const ready=next('at-button')
 assert(!ready.asleep&&ready.grounded&&safeFloor())
 const call=button('call')
 assert(!call.disabled&&typeof call.onclick==='function')
 call.click()
 assert.equal(hooks.yard[0]().pending,'mine-to-platform')
 const accepted=next('request')
 assert(!accepted.asleep&&accepted.phase==='working')
 const reject=next('first-dispatch')
 assert(!reject.asleep&&reject.phase==='hold'&&reject.hold==='route-blocked-or-storage-full')
 for(let i=0;i<3;i++)next()
 const held=next('held')
 const end=hooks.yard[0]()
 assert(!held.asleep&&held.phase==='hold'&&end.cars.every(v=>v[1]===0&&v[2]==='brake'&&!v[3]))
 assert(guard().buffers.every(Boolean)&&phys.grounded&&rig.receiverBuffer.isEnabled()&&!rig.receiverBuffer.isSensor())
 const result={kind:'diagnostic',events,before,publicHit,solves,steps:guard().steps,warpSteps:guard().steps-n,
     grounded:phys.grounded,stopped:end.cars.length,protected:guard().buffers,receiverSolid:true}
 assert(solves===n&&result.warpSteps===1)
 write(join(process.argv[2],'fault.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'})
