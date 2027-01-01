// One separate negative control, no named destinations. No in-service vehicle movement.
const checkpoint=(name,detail={})=>{
 const state=read76()
 const item={name,n:report.ticks,phase:phase76,dialog:dialog.open,hash:latch76.copy().digest('hex'),state,save:saveProof(),...detail}
 row("guard",item)
 console.log(name,item.n,state.station,state.riding,state.board,state.exit,state.p,detail.text||"")
 return item
}
const choose=(key,layer,x,z)=>{
 phase76=key;id="blank/"+key
 seq++
 const box=menu(layer)
 box.chart.chooseSpot(x,z)
 assert(!box.confirm.disabled && box.confirm.textContent.startsWith('传送至 '+layer))
 const step=canvas.__p0SealedRead().steps
 const before=checkpoint(key+"-confirm",{layer,x,z,text:box.confirm.textContent,title:box.title})
 tap(box.confirm)
 const after=canvas.__p0SealedRead().steps
 if(dialog.open){
   const warning=checkpoint(key+"-denied",{text:el('ws-travel-note').textContent,delta:after-step})
   assert.equal(key,'in-seat')
   assert.equal(after,step)
   assert.deepEqual(warning.save,before.save)
   assert.deepEqual(warning.state.p,before.state.p)
   assert.equal(warning.text,"请先停靠，正常下车并走回站台")
   tap(el("close"))
   assert(!dialog.open)
   return warning
 }
 assert.equal(after,step+1)
 worldSteps=report.ticks=after
 snap121()
 assert.notEqual(key,'in-seat')
 assert(settle().stable)
 assert.equal(world.layer(game.p),layer)
 return checkpoint(key+"-arrived",{text:labels.at(-1),delta:after-step})
}
const railKey=k=>{
 phase76=k
 assert(!dialog.open&&offered76(k))
 const b=action76(k)
 checkpoint("press-"+k,{text:b.textContent})
 tap(b)
 tick(58)
 return checkpoint("after-"+k).state
}
const startAt=choose('platform','L-2',-90.02,-198.24).state
assert(startAt.board&&startAt.ground&&startAt.v===0&&startAt.station===low.id)
const on=railKey('board')
assert(on.riding==='ride'&&on.mounted&&on.busy&&!on.cap&&on.exit&&on.v===0)
choose('in-seat','L0',0,115)
phase76='after-dismiss';tick(14)
const onAgain=checkpoint("still-in-seat").state
assert(onAgain.mounted&&onAgain.busy&&onAgain.exit&&onAgain.shell===on.shell&&onAgain.v===0)
const off=railKey('exit')
assert(!off.mounted&&off.cap&&off.board&&off.ground&&off.v===0&&off.shell===on.shell)
phase76='walk-away';id='after-exit'
const origin=game.p.toArray()
smallWalk(origin,'west',-1,0)
const away=checkpoint("on-foot",{distance:xz(origin,game.p.toArray())})
assert(away.distance>.30&&stable(snapshot())&&!away.state.mounted)
choose('on-foot','L0',0,115)
assert(stable(snapshot())&&Math.hypot(game.p.x,game.p.z-115)<.15)
