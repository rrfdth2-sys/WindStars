// Inserted in the pinned native host after the unaltered controls and tick functions.
// Observe the published panel and the solved shell. No direct command port.
{
  const d=canvas.dataset, widget=()=>elements.get('m02-rail-controls')
  const btn=k=>widget()?.querySelector('[data-m02="'+k+'"]')
  const selector=k=>btn('exit')?.prev?.find(x=>x.dataset.m02Shaft===k)
  const sideKeys=['main','west']
  const output=()=>widget()?.querySelector('output')?.textContent??null
  const points=()=>readout('m02TideSwitch'), tide=()=>readout('m02TideCall')
  const trains=()=>readout('m02DualTrains'), lift=()=>readout('m02LiftRide')
  const role=()=>d.m02DualActive==='m02.ridge-tide'
  const car=()=>trains()[2], s=()=>car()[1], speed=()=>car()[2]
  const live=()=>role()&&widget()&&!widget().hidden
  const offered=b=>!!(live()&&b&&!b.hidden&&!b.disabled&&typeof b.onclick==='function')
  const flagsOf=b=>b?[b.hidden,b.disabled,typeof b.onclick==='function']:null
  const at=m=>Math.abs(s()-m)<1e-7&&speed()===0
  const locked=k=>{
    const z=points()
    return z.authorized&&!z.pending&&z.selected===k&&z.stage==='dock'&&!z.real.moving&&
      z.real.seated===k&&z.real.locked===k&&z.real.proved
  }
  const keyCheck=()=>{
    for(const [k,value] of old)assert.equal(localStorage.getItem(k),value)
    assert(localStorage.writes.every(k=>[copyPrefix+SLOT,copyPrefix+OLD].includes(k)))
    return old.length
  }
  assert.equal(shaft.id,'m02.ridge-tide.loaded')
  assert.equal(shaft.signal,2.55)
  assert.equal(shaft.reverseSignal,14.25)
  assert.equal(initial.layer,'L-2')
  const checks=report.west={vehicle:shaft.id,origin:low.id,signal:shaft.signal,
    reverseSignal:shaft.reverseSignal,home:shaft.home,inputs:[],marks:[],inventory:stock123}
  let prev=null,stage='platform',shell=null,peers=null,held=null
  const v3=p=>[p.x,p.y,p.z]
  const watch=()=>{
    const now=report.ticks,g=canvas.__p0Guard53(),z=canvas.__p0SealedRead()
    const m=canvas.__p0Motion83(),cab=canvas.__p0Cabin85()
    assert(now===worldSteps&&now===z.steps-begin.steps)
    assert(z.total===7784&&g.owned===7784&&g.vehicles===5&&g.lifts===2)
    assert(z.active===106&&z.buffers.length===2&&z.buffers.every(Boolean))
    assert(!(z.fallback||g.fallbacks||m.revokes||m.refused||m.revoked||m.reason||cab.failure))
    assert(game.health===100&&!game.fly&&!game.swim&&!game.climb&&keyCheck()===8)
    assert.equal(phys.capsule.isEnabled(),!rail.busy())
    const state=status(),other=[trains().slice(0,2),state.mine,state.passenger]
    peers??=other;assert.deepEqual(other,peers)
    assert(!state.routeGrant&&state.receiver.closed&&state.receiver.bufferEnabled&&state.receiver.bufferSolid&&!state.receiver.authority&&!state.receiver.donorMounted)
    const rec={n:now,stage,input:lastInput[1],solves:worldSteps,active:z.active,buffers:z.buffers,
      fleet:[g.vehicles,g.lifts],keys:old.length,health:game.health,player:game.p.toArray(),
      capsule:phys.capsule.isEnabled(),mounted:rail.mounted(),ground:phys.grounded,
      ui:!!live(),s:s(),v:speed(),post:null}
    if(live()){
      const t=tide(),q=points(),l=lift(),proof=readout('m02TideProofs')
      assert(t.live&&t.id===shaft.id&&car()[0]==='m02.ridge-tide'&&!t.fault&&!rail.calling?.())
      const col=w.getCollider(t.body*Number.MIN_VALUE)
      shell??=col;assert(shell===col&&col.isEnabled()&&!col.isSensor()&&col.isValid())
      const b=col.translation(),r=col.rotation(),post=v3(b)
      const ref=new V(...d.m02Cart.split(',').map(Number))
      const err=new V(0,.63,0).applyQuaternion(r).add(ref).distanceTo(b)
      const seat=rail.mounted()?new V(-.18,.369,0).applyQuaternion(r).add(b).distanceTo(game.p):null
      Object.assign(rec,{phase:d.m02RidePhase,station:d.m02Station,cart:ref.toArray(),body:t.body,
        pre:v3(t.position),post,rot:[r.x,r.y,r.z,r.w],err,seat,arm:t.arm,gear:t.direction,
        reason:t.reason,blocked:d.m02Blocker??null,points:q,buttons:sideKeys.map(k=>flagsOf(selector(k))),
        label:output(),toasts:messages.slice(-2),lift:l,heads:proof.headRays,ports:proof.ports,
        reverse:readout('m02TideReverseBrake'),layer:rail.liveLayer(),queries:+d.m02Queries})
      assert(err<.0001&&(!rail.mounted()||seat<.0001))
      assert(proof.ports.every(Boolean)&&!d.m02Blocker&&t.reason!=='QUERY_FAULT'&&t.reason!=='OBSTACLE')
      if(l)assert(l.phase==='dock'&&l.side==='low'&&l.gate[0]&&!l.gate[1]&&l.pins[0]&&!l.pins[1]&&l.align[0]&&!l.movingWithPin&&!l.dy)
      assert(Math.abs(speed())<=1.15&&s()>=shaft.home-1e-7&&s()<shaft.lowPort)
      if(q.real.occupied||s()>shaft.signal+.05)assert(locked('west'))
      if(q.pending||q.real.moving)assert(!q.real.occupied&&at(shaft.signal))
      if(rail.mounted()){
        assert(rec.layer==='L-2')
        assert.deepEqual(rec.buttons[0],rec.buttons[1])
        assert.equal(!rec.buttons[0][0],Math.abs(s()-shaft.signal)<=.36)
        assert.equal(!rec.buttons[0][1],speed()===0&&Math.abs(s()-shaft.signal)<=.05)
      }
      if(prev?.post){
        const ds=Math.abs(s()-prev.s)
        assert(ds<=1.15/60+1e-7)
        assert(new V(...prev.post).distanceTo(b)<=ds+.0001)
        if(ds>1e-8)assert(proof.headRays>prev.heads,'movement without wheel probe')
      }
    }else assert(!rail.busy()&&now<=24)
    if(prev?.mounted&&rec.mounted&&prev.points.real.occupied!==rec.points.real.occupied)
      console.log('edge',now,s(),rec.points.real.occupied,rec.buttons,rec.label)
    append(local('ticks.local.jsonl'),JSON.stringify(rec)+'\n')
    prev=rec
  }
  snap121=watch
  const mark=k=>{
    const o={k,n:report.ticks,s:s(),v:speed(),z:points(),buttons:prev.buttons,label:output()}
    checks.marks.push(o)
    console.log(k,o.n,o.s,o.v,o.z?.stage,o.z?.real?.locked,o.z?.real?.occupied,o.z?.denied,o.label)
    saveRaw()
  }
  const key=(code,down)=>{
    assert(live()&&rail.mounted()&&!btn(code==='KeyW'?'forward':'back').hidden)
    assert(down?held===null:held===code)
    held=down?code:null
    checks.inputs.push({after:report.ticks,code,down})
    io.keyboard(code,down)
  }
  const use=k=>{
    const b=sideKeys.includes(k)?selector(k):btn(k)
    assert(offered(b),'unavailable '+k)
    const item={after:report.ticks,click:k,flags:flagsOf(b),before:output(),text:b.textContent??null,messages:messages.length}
    checks.inputs.push(item)
    pendingInput.push(['rail',k]);b.click()
    item.afterText=output();item.newToast=messages.slice(item.messages)
  }
  const run=(label,predicate,n)=>{
    stage=label
    for(let i=1;i<=n;i++){
      tick()
      if(predicate(i)){mark(label);return}
    }
    mark('timeout-'+label)
    throw Error('timeout '+label)
  }
  const dwell=(label,n)=>run(label,i=>i===n,n)
  const conflict=(wanted,opposite)=>{
    const before=points().denied
    use(wanted)
    run('throw-'+wanted,()=>points().real.moving&&points().stage==='move',8)
    assert.equal(points().pending,wanted)
    use(opposite)
    dwell('denied-'+opposite,1)
    assert(points().denied===before+1&&points().pending===wanted&&points().real.moving)
    run('locked-'+wanted,()=>locked(wanted),70)
    assert(points().denied===before+1&&!points().real.occupied)
  }
  const stop=(from,to,tag)=>{
    assert(speed()!==0)
    key(from,false);key(to,true)
    run('braked-'+tag,()=>speed()===0&&tide().arm==='brake',70)
    key(to,false)
    const h=s()
    dwell('still-'+tag,12)
    assert(at(h)&&tide().arm==='brake'&&points().real.occupied&&locked('west'))
    key(from,true)
    run('restart-'+tag,()=>speed()*(from==='KeyW'?1:-1)>.1,45)
  }
  dwell('platform',24)
  assert(phys.grounded&&role()&&at(shaft.home)&&d.m02CanBoard==='true'&&!rail.busy()&&d.m02Station===low.id)
  use('board')
  run('on-board',()=>rail.mounted(),65)
  key('KeyW',true)
  run('at-signal',()=>at(shaft.signal),240)
  key('KeyW',false)
  dwell('brake-held',6)
  assert(locked('main')&&!points().real.occupied&&tide().arm==='brake')
  conflict('west','main')
  key('KeyW',true)
  run('enter-out',()=>points().real.occupied,160)
  stop('KeyW','KeyS','out')
  run('clear-out',()=>!points().real.occupied,540)
  run('beyond-reverse',()=>s()>shaft.reverseSignal+.18,300)
  key('KeyW',false);key('KeyS',true)
  run('brake-before-reverse',()=>speed()===0&&tide().arm==='brake',70)
  run('reverse-lock',()=>readout('m02TideReverseBrake')?.observations===1,250)
  run('enter-back',()=>points().real.occupied,350)
  stop('KeyS','KeyW','back')
  run('clear-back',()=>!points().real.occupied,550)
  run('return-signal',()=>at(shaft.signal),250)
  key('KeyS',false)
  dwell('ready-main',8)
  assert(locked('west')&&!points().real.occupied&&tide().arm==='brake')
  conflict('main','west')
  key('KeyS',true)
  run('return-home',()=>at(shaft.home),270)
  key('KeyS',false)
  dwell('home-parked',10)
  assert(!points().real.occupied&&locked('main')&&tide().arm==='brake')
  use('exit')
  run('exit',()=>!rail.busy()&&phys.grounded&&phys.capsule.isEnabled(),65)
  dwell('can-board-again',12)
  assert(d.m02CanBoard==='true'&&d.m02Station===low.id&&phys.grounded&&phys.canStand(game.p))
  assert(!held&&messages.every(a=>typeof a[1]==='string'))
  checks.messages=messages
  checks.saves=saves
  report.state='WEST_UI_RECORDED'
}
