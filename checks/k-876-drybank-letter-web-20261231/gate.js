// Independent CPU route. No claim of browser input, prior letter progress or a travel link between the two tests.
const gateVisit='windstars.base.moon.open'
const checkpoint=(name,extra={})=>{
 const live=snapshot(),save=saveProof(),gate=zone.gate.position.toArray(),opened=zone.opened
 const visits=book.data.visits.filter(x=>x===gateVisit).length
 const disk=JSON.parse(localStorage.getItem(primaryKey))
 const record={pass,n:report.ticks,name,live,gate,opened,visits,save,
   stored:disk.visits.filter(x=>x===gateVisit).length,range:game.p.distanceTo(zone.gate.position),
   localPrompt:world.interact(game.p)?.prompt??'',colliders:phys.world.colliders.len(),...extra}
 row('journal',record)
 console.log('MOON',pass,name,record.n,live.p.map(x=>+x.toFixed(3)),opened,visits,record.stored,record.localPrompt,record.range.toFixed(3))
 assert(!dialog.open&&stable(live)&&!rail.busy()&&live.l==='L0')
 assert.equal(opened,visits===1)
 assert.equal(record.stored,visits)
 for(const field of ['quests','items']){assert.deepEqual(book.data[field],[]);assert.deepEqual(disk[field],[])}
 return record
}
const moveGate=(name,goal)=>{
 const p=snapshot(),sign=Math.sign(p.p[2]-goal)
 assert(sign&&p.yaw===0&&stable(p)&&!dialog.open&&!rail.busy())
 phase76=name
 const start=report.ticks
 row('orders',{name,stage:'begin',n:start,p:p.p,goal})
 say(0,0,'pointerdown')
 try{
  say(0,sign*.84,'pointermove')
  while((game.p.z-goal)*sign>.09&&report.ticks-start<310)tick()
 }finally{say(0,0,'pointerup')}
 tick(22)
 const rest=checkpoint(name)
 row('orders',{name,stage:'end',n:report.ticks,p:rest.live.p})
 assert(Math.abs(rest.live.p[2]-goal)<.4&&Math.abs(rest.live.p[0]+144)<.65)
 return rest
}
id=pass
if(fresh){
 const spawn=checkpoint('spawn')
 assert(!spawn.opened)
 phase76='moon-map'
 const menu0=menu('L0')
 const before=canvas.__p0SealedRead().steps
 menu0.chart.chooseSpot(-144,-18)
 const go=menu0.confirm
 row('orders',{name:'choose',n:before,tabs:menu0.tabs,layer:'L0',choice:[-144,-18],preview:go.textContent,enabled:!go.disabled})
 assert(!go.disabled&&go.textContent.startsWith('传送至 L0'))
 tap(go)
 row('orders',{name:'confirm',n:before,closed:!dialog.open,message:dialog.open?el('ws-travel-note').textContent:labels.at(-1)})
 assert(!dialog.open&&canvas.__p0SealedRead().steps===before+1)
 report.ticks=worldSteps=before+1; snap121()
 assert(settle().stable)
 const near=checkpoint('near')
 assert(!near.opened&&near.range<8&&!near.localPrompt&&near.live.p[2]>-24)
 const b=el('F'),pointerId=45,k=labels.length
 assert(!b.hidden&&!b.disabled&&typeof b.onpointerdown==='function')
 phase76='open-gate'
 const event={type:'pointerdown',pointerId,pointerType:'touch',isPrimary:true,button:0,timeStamp:performance.now()}
 row('orders',{name:'open-gate',stage:'down',target:'F',n:report.ticks,enabled:true})
 b.onpointerdown(event)
 assert(b.hasPointerCapture(pointerId))
 tick()
 b.onpointerup?.({...event,type:'pointerup'})
 b.releasePointerCapture(pointerId)
 const notices=labels.slice(k)
 row('orders',{name:'open-gate',stage:'up',target:'F',n:report.ticks,captured:b.hasPointerCapture(pointerId),notices})
 assert(notices.includes('星光共鸣 · 月门开启'))
 const now=checkpoint('opened',{notices})
 assert(now.opened)
 tick(110)
 const clear=checkpoint('clear')
 assert(clear.opened&&Math.abs(near.gate[1]-clear.gate[1]-7)<.02)
 assert(moveGate('north',-26.6).live.p[2]<-25.5)
}else{
 const back=checkpoint('reopen')
 assert(back.opened&&back.live.p[2]<-25.5)
 tick(90)
 assert(moveGate('south',-20.95).live.p[2]>-22)
}
phase76='close-map'
tap(el('map'));assert(dialog.open)
row('orders',{name:'save-map',n:report.ticks,title:el('title').textContent})
tap(el('close'));assert(!dialog.open);tick(12)
const finish=checkpoint('final')
assert(finish.opened&&localStorage instanceof FileLocal&&sessionStorage.length===0)
localStorage.audit('close')
seq=fresh?1:0
