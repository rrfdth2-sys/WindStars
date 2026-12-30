 // Additional blank selections only, with no specified Y. Separate fresh sessions per variant.
 const cases=[
   ["open-mouth","L-1",-113,-57],
   ["narrow-side","L-1",-120.2,-107],
   ["slope-rim","L-1",-104.1,-133.4],
   ["slope-upper","L-1",-106,-137.4],
   ["slope-lower","L-2",-106,-138.6],
   ["lift-apron","L-1",-86.09,-90],
   ["deep-corridor","L-2",-121,-200],
   ["high-approach","L0",-84.525,-182.91],
   ["high-platform","L0",-94.56,-194.12],
   ["under-high","L-2",-94.56,-194.12],
   ["low-pixel-near","L-2",-90.1,-198.3],
   ["crystal-blank","L-1",-144,-98],
   ["wrong-deck","L-2",-70,-126]
 ]
 const rows=[]
 for(const [name,layer,x,z]of cases){
   const before=runState()
   assert(!before.block&&!game.swim)
   el("map").click()
   assert(dialog.open&&el("title").textContent.startsWith("自由传送"))
   el("layerNav").children.find(b=>b.dataset.layer===layer).click()
   const panel=el("journey").children.find(p=>p.id==="mapPanel")
   const chart=el("journey").children.find(p=>p.id==="atlas")
   const go=panel.children.find(p=>p.id==="destinations").children.find(b=>b.id==="ws-land")
   assert(go.disabled)
   chart.selectPoint(x,z)
   assert(!go.disabled&&go.textContent.startsWith("传送至 "+layer))
   go.click()
   const hit=runState(),ok=!dialog.open
   const row={name,layer,x,z,before:before.steps,ok,point:hit.p,solverOnTap:hit.steps-before.steps}
   if(ok){
     assert(row.solverOnTap===1)
     const sample=[]
     for(let i=1;i<=48;i++){
       tick()
       if(i>=33)sample.push({p:game.p.toArray(),layer:world.layer(game.p),g:phys.grounded,air:game.air,wet:game.swim})
     }
     const foot=game.p.toArray(),s=canvas.__p0SolverRead(),now=runState()
     const grounded=sample.filter(e=>e.g&&!e.air&&!e.wet&&e.layer===layer).length
     const drift=Math.max(...sample.map(e=>Math.hypot(...e.p.map((v,j)=>v-foot[j]))))
     const stand=phys.canStand(game.p),capsule=phys.capsule.isEnabled()
     Object.assign(row,{foot,grounded,drift,stand,capsule,health:game.health,actual:world.layer(game.p),
       dry:!game.swim&&!waters.sample(game.p,game.time,.04),end:now.steps,bypass:s.bypass,
       restored:s.restored,board:canvas.dataset.m02CanBoard==="true",station:canvas.dataset.m02Station,
       usable:grounded===16&&drift<.15&&stand&&capsule&&!now.block&&!rail.busy()&&game.health===100})
     assert(s.steps===s.restored&&s.steps===now.steps&&!s.bypass&&now.buffers.every(Boolean)&&!now.fallback)
   }else{
     row.note=el("ws-travel-note")?.textContent
     row.usable=false
     assert(!row.solverOnTap);assert.deepEqual(hit.p,before.p)
     el("close").click();assert(!dialog.open)
   }
   rows.push(row)
   console.log(name,ok,row.usable,row.grounded,row.foot)
   flush("edges.json",{start,open,bodySha:sha(body),rows})
 }
}
await withHost(null,null,run,'tour')
