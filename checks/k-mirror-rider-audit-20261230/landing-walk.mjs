 // Two other blank taps that changed in the pinned matrix and platform walk-off.
 // Independent navigation checks. Each row starts with an explicit menu selection.
 for(const [label,layer,x,z,floor] of [
    ["upper","L-1",-144,-90,-9.7],
    ["deep","L-2",-144,-198,-26],
    ["station","L-2",-90.02,-198.24,-25.574]
 ]){
   assert(!runState().block)
   const before=runState().steps
   el("map").click()
   assert(dialog.open&&el("title").textContent.startsWith("自由传送"))
   el("layerNav").children.find(b=>b.dataset.layer===layer).click()
   const panel=el("journey").children.find(p=>p.id==="mapPanel")
   const chart=el("journey").children.find(p=>p.id==="atlas")
   const confirm=panel.children.find(p=>p.id==="destinations").children.find(b=>b.id==="ws-land")
   assert(confirm.disabled)
   chart.selectPoint(x,z)
   assert(!confirm.disabled&&confirm.textContent.startsWith("传送至 "+layer))
   confirm.click()
   assert(!dialog.open&&runState().steps===before+1)
   const hit=game.p.toArray()
   tick(32)
   const valid=()=>phys.grounded&&!game.swim&&!rail.busy()&&!rail.mounted()&&phys.capsule.isEnabled()&&!runState().block&&
        game.health===100&&phys.canStand(game.p)&&world.layer(game.p)===layer
   const p=game.p.clone()
   log(label+"-arrival",{target:[x,z],hit,valid:valid(),hp:game.health})
   assert(valid()&&Math.abs(p.y-floor)<.18&&Math.hypot(p.x-x,p.z-z)<.3)
   io.key("KeyA",true);tick(44);io.key("KeyA",false);tick(36)
   const s=canvas.__p0SolverRead()
   const m=Math.hypot(p.x-game.p.x,p.z-game.p.z)
   log(label+"-west",{key:"KeyA",down:44,release:36,horizontal:m,hp:game.health,
        valid:valid(),bypass:s.bypass,restored:s.restored})
   assert(valid()&&m>.5&&game.p.x<p.x&&s.steps===runState().steps&&s.steps===s.restored&&!s.bypass)
 }
}
await withHost(null,null,run,'tour')
