// Input-only QA, no renderer. One map destination, then original movement and F handlers.
const mineIds=['adit','crystal','shore'].map(k=>'windstars.base.strata.'+k)
const recordMine=(name)=>{
 const live=snapshot(),save=saveProof(),disk=JSON.parse(localStorage.getItem(primaryKey))
 const counts=a=>mineIds.map(k=>a.filter(x=>x===k).length)
 const r={name,n:report.ticks,live,save,place:world.label(game.p),local:world.interact(game.p)?.prompt??'',
   visits:counts(book.data.visits),stored:counts(disk.visits),recent:labels.slice(-3)}
 row('journal',r)
 console.log('COPPER',pass,name,r.n,live.p.map(x=>+x.toFixed(3)),live.l,r.place,live.ground,r.visits,r.stored)
 assert(!dialog.open&&!live.busy&&live.cap&&live.hp===100&&!live.swim)
 assert.deepEqual(r.stored,r.visits)
 return r
}
// Log state changes at every solved step, including the original map arrival.
let sceneToken='',scanned=0,localUses=0,vehicleActions=0
const observeMine=snap121
snap121=()=>{
 observeMine()
 const lab=world.label(game.p),layer=world.layer(game.p),prompt=world.interact(game.p)?.prompt??''
 const token=JSON.stringify([layer,lab,prompt])
 scanned++
 if(prompt)localUses++
 if(last76.board||last76.call||last76.busy||last76.mounted)vehicleActions++
 if(sceneToken!==token){
  row('orders',{name:'view',n:report.ticks,p:game.p.toArray(),lab,layer,prompt})
  sceneToken=token
 }
}
const mineMenu=(level,target)=>{
 const from=snapshot()
 const box=menu(level)
 const lines=el('journey').children.findLast(c=>c.id==='trailCard')?.textContent??el('trailCard').textContent
 const idx=box.options.findIndex(b=>b.id===target)
 const item=box.catalog[idx]
 row('orders',{name:'map',stage:target?'choose':'read',n:report.ticks,tabs:box.tabs,title:box.title,level,lines,
   available:box.catalog.filter(x=>mineIds.includes(x.id)||x.id==='windstars.base.strata.vault'),item})
 console.log('MAP',level,from.l,report.ticks,lines.slice(0,62))
 const before=canvas.__p0SealedRead().steps
 if(target){
  assert(item?.enabled&&target===mineIds[0])
  phase76='adit-map';tap(box.options[idx])
  const after=canvas.__p0SealedRead().steps
  row('orders',{name:'map',stage:'accepted',n:after,closed:!dialog.open,notice:labels.at(-1)})
  assert(!dialog.open&&after===before+1)
  report.ticks=worldSteps=after;snap121()
  assert(settle().stable)
 }else{
  tap(el('close'))
  assert(!dialog.open&&canvas.__p0SealedRead().steps===before)
  assert.deepEqual(from.p,snapshot().p)
 }
}
const localCheck=()=>{
 const b=el('F'),pointerId=41,at=labels.length
 assert(!b.hidden&&!b.disabled&&typeof b.onpointerdown==='function')
 phase76='copper-F'
 const evt={type:'pointerdown',pointerId,pointerType:'touch',isPrimary:true,button:0,timeStamp:performance.now()}
 b.onpointerdown(evt)
 row('orders',{name:'interact',stage:'down',n:report.ticks,target:b.id,p:game.p.toArray(),captured:b.hasPointerCapture(pointerId)})
 try{tick()}finally{
  b.onpointerup?.({...evt,type:'pointerup'})
  b.releasePointerCapture(pointerId)
 }
 tick(3)
 row('orders',{name:'interact',stage:'up',n:report.ticks-3,target:b.id,captured:b.hasPointerCapture(pointerId),notes:labels.slice(at)})
 console.log('F',labels.slice(at))
}
const travelByFoot=(name,z)=>{
 phase76=name
 const begin=report.ticks,sign=Math.sign(game.p.z-z),from=snapshot()
 assert(sign&&from.yaw===0&&!dialog.open&&!rail.busy())
 row('orders',{name,stage:'begin',n:begin,from:from.p,z})
 say(0,0,'pointerdown')
 try{
  say(0,sign*.99,'pointermove')
  let at=game.p.z,blocked=0
  while((game.p.z-z)*sign>.13&&report.ticks-begin<2150){
   tick()
   blocked=Math.abs(game.p.z-at)<.0008?blocked+1:0
   at=game.p.z
   if(blocked>90)break
  }
 }finally{say(0,0,'pointerup')}
 phase76=name+'-rest'
 tick(28)
 const stop=recordMine(name)
 row('orders',{name,stage:'end',n:report.ticks,to:stop.live.p,z})
 assert(Math.abs(stop.live.p[2]-z)<.7&&Math.abs(stop.live.p[0]+144)<1.4,name)
 return stop
}
id=pass
if(fresh){
 const meadow=recordMine('meadow')
 assert(stable(meadow.live));assert.deepEqual(meadow.stored,[0,0,0])
 mineMenu('L0',mineIds[0])
 const portal=recordMine('adit')
 assert(portal.live.l==='L0'&&stable(portal.live))
 const railBed=travelByFoot('north-rails',-60)
 assert(railBed.live.l==='L-1')
 mineMenu('L-1');localCheck();recordMine('after-F')
 travelByFoot('north-gallery',-90)
 const shore=travelByFoot('north-bank',-145)
 assert(stable(shore.live)&&shore.live.l==='L-2')
 mineMenu('L-2');recordMine('next-hint')
 const back=travelByFoot('south-adit',portal.live.p[2])
 assert(stable(back.live)&&back.live.l==='L0'&&xz(portal.live.p,back.live.p)<.7)
}else{
 const back=recordMine('reopened')
 assert(stable(back.live)&&back.live.l==='L0'&&Math.abs(back.live.p[2]+37)<1)
 // Brief movement on the unoccupied entry apron, without heading back to the gate.
 phase76='apron'
 say(0,0,'pointerdown')
 try{ say(.8,0,'pointermove');tick(17) }finally{say(0,0,'pointerup')}
 tick(28)
 recordMine('walk')
}
phase76='save'
tap(el('map'));assert(dialog.open)
row('orders',{name:'save-map',n:report.ticks,title:el('title').textContent})
tap(el('close'));assert(!dialog.open);tick(12)
const finish=recordMine('final')
row('orders',{name:'observed',n:report.ticks,scanned,localUses,vehicleActions})
assert(stable(finish.live)&&localStorage instanceof FileLocal&&sessionStorage.length===0)
localStorage.audit('close')
seq=fresh?1:0
