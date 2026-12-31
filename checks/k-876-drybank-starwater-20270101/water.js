// CPU only. Call the game's original menu, stick and swim button handlers.
// All navigation uses ordinary movement after the single initial shore selection.
const shoreID='windstars.base.strata.shore',vaultID='windstars.base.strata.vault'
const markWater=(name)=>{
 const live=snapshot(),save=saveProof(),disk=JSON.parse(localStorage.getItem(primaryKey))
 const count=a=>[shoreID,vaultID].map(k=>a.filter(x=>x===k).length)
 const r={name,n:report.ticks,live,save,visits:count(book.data.visits),stored:count(disk.visits),
  place:world.label(game.p),ascend:game.ascendInWater,recent:labels.slice(-3),colliders:phys.world.colliders.len()}
 row('journal',r)
 console.log('WATER',pass,name,r.n,live.p.map(x=>+x.toFixed(3)),r.place,live.swim,live.ground,r.visits,r.stored)
 assert(!dialog.open&&!live.busy&&live.cap&&live.hp===100)
 assert.equal(live.l,name==='spawn'?'L0':'L-2')
 assert.deepEqual(r.stored,r.visits)
 assert.deepEqual(save.data,save.slot)
 for(const k of ['quests','items','stars'])assert.deepEqual(book.data[k],[])
 return r
}
let waterId=31,heldWater
const releaseWater=()=>{
 if(!heldWater)return
 const {b,e,target}=heldWater
 b.onpointerup({...e,type:'pointerup',timeStamp:performance.now()})
 b.releasePointerCapture(e.pointerId)
 row('orders',{name:phase76,n:report.ticks,stage:'up',target,id:e.pointerId,captured:b.hasPointerCapture(e.pointerId),p:game.p.toArray(),swim:game.swim})
 heldWater=undefined
}
const pressWater=(target)=>{
 assert(!heldWater&&game.swim&&!rail.busy()&&!dialog.open)
 if(target==='jump')assert(game.ascendInWater)
 const b=el(target),e={type:'pointerdown',pointerId:waterId++,pointerType:'touch',button:0,isPrimary:true,timeStamp:performance.now()}
 assert(!b.disabled&&!b.hidden&&typeof b.onpointerdown==='function')
 b.onpointerdown(e)
 heldWater={b,e,target}
 row('orders',{name:phase76,n:report.ticks,stage:'down',target,id:e.pointerId,captured:b.hasPointerCapture(e.pointerId),p:game.p.toArray(),swim:game.swim,ascend:game.ascendInWater})
 assert(b.hasPointerCapture(e.pointerId))
}
const paddle=(heading,sign,goal)=>{
 const start=markWater(heading+'-start')
 assert(stable(start.live)&&start.live.yaw===0&&Math.abs(start.live.p[0]+144)<1.5)
 const waitFor=(name,done,max)=>{
  phase76=heading+'-'+name
  const from=report.ticks
  while(!done()&&report.ticks-from<max)tick()
  const point=markWater(phase76)
  assert(done(),phase76+' movement budget')
  return point
 }
 phase76=heading+'-shore'
 say(0,0,'pointerdown')
 try{
  say(0,sign*.99,'pointermove')
  waitFor('enter',()=>game.swim,340)
  const approach=waitFor('approach',()=>sign*(game.p.z+168)<=2.03,425)
  assert(approach.live.swim)
  if(sign===1){
   phase76=heading+'-surface'
   tick(36)
   const edge=markWater(phase76)
   assert(edge.live.swim&&edge.live.p[2]>-166.8&&edge.live.p[1]>-29.5)
  }
  phase76=heading+'-dive'
  pressWater('run')
  waitFor('dive',()=>game.p.y< -31.86,240)
  releaseWater()
  const clear=waitFor('tunnel',()=>sign*(game.p.z+168)< -2.25,210)
  assert(clear.live.swim&&clear.ascend)
  phase76=heading+'-rise'
  pressWater('jump')
  waitFor('rise',()=>game.p.y> -28.19,220)
  releaseWater()
  waitFor('land',()=>!game.swim&&phys.grounded&&sign*(game.p.z+168)< -17,420)
  waitFor('walk',()=>sign*(game.p.z-goal)<.24,210)
 }finally{
  releaseWater()
  say(0,0,'pointerup')
 }
 phase76=heading+'-rest';tick(34)
 const r=markWater(phase76)
 assert(stable(r.live)&&Math.abs(r.live.p[2]-goal)<.9&&Math.abs(r.live.p[0]+144)<1.6)
 assert.deepEqual(r.stored,[1,1])
 return r
}
id=pass
if(fresh){
 const spawn=markWater('spawn');assert(stable(spawn.live));assert.deepEqual(spawn.stored,[0,0])
 phase76='lake-map'
 const box=menu('L-2'),idx=box.options.findIndex(b=>b.id===shoreID),to=box.options[idx]
 const before=canvas.__p0SealedRead().steps
 const prompt=el('journey').children.findLast(c=>c.id==='trailCard')?.textContent??el('trailCard').textContent
 row('orders',{name:'map',stage:'choose',n:before,tabs:box.tabs,title:box.title,item:box.catalog[idx],prompt})
 assert(idx!==-1&&box.catalog[idx].enabled&&box.catalog[idx].title.includes('夜镜地湖'))
 tap(to)
 const after=canvas.__p0SealedRead().steps
 row('orders',{name:'map',stage:'accepted',n:after,closed:!dialog.open,notice:labels.at(-1)})
 assert(!dialog.open&&after===before+1)
 report.ticks=worldSteps=after;snap121()
 assert(settle().stable)
 const lake=markWater('shore')
 assert.deepEqual(lake.visits,[1,0])
 const reached=paddle('north',1,-198)
 assert(reached.place==='星泉密殿')
 const returned=paddle('south',-1,lake.live.p[2])
 assert(returned.place==='夜镜地湖'&&xz(lake.live.p,returned.live.p)<1)
}else{
 const back=markWater('reopen')
 assert(stable(back.live)&&back.place==='夜镜地湖'&&Math.abs(back.live.p[2]+145)<1)
 assert.deepEqual(back.stored,[1,1])
 phase76='revisit'
 say(0,0,'pointerdown')
 try{
  say(0,-.86,'pointermove')
  tick(19)
 }finally{say(0,0,'pointerup')}
 tick(26)
 const again=markWater('dry-walk')
 assert(stable(again.live)&&xz(back.live.p,again.live.p)>.54&&again.live.p[2]>back.live.p[2])
}
phase76='close-map'
tap(el('map'));assert(dialog.open)
row('orders',{name:'save-map',n:report.ticks,title:el('title').textContent})
tap(el('close'));assert(!dialog.open);tick(12)
const finish=markWater('final')
assert(stable(finish.live)&&localStorage instanceof FileLocal&&sessionStorage.length===0)
assert.deepEqual(finish.stored,[1,1])
localStorage.audit('close')
seq=fresh?1:0
