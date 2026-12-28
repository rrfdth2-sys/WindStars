// Appended to the unchanged native host. All user actions go through its DOM or keyboard.
const d=canvas.dataset, trains=()=>readout('m02DualTrains'), car=()=>trains()[2]
const widget=()=>elements.get('m02-rail-controls'), role=()=>d.m02DualActive==='m02.ridge-tide'
const btn=k=>widget()?.querySelector('[data-m02="'+k+'"]')
const control=k=>['call','stop-tide'].includes(k)?btn('board')?.prev?.find(x=>x.dataset.m02===k):
  k==='lift'?btn('exit')?.prev?.find(x=>x.dataset.m02===k):btn(k)
const available=k=>{const b=control(k);return !!(role()&&widget()&&!widget().hidden&&b&&!b.hidden&&!b.disabled&&typeof b.onclick==='function')}
const tide=()=>readout('m02TideCall'), lift=()=>readout('m02LiftRide'), points=()=>readout('m02TideSwitch')
const v3=p=>[p.x,p.y,p.z],pack=h=>{const n=h/Number.MIN_VALUE;assert(Number.isSafeInteger(n)&&n*Number.MIN_VALUE===h);return n}
const inputs=[], marks=[], trip={inputs,marks,inventory:stock123}
report.trip=trip
const use=k=>{
  assert(available(k),'button unavailable '+k)
  inputs.push([report.ticks,k])
  pendingInput.push(['rail',k]);control(k).click()
}
const key72=(code,down)=>{inputs.push([report.ticks,code,down]);io.keyboard(code,down)}
const mark=k=>{marks.push([report.ticks,k]);console.log('mark',report.ticks,k);saveRaw()}
const floor72=()=>{
 const hit=w.castRayAndGetNormal(new runtime72.Ray(game.p.clone().add(new V(0,.30,0)),new V(0,-1,0)),.48,true,
   undefined,undefined,phys.capsule,undefined,c=>c.isEnabled()&&!c.isSensor())
 assert(hit&&hit.normal.y>=.84&&Math.abs(hit.timeOfImpact-.30)<.09&&phys.canStand(game.p))
 return [pack(hit.collider.handle),hit.timeOfImpact-.30,hit.normal.y]
}
const runtime72=(await v.ssrLoadModule('@dimforge/rapier3d-compat')).default
assert(w instanceof runtime72.World)
assert.equal(runtime72.version(),'0.17.3')
assert.equal(quality,2)
assert.equal(shaft.id,'m02.ridge-tide.loaded')
assert.equal(old.length,8)
assert.equal(phys.world.timestep,Math.fround(1/60))
let other72,shell72
const common72=()=>{
 const n=report.ticks,g=canvas.__p0Guard53(),a=canvas.__p0SealedRead(),s=canvas.__p0SolverRead()
 const m=canvas.__p0Motion83(),cab=canvas.__p0Cabin85(),y=status(),tr=trains()
 assert(n===worldSteps&&n===a.steps-begin.steps&&n===s.steps&&n===s.restored&&s.bypass===0&&s.remaining===s.masked)
 assert(g.vehicles===5&&g.lifts===2&&g.owned===7784&&a.total===7784&&a.active===106)
 assert(a.buffers.length===2&&a.buffers.every(Boolean))
 assert(!(a.fallback||g.fallbacks||m.revokes||m.refused||m.revoked||m.reason||cab.failure))
 assert(game.health===100&&!game.fly&&!game.swim&&!game.climb&&!game.glide)
 assert(y&&!y.routeGrant&&y.receiver.closed&&y.receiver.bufferEnabled&&y.receiver.bufferSolid&&!y.receiver.authority&&!y.receiver.donorMounted)
 assert(phys.capsule.isEnabled()===!rail.busy())
 for(const [k,value] of old)assert.equal(localStorage.getItem(k),value)
 assert(localStorage.writes.every(k=>[copyPrefix+SLOT,copyPrefix+OLD].includes(k)))
 const peers=[tr.slice(0,2),y.mine,y.passenger];other72??=peers;assert.deepEqual(peers,other72)
 if(role()){
   const t=tide(),z=points(),proof=readout('m02TideProofs')
   assert(t.live&&!t.fault&&t.id===shaft.id&&car()[0]==='m02.ridge-tide')
   assert(!d.m02Blocker&&t.reason!=='QUERY_FAULT'&&t.reason!=='OBSTACLE'&&proof.ports.every(Boolean))
   const col=w.colliders.get(t.body*Number.MIN_VALUE)
   shell72??=col
   assert(shell72===col&&col.isEnabled()&&col.isValid()&&!col.isSensor()&&col.parent()?.isKinematic())
   assert(col.parent().isEnabled()&&col.parent().numColliders()===1)
   assert.deepEqual(v3(col.translation()),v3(t.position))
   if(z.real.occupied)assert(!z.pending&&!z.real.moving&&z.real.proved&&z.real.locked===z.real.seated&&z.real.locked===z.selected)
 }
 return [n,s,a]
}
// Outside the game loop, keep this diagnostic below about a quarter of one
// idle CPU. The game sees the original 1/60 step and no wall-clock delta.
let epoch72=performance.now(),cost72=process.cpuUsage()
const delay72=new Int32Array(new SharedArrayBuffer(4))
const pace72=()=>{
 if(report.ticks%8)return
 const used=process.cpuUsage(cost72),due=(used.user+used.system)/250-(performance.now()-epoch72)
 if(due>0)Atomics.wait(delay72,0,0,due)
 epoch72=performance.now();cost72=process.cpuUsage()
}
const finish72=()=>{
 trip.fleet=[g.vehicles,g.lifts];trip.keys=old.length;trip.saves=saves
 trip.sealed=canvas.__p0SealedRead();trip.solver=canvas.__p0SolverRead()
 trip.health=game.health;trip.solves=worldSteps;trip.contacts=report.contacts.length
 trip.receiver=[status().receiver.closed,status().receiver.bufferEnabled,status().receiver.bufferSolid]
 trip.body=pack(shell72.handle);trip.parent=pack(shell72.parent().handle)
 report.state=report.caseName.toUpperCase()+'_RECORDED'
}
