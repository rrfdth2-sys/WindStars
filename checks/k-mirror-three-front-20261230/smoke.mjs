// Single fresh full-world CPU host, original frame accumulator and game handlers.
// The controlled input clock is a replay tool. No Web or native device claim.
 const source=JSON.parse(here('control.json'))
 const tape=JSON.parse(here('gestures.json'))
 const evidence={scope:'One CPU session, menu DOM adapter, original controls, Rapier and actor model, no imported saves or vehicle placement.',
  source:source.source,menu:sha(body),beforeTour,afterTour,checks,tape,events:[],marks:[],rows:[],complete:false}
 const saveEvidence=()=>flush('walk.json',evidence)
 const step=(await mod('physics')).step
 assert.equal(step,1/60)
 assert.deepEqual(beforeTour,afterTour)
 const d=canvas.dataset,child=(n,id)=>n.children.findLast(v=>v.id===id)
 const carList=()=>JSON.parse(d.m02DualTrains)
 const widget=()=>nodes.find(n=>n.id==="m02-rail-controls"&&!n.hidden)
 const button=k=>widget()&&nodes.find(n=>n.parent===widget()&&n.dataset?.m02===k)
 const available=k=>!!(button(k)&&!button(k).disabled&&!button(k).hidden&&typeof button(k).onclick==="function")
 const text=n=>typeof n==="string"?n:(n?.textContent||"")+(n?.children||[]).map(text).join("")
 const state=()=>{
  const s=runState(),i=io.read(),a=canvas.__p0SolverRead(),g=canvas.__p0Guard53(),y=JSON.parse(d.m02UnifiedYard),r=y.receiver
  const x={n:s.steps,p:s.p,ground:phys.grounded,air:game.air,swim:game.swim,hp:game.health,layer:world.layer(game.p),
   anim:game.anim,act:game.action,body:hero.root.rotation.y,yaw:game.yaw,turn:i.turn,v:game.v.toArray(),keys:i.keys,stick:i.stickId,
   pending:i.pending,first:i.first,thumb:i.thumb,queue:game.queue.map(t=>t.code),attack:i.attack,phase:d.m02RidePhase,
   cap:phys.capsule.isEnabled(),busy:rail.busy(),mounted:rail.mounted(),calling:rail.calling(),block:s.block,
   guide:m04tour.snapshot().leg||"",hint:m04tour.active()?m04tour.hint(game.p,i.yaw)||"":"",
   board:available("board"),exit:available("exit"),station:d.m02Station,train:d.m02DualActive,open:dialog.open,
   car:carList()[2].slice(0,3),buffers:s.buffers,solver:[a.steps,a.restored,a.bypass],guard:[g.owned,g.vehicles,g.lifts,g.fallbacks],
   closed:[r.closed,r.bufferEnabled,r.bufferSolid,!r.authority,!y.routeGrant,!r.donorMounted],fallback:s.fallback}
  assert(x.n===a.steps&&x.n===a.restored&&!a.bypass&&!s.fallback&&x.buffers.length===2&&x.buffers.every(Boolean))
  assert(g.owned===7784&&g.vehicles===5&&g.lifts===2&&!g.fallbacks&&x.closed.every(Boolean))
  assert(!x.calling&&x.hp===100&&!x.swim)
  return x
 }
 const mark=(tag,extra={})=>{
  const x={tag,...state(),...extra};evidence.marks.push(x);saveEvidence()
  console.log(tag,x.n,x.p.map(v=>+v.toFixed(3)),x.anim,x.phase,x.guide,x.pending,x.block)
  return x
 }
 let count=0,clock=0
 const frame=scheduler(land.clamp,step,()=>tick(1),flags)
 post=()=>{const x=state();evidence.rows.push(x);assert(!x.open)}
 const frames=n=>{
  for(let k=0;k<n;k++){
   assert(!dialog.open)
   clock+=100
   const result=frame(clock,clock);count+=6
   assert.equal(result.fixed,count)
  }
 }
 const fire=(edges,tag)=>{
  for(const [from,ms,k,id,type,x,y,source,primary] of edges){
   assert(!dialog.open&&ms<100)
   io.send(k,id,type,x,y,source,clock+ms,primary)
   const i=io.read()
   evidence.events.push({tag,from,ms,k,id,type,x,y,source,primary,n:runState().steps,pending:i.pending,first:i.first,stick:i.stickId,q:game.queue.map(t=>t.code)})
  }
 }
 const baseAction=n=>tape.filter(x=>x[0]===n)
 const idle=x=>x.ground&&!x.air&&x.cap&&!x.busy&&!x.mounted&&!x.block&&!x.guide&&!x.pending&&!x.queue.length
 const openMap=()=>{assert(!dialog.open);el('map').click();assert(dialog.open&&el('title').textContent.startsWith('自由传送'))}
 const panel=()=>child(el('journey'),'mapPanel')
 const go=(tag,x,z,allowed)=>{
  const prev=state()
  openMap()
  const tabs=el('layerNav').children.filter(v=>v.dataset?.layer)
  assert(tabs.length===5)
  tabs.find(v=>v.dataset.layer==='L-2').click()
  const dest=child(panel(),'destinations'),atlas=child(el('journey'),'atlas'),confirm=child(dest,'ws-land')
  const choices=dest.children.filter(v=>v.id&&v.id!=='ws-land')
  assert(choices.length===6&&choices.every(v=>!v.disabled&&typeof v.onclick==='function'))
  assert(confirm.disabled);atlas.pick(x,z)
  const preview=confirm.textContent
  assert(!confirm.disabled&&preview.startsWith('传送至 L-2'))
  confirm.click()
  const clicked=mark('pick-'+tag,{x,z,preview,notice:dialog.open?el('ws-travel-note').textContent:labels.at(-1),choices:choices.length})
  if(!allowed){
   assert(dialog.open&&clicked.n===prev.n&&prev.mounted&&clicked.mounted&&clicked.notice.includes('下车'))
   assert.deepEqual(prev.p,clicked.p)
   el('close').click();assert(!dialog.open&&rail.mounted());return
  }
  assert(!dialog.open&&clicked.n===prev.n+1&&!m04tour.active())
  frames(6)
  const end=mark('stable-'+tag,{standing:phys.canStand(game.p),dry:!waters.sample(game.p,game.time,.04)})
  assert(idle(end)&&end.standing&&end.dry&&end.layer==='L-2'&&Math.hypot(end.p[0]-x,end.p[2]-z)<.20)
  return end
 }
 const guide=words=>{
  openMap();child(el('wayControls'),'wayNavigate').click()
  const list=child(panel(),'wayList')
  const entries=list.children.flatMap(n=>Object.keys(n.dataset||{}).filter(k=>k.startsWith('m04')))
  assert.deepEqual(entries.slice().sort(),['m04Cascade','m04Tour'])
  const group=list.children.find(v=>v.dataset?.m04Cascade)
  const action=group.children.find(v=>v.onclick&&text(v).includes(words))
  assert(action&&!action.disabled)
  action.click()
  assert(!dialog.open)
  return mark(words,{entries})
 }
 try{
  frames(12)
  const born=mark('meadow',{navigated:open})
  assert(idle(born)&&born.n===72&&born.anim==='idle'&&Math.hypot(born.p[0],born.p[2]-115)<.12)
  for(const [k,n,steps] of [['right-Q',72,10],['front',132,8],['sword',180,6]]){
   assert.equal(n,runState().steps)
   fire(baseAction(n),k)
   mark('released-'+k)
   frames(steps)
   const x=mark('recovered-'+k)
   assert(idle(x)&&x.anim==='idle'&&Math.abs(x.body-x.yaw)<.01)
  }
  const row=n=>evidence.rows[n-1]
  assert(row(78).anim==='lunge'&&row(138).anim==='dodge'&&row(186).anim==='slash1')
  assert(row(132).p[0]-born.p[0]>5&&row(132).p[2]-row(180).p[2]>4)
  assert(Math.abs(row(138).body-row(138).yaw)>.65&&Math.abs(row(138).yaw+Math.PI/2)<.02)
  assert(Math.abs(row(186).yaw+Math.PI/2)<.02)
  const fork=go('fork',-106,-160,true)
  assert(Math.abs(fork.p[1]+25.988)<.17)
  guide('沿北壁寻露');frames(2)
  const on=mark('guide-running')
  assert(on.guide==='cascade'&&on.hint.includes('沿干路找幼菌'))
  const stopped=guide('结束寻露指引');frames(2)
  const off=mark('guide-cleared')
  assert(idle(off)&&!off.hint&&off.n>stopped.n)
  const low=go('low',-90.02,-198.24,true)
  assert(low.train==='m02.ridge-tide'&&low.station==='m02.tide-ledge.b'&&low.board&&!low.exit)
  // Deliver the same released Q once more, then select the real board button
  // before the next fixed step. The accepted transport must consume foot input.
  fire(baseAction(72),'station-Q')
  const armed=mark('queued-at-board')
  assert(armed.pending==='drive'&&armed.first&&armed.queue[0]==='drive'&&armed.board)
  button('board').click()
  const accepted=mark('board-accepted')
  assert(accepted.busy&&!accepted.cap&&!accepted.queue.length&&!accepted.pending)
  frames(8)
  const riding=mark('seated')
  assert(riding.busy&&riding.mounted&&riding.exit&&!riding.cap&&riding.block)
  go('occupied',-106,-160,false)
  assert(available('exit')&&rail.mounted())
  button('exit').click();mark('exit-accepted');frames(10)
  const back=mark('out',{standing:phys.canStand(game.p),dry:!waters.sample(game.p,game.time,.04)})
  assert(idle(back)&&back.standing&&back.dry&&back.board&&!back.exit&&back.station===low.station)
  assert(Math.hypot(...low.p.map((x,i)=>x-back.p[i]))<.22)
  assert.deepEqual(low.car,back.car)
  assert(evidence.rows.filter(x=>x.n>low.n).every(x=>!x.pending&&!x.queue.length&&!['dodge','lunge','slash1'].includes(x.anim)))
  evidence.complete=true;evidence.controlledSteps=count;evidence.suppressedSaves=suppressedSaves
  saveEvidence()
 }catch(e){evidence.failure=e.message.split('\n')[0].slice(0,140);saveEvidence();throw e}
}
await withHost(null,null,run,'tour')
