// Only after the original, unmodified full itinerary has passed its end checks.
if(mode==='full'){
 assert.equal(row.n,10884)
 assert.equal(count,1813)
 const lap=report.ascent={
  n:row.n,count,at:new Date().toISOString(),elapsed:performance.now()-controlledStart,
  sha256:sha(read(join(out,'frames.jsonl'))),shots:Object.keys(report.shots),
  inputs:await page.evaluate(()=>window.audit127.input),errors:errors.length,seen:seen.size
 }
 assert.deepEqual(lap.inputs.filter(e=>e[1]==='click').map(e=>[e[0],e[2],e[3],e[4]]),
  [[150,'call',true,'touch'],[10530,'board',true,'touch'],[10704,'exit',true,'touch']])
 console.log('ASCENT OK',lap.n,lap.count,lap.elapsed,lap.sha256)
 const back=report.returnTrip={start:row.n,steps:[],status:'HOLD',budget:stopAt-Date.now()}
 save()
 if(back.budget>=120000){
  const hi='m02.silver-ridge.a',lo='m02.tide-ledge.b'
  const site=await page.evaluate(()=>JSON.parse(document.querySelector('#world').dataset.m02TideShaft))
  assert(site.noPublicRouting&&site.closedPort==='m02.ridge-link.run.end')
  back.distances=[site.deck,site.signal,site.home]
  const stop=x=>row.stock[2][2]===0&&Math.abs(row.stock[2][1]-x)<.00001
  const lock=k=>{const z=row.points.real;return z.locked===k&&z.seated===k&&z.proved&&!z.moving}
  const mark=key=>{
   back.steps.push([key,row.n])
   console.log('RETURN',key,row.n,row.stock[2],row.phase,row.station)
   save()
  }
  const advance=async n=>{while(n-->0)await step()}
  const until=async(key,ok,max)=>{
   const limit=row.n+max
   while(!ok()){
    assert(row.n<limit,'no progress at '+key)
    await step()
   }
   mark(key)
  }
  const reverse=async(...args)=>{
   await page.keyboard.down('KeyS')
   try{await until(...args)}finally{await page.keyboard.up('KeyS')}
  }
  const choose=async selector=>{
   const b=page.locator('#m02-rail-controls '+selector+':visible:enabled')
   assert.equal(await b.count(),1,selector)
   const point=await b.evaluate(el=>{
    const rect=el.getBoundingClientRect()
    for(const fx of [.5,.25,.75])for(const fy of [.5,.25,.75]){
     const x=rect.left+rect.width*fx,y=rect.top+rect.height*fy
     if(!el.disabled&&el.contains(document.elementFromPoint(x,y)))return [x,y]
    }
   })
   assert(point,'blocked control '+selector)
   await page.touchscreen.tap(...point)
  }
  assert(row.station===hi&&row.controls.board&&row.canBoard&&row.capsule&&!row.busy&&row.lift.side==='high'&&lock('west'))
  mark('high')
  await touch('board')
  await until('seated',()=>row.station===hi&&row.phase==='ride'&&row.lift.rider&&!row.capsule,180)
  await reverse('deck',()=>stop(site.deck),7000)
  await until('ready',()=>stop(site.deck)&&row.lift.ready&&row.lift.brake==='brake'&&row.lift.side==='high'&&row.lift.deckFit&&row.lift.rider,180)
  await touch('lift')
  await until('down',()=>row.lift.dy<0&&row.lift.phase==='transfer'&&row.lift.side==='high'&&row.lift.rider,180)
  await until('low-dock',()=>{const l=row.lift;return l.phase==='dock'&&l.side==='low'&&l.permit&&l.pins[0]&&l.gate[0]&&l.align[0]&&stop(site.deck)},3600)
  await advance(2)
  await reverse('signal',()=>stop(site.signal)&&row.rail.reverse?.observations===1&&!row.points.real.occupied,3000)
  await advance(3)
  await choose('[data-m02-shaft="main"]')
  await until('main',()=>stop(site.signal)&&lock('main'),180)
  await touch('auto')
  await choose('[data-m02-destination="'+lo+'"]')
  await until('target',()=>stop(site.signal)&&row.rail.target===lo&&row.rail.mode==='MANUAL',120)
  await reverse('low',()=>stop(site.home)&&row.station===lo&&lock('main')&&!row.rail.target,420)
  await advance(3)
  await touch('exit')
  const foot=()=>row.phase==='walk'&&row.ground&&row.capsule&&!row.busy&&row.canBoard&&row.dismount?.id===lo&&row.dismount.capsuleEnabled&&stop(site.home)
  await until('out',foot,180)
  const lastTrain=row.stock[2]
  await advance(10)
  assert(foot())
  assert.deepEqual(lastTrain,row.stock[2])
  mark('stable')
  back.status='CAPTURED'
 }else back.reason='Less than two wall minutes left after full route'
}
