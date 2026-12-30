// Extend the completed 223-step M04 sample in the SAME live, fresh CPU host.
// Reuse its production map callbacks and the visible rail button handlers.
async function integratedTravel(){
 assert(evidence.final&&!dialog.open&&!m04tour.active()&&!wayfinding.target)
 const d=canvas.dataset,child=(n,id)=>n.children.findLast(x=>x.id===id),widget=()=>nodes.find(n=>n.id==="m02-rail-controls"&&!n.hidden)
 const button=k=>widget()&&nodes.find(n=>n.parent===widget()&&n.dataset?.m02===k)
 const offered=k=>!!(button(k)&&!button(k).disabled&&!button(k).hidden&&typeof button(k).onclick==="function")
 const keys=()=>[localStorage,sessionStorage].map(s=>Array.from({length:s.length},(_,i)=>sha(s.key(i))).sort())
 const trains=()=>JSON.parse(d.m02DualTrains),initial=trains()
 const logbook={scope:"Same CPU adapter after three-site route and existing menu checks, no trusted browser taps, native shell, drive or player data.",
   joint:evidence.treeDigest,menuBody:evidence.bodySha,initial,checks,events:[],trace:[],map:[],keysBefore:keys(),finished:false}
 const status=()=>{
  const a=runState(),s=canvas.__p0SolverRead(),g=canvas.__p0Guard53(),y=JSON.parse(d.m02UnifiedYard)
  const row={n:a.steps,p:a.p,layer:world.layer(game.p),health:game.health,ground:phys.grounded,air:game.air,swim:game.swim,cap:phys.capsule.isEnabled(),
   busy:rail.busy(),mounted:rail.mounted(),calling:rail.calling(),board:offered("board"),exit:offered("exit"),phase:d.m02RidePhase,
   active:d.m02DualActive,station:d.m02Station,guide:m04tour.snapshot().leg||"",block:a.block,solver:[s.steps,s.restored,s.bypass],
   buffers:a.buffers,guard:[g.owned,g.vehicles,g.lifts,g.fallbacks],closed:[y.receiver.closed,y.receiver.bufferEnabled,y.receiver.bufferSolid,!y.receiver.authority,!y.routeGrant,!y.receiver.donorMounted],
   car:trains()[2].slice(0,3)}
  assert(!a.fallback&&a.buffers.length===2&&a.buffers.every(Boolean)&&row.closed.every(Boolean))
  assert(s.steps===s.restored&&s.steps===a.steps&&!s.bypass&&g.owned===7784&&g.vehicles===5&&g.lifts===2&&!g.fallbacks)
  assert(!row.calling&&!m04tour.active()&&!wayfinding.target&&!game.swim&&game.health===100)
  assert.deepEqual(trains(),initial)
  return row
 }
 const saveLocal=()=>flush("boundary.json",logbook)
 const capture=(id,more={})=>{
  const r={id,...status(),...more}
  logbook.events.push(r);saveLocal();console.log("boundary",id,r.n,r.p,r.block)
  return r
 }
 post=()=>logbook.trace.push(status())
 const panel=()=>child(child(el("journey"),"mapPanel"),"destinations")
 const openMap=()=>{
  assert(!dialog.open)
  el("map").click();assert(dialog.open&&el("title").textContent.startsWith("自由传送"))
 }
 const switchTo=l=>{
  const tab=el("layerNav").children.find(b=>b.dataset?.layer===l)
  assert(tab&&!tab.disabled);tab.click()
 }
 const closeMap=()=>{el("close").click();assert(!dialog.open)}
 const normal=(r,layer)=>r.layer===layer&&!r.busy&&!r.mounted&&!r.air&&r.ground&&r.cap&&!r.block&&phys.canStand(game.p)&&!waters.sample(game.p,game.time,.04)
 const attempt=(id,layer,x,z,accept)=>{
  const pre=status()
  openMap();switchTo(layer)
  const chart=child(el("journey"),"atlas"),go=child(panel(),"ws-land")
  assert(go.disabled&&typeof chart.pick==="function")
  chart.pick(x,z)
  assert(!go.disabled&&go.textContent.startsWith("传送至 "+layer))
  go.click()
  const after=status(),notice=dialog.open?el("ws-travel-note").textContent:labels.at(-1)
  capture(id,{layerRequested:layer,x,z,preview:go.textContent,accepted:!dialog.open,dn:after.n-pre.n,notice,from:pre.p})
  assert.equal(!dialog.open,accept)
  if(!accept){
   assert.deepEqual(after.p,pre.p);assert.equal(after.n,pre.n)
   if(pre.mounted)assert(pre.block===notice&&notice.includes("下车")&&after.mounted&&!after.cap)
   else assert(!pre.block&&notice.includes("没有本层可站立的干地"))
   closeMap()
   return
  }
  assert.equal(after.n,pre.n+1)
  tick(32)
  const stable=capture(id+"-stable",{standing:phys.canStand(game.p),dry:!waters.sample(game.p,game.time,.04)})
  assert(normal(stable,layer))
  assert(Math.hypot(stable.p[0]-x,stable.p[2]-z)<.20)
 }
 try{
  const begin=capture("after-prism")
  assert.equal(begin.n,evidence.events.at(-1).steps)
  openMap()
  for(const layer of ["L0","L+1","L+2","L-1","L-2"]){
   switchTo(layer)
   const choices=panel().children.filter(b=>b.id&&b.id!=="ws-land")
   const ids=choices.map(x=>x.id).sort()
   logbook.map.push({layer,ids,disabled:choices.filter(b=>b.disabled||typeof b.onclick!=="function").map(b=>b.id)})
  }
  closeMap()
  assert.deepEqual(status().p,begin.p);assert.equal(status().n,begin.n)
  assert(logbook.map.every(x=>!x.disabled.length))
  const ids=logbook.map.flatMap(x=>x.ids)
  assert(ids.length===44&&new Set(ids).size===44)
  attempt("crystal","L-1",-144,-98,true)
  attempt("wrong-layer","L-2",-70,-126,false)
  attempt("low","L-2",-90.02,-198.24,true)
  const low=status()
  assert(low.active==="m02.ridge-tide"&&low.station==="m02.tide-ledge.b"&&low.board&&!low.exit)
  button("board").click()
  tick(48)
  const seated=capture("seated")
  assert(seated.mounted&&seated.busy&&seated.exit&&!seated.cap&&seated.block&&!seated.board)
  // Request the same proven shelf area from the occupied car. Keep the seat.
  attempt("seated-cascade","L-2",-106,-160,false)
  assert(offered("exit")&&rail.mounted())
  button("exit").click()
  tick(56)
  const off=capture("dismounted")
  assert(normal(off,"L-2")&&off.board&&!off.exit&&off.station===low.station)
  // A second attempt, on foot, must use the real landing and guide again.
  attempt("free-cascade","L-2",-106,-160,true)
  const shelf=capture("revisit")
  assert(Math.abs(shelf.p[1]+25.988)<.16&&!shelf.board)
  openMap();child(el("wayControls"),"wayNavigate").click()
  assert(dialog.open&&el("title").textContent.startsWith("星图导航"))
  const list=child(child(el("journey"),"mapPanel"),"wayList")
  const visible=list.children.flatMap(n=>Object.keys(n.dataset||{}).filter(k=>k.startsWith("m04")))
  logbook.panelsAfterSeat=visible
  assert(visible.includes("m04Tour")&&visible.includes("m04Cascade")&&!visible.some(k=>["m04Bower","m04Roost","m04Windward"].includes(k)))
  const entry=list.children.find(n=>n.dataset?.m04Cascade)
  const title=n=>typeof n==="string"?n:(n?.textContent||"")+(n?.children||[]).map(title).join("")
  const launch=entry.children.find(n=>n.onclick&&title(n).includes("沿北壁寻露"))
  assert(launch&&!launch.disabled);launch.click()
  assert(!dialog.open&&m04tour.active()&&m04tour.snapshot().leg==="cascade")
  logbook.afterSeatGuide={leg:m04tour.snapshot().leg,hint:m04tour.hint(game.p,io.read().yaw),step:runState().steps}
  openMap();child(el("wayControls"),"wayNavigate").click();child(el("wayControls"),"wayClear").click();closeMap()
  const done=capture("guide-cleared")
  assert(normal(done,"L-2")&&!m04tour.active())
  logbook.keysAfter=keys();assert.deepEqual(logbook.keysAfter,logbook.keysBefore)
  logbook.finished=true;saveLocal()
 }catch(e){logbook.failure=e.message.split("\n")[0].slice(0,130);saveLocal();throw e}
}
await integratedTravel()
