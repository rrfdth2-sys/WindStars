// The shipped map menu performs its own normal landing and one physics solve.
const config=JSON.parse(here('config.json'))
const {scheduler}=await import('./bindings.mjs')
const run=async({game,io,phys,hero,zone,handle:rail,book,canvas,beforeArm,mod,land,world,m04tour})=>{
 const {ground,sites}=land,{travelBlock,chooseLanding}=await mod('perf-travel')
 const {step}=await mod('physics')
 assert(step===1/60 && !book.data.position && !rail.busy() && !rail.mounted() && game.health===100)
 // MENU FROM PERF
 const d=canvas.dataset
 const widget=()=>nodes.find(b=>b.id==='m02-rail-controls'&&!b.hidden)
 const button=k=>nodes.find(b=>b.parent===widget()&&b.dataset?.m02===k)
 const offered=k=>{const b=button(k);return !!(d.m02DualActive==='m02.ridge-tide'&&widget()&&b&&!b.hidden&&!b.disabled&&typeof b.onclick==='function')}
 const axes=/* HISTORIC AXES */
 const events=[],frames=[],rows=[],notes=[]
 let n=0,now=0,clock=0,ui=0,phase='spawn',peers
 const state=()=>{
  const i=io.read()
  return {n,phase,stick:[i.stickId,i.stickX,i.stickY],hold:game.hold,attack:i.attack,keys:i.keys,up:i.up,run:i.down,
    queued:game.queue.map(x=>x.code),busy:rail.busy(),mounted:rail.mounted(),cap:phys.capsule.isEnabled(),
    p:game.p.toArray(),v:game.v.toArray(),ground:phys.grounded,air:game.air,anim:game.anim,hp:game.health,energy:game.energy,
    live:d.m02RidePhase??null,board:offered('board'),exit:offered('exit')}
 }
 const mark=label=>{const r=state();notes.push({label,...r});console.log(label,n,r.p,r.board,r.exit,r.busy,r.mounted,r.cap,r.queued)}
 const record=()=>{
  const s=canvas.__p0SolverRead(),seal=canvas.__p0SealedRead(),guard=canvas.__p0Guard53()
  const yard=JSON.parse(d.m02UnifiedYard),r=yard.receiver,trains=JSON.parse(d.m02DualTrains)
  const peer=sha(JSON.stringify([trains.slice(0,2),yard.mine,yard.passenger]))
  peers??=peer
  const gates=[r.closed,r.bufferEnabled,r.bufferSolid,!r.authority,!yard.routeGrant,!r.donorMounted]
  assert(peer===peers && gates.every(Boolean) && !seal.fallback && !guard.fallbacks)
  assert(seal.total===7784 && guard.owned===7784 && guard.vehicles===5 && guard.lifts===2)
  assert(seal.steps===n && s.steps===n && s.restored===n && !s.bypass && seal.buffers.length===2 && seal.buffers.every(Boolean))
  const car=trains[2]
  assert(car[0]==='m02.ridge-tide'&&car[2]===0&&Math.abs(car[1]-1.8)<1e-7 && game.health===100)
  const st=state()
  if(st.mounted)assert(st.busy&&!st.cap&&!st.board)
  rows.push({...st,solver:s.steps,restored:s.restored,bypass:s.bypass,buffers:seal.buffers,gates,car,peer,guard:[guard.vehicles,guard.lifts]})
 }
 const tick=dt=>{
  ++n
  io.simulate(dt)
  hero.root.position.copy(game.p);hero.root.rotation.y=game.yaw
  phys.draw(0);rail.restoreHero()
  hero.update(dt,game.time,game.anim,Math.hypot(game.v.x,game.v.z),phys,!game.air,game.traversalAnim,game.motion,0)
  rail.draw(0);rail.updateUI();zone.tick(game.time,dt)
  record()
 }
 const advance=scheduler(land.clamp,step,tick,flags)
 // Integer display timestamps keep a positive fractional remainder between
 // adjacent stick events. Count the extra map solve separately from fixed().
 function frame(ms=Math.floor((n-ui+1)*1000/60)+1-now,elapsed=ms){
   const from=n
   const out=advance(now+=ms,clock+=elapsed)
   assert.equal(out.fixed+ui,n)
   frames.push({phase,from,n,now,received:clock,...out})
 }
 const to=k=>{while(n<k)frame();assert.equal(n,k)}
 const fire=(k,id,type,x,y,delay=0)=>{
   const at=clock+delay
   io.send(k,id,type,x,y,'touch',at,id===2)
   events.push({edge:[k,id,type,x,y],at,...state()})
 }
 const push=also=>{
   fire('stick',2,'pointerdown',87,303,5);fire('stick',2,'pointermove',129,303,14)
   if(also){
    fire('dodge',3,'pointerdown',683,264,23);fire('dodge',3,'pointerup',683,264,43)
    fire('dodge',3,'lostpointercapture',683,264,43)
   }
   fire('stick',2,'pointerup',129,303,81);fire('stick',2,'lostpointercapture',129,303,81)
 }
 rail.updateUI()
 frame(100);to(24)
 mark('meadow')
 el('map').click()
 assert(dialog.open&&el('title').textContent.startsWith('自由传送'))
 el('layerNav').children.find(b=>b.dataset.layer==='L-2').click()
 const panel=el('journey').children.find(p=>p.id==='mapPanel')
 const target=panel.children.find(p=>p.id==='destinations').children.find(b=>b.id==='windstars.base.network.tide')
 assert(target&&!target.disabled)
 target.click()
 assert(!dialog.open&&canvas.__p0SealedRead().steps===n+1)
 ui++;n++;phase='map';record()
 to(67);mark('tide')
 phase='walk'
 for(const [at,x,y,type] of axes){
   to(at)
   fire('stick',2,type,87+110*.355*x,303-110*.355*y)
   if(at===186){
     to(198);io.key('Space',true);events.push({edge:['key','Space',true],at:clock,...state()})
     to(200);io.key('Space',false);events.push({edge:['key','Space',false],at:clock,...state()})
   }
 }
 to(307);mark('platform')
 assert(phys.grounded&&offered('board')&&phys.capsule.isEnabled()&&!rail.busy())
 phase='board'
 push(true);mark('before-board')
 assert(game.queue[0]?.code==='dodge')
 button('board').click();mark('board-click')
 assert(rail.busy()&&!phys.capsule.isEnabled()&&!game.queue.length)
 frame(100,200)
 while(n<367&&!offered('exit'))frame()
 mark('seated')
 assert(rail.mounted()&&offered('exit'))
 phase='seat'
 push(false);frame(100,200)
 push(true);frame(100,200)
 for(const [k,x,y] of [['Q',743,184],['jump',782,322],['attack',761,256]]){
   fire(k,9,'pointerdown',x,y,5);fire(k,9,'pointerup',x,y,54);fire(k,9,'lostpointercapture',x,y,54)
   frame(100)
 }
 mark('still-seated')
 assert(rail.mounted()&&offered('exit'))
 phase='exit'
 button('exit').click()
 frame(100)
 push(true);frame(100,200)
 while(n<450&&rail.busy())frame()
 mark('out')
 assert(!rail.busy()&&!rail.mounted()&&phys.capsule.isEnabled()&&offered('board'))
 phase='neutral'
 to(n+24);mark('neutral')
 assert(phys.grounded&&game.anim==='idle'&&!game.queue.length)
 phase='walk-again'
 fire('stick',2,'pointerdown',87,303,1);fire('stick',2,'pointermove',65,303,9)
 frame(50);fire('stick',2,'pointerup',65,303);fire('stick',2,'lostpointercapture',65,303)
 to(n+18);mark('released')
 flush('sample.json',{config,beforeArm,events,frames,rows,notes})
}
await withHost(null,null,run,'tour')
