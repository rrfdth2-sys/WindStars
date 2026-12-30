 // Completes the original pinned menu driver. No direct warp, mount or rail API calls.
 const widget=()=>nodes.find(b=>b.id==="m02-rail-controls"&&!b.hidden)
 const button=k=>nodes.find(b=>b.parent===widget()&&b.dataset?.m02===k)
 const enabled=k=>!!(widget()&&button(k)&&!button(k).disabled&&!button(k).hidden&&typeof button(k).onclick==="function")
 const uiState=()=>{
    const d=canvas.dataset,car=JSON.parse(d.m02DualTrains)[2],s=canvas.__p0SolverRead()
    assert(!s.bypass&&s.steps===s.restored&&s.steps===runState().steps)
    return {phase:d.m02RidePhase,station:d.m02Station,gear:car[3],car:car.slice(0,3),
      board:enabled("board"),exit:enabled("exit"),mounted:rail.mounted(),busy:rail.busy(),
      capsule:phys.capsule.isEnabled(),lastRider:JSON.parse(d.m02LiftRide||"null")?.rider??null,
      hp:game.health,bypass:s.bypass,restored:s.restored,standing:phys.canStand(game.p)}
 }
 function tapLow(allowed){
   const before=runState()
   el("map").click()
   assert(dialog.open&&el("title").textContent.startsWith("自由传送"))
   el("layerNav").children.find(b=>b.dataset.layer==="L-2").click()
   const panel=el("journey").children.find(p=>p.id==="mapPanel")
   const chart=el("journey").children.find(p=>p.id==="atlas")
   const list=panel.children.find(p=>p.id==="destinations")
   const confirm=list.children.find(b=>b.id==="ws-land")
   assert(confirm.disabled)
   chart.selectPoint(-90.02,-198.24)
   assert(!confirm.disabled&&confirm.textContent.startsWith("传送至 L-2"))
   confirm.click()
   const after=runState()
   if(allowed){
     assert(!dialog.open&&after.steps===before.steps+1)
     log("map-accepted",{label:confirm.textContent,toast:labels.at(-1)})
   }else{
     const note=el("ws-travel-note").textContent
     assert(dialog.open&&note===before.block&&note.includes("下车"))
     assert.deepEqual(after.p,before.p);assert(after.steps===before.steps&&rail.mounted())
     log("rejected-seated",{note,...uiState()})
     el("close").click();assert(!dialog.open)
   }
 }
 const landed=label=>{
   const u=uiState()
   log(label,u)
   assert(!u.busy&&!u.mounted&&u.board&&u.capsule&&u.standing&&!runState().block&&phys.grounded&&!game.swim&&u.hp===100)
   assert(u.station==="m02.tide-ledge.b"&&world.layer(game.p)==="L-2"&&Math.abs(game.p.y+25.574)<.18)
   return u
 }
 tapLow(true)
 let grounded=0
 for(let i=0;i<32;i++){tick();if(phys.grounded)grounded++}
 log("settle",{grounded,observed:32})
 const entry=landed("platform")
 assert(Math.hypot(game.p.x+90.02,game.p.z+198.24)<.3)
 tick(120)
 assert.deepEqual(landed("wait-two-seconds").car,entry.car)
 for(let ride=1;ride<=2;ride++){
   assert(enabled("board"));button("board").click();tick(48)
   const on=uiState()
   log("board-"+ride,on)
   assert(on.mounted&&on.busy&&!on.capsule&&on.exit&&!on.board&&runState().block)
   assert.deepEqual(on.car,entry.car)
   if(ride===1)tapLow(false)
   assert(enabled("exit"));button("exit").click();tick(56)
   const off=landed("exit-"+ride)
   assert.deepEqual(off.car,entry.car)
 }
 travel("L-2","windstars.base.network.tide")
 assert(!runState().block&&phys.grounded&&!rail.mounted()&&game.health===100)
 log("finished",uiState())
}
await withHost(null,null,run,'tour')
