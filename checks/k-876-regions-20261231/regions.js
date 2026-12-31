// New game, real map menu, actual click handlers, no rail commands or direct warps.
const {dialog,labels,layers,prefix,saveModule}=ctx
const {SLOT,OLD,ORIGINAL,RESTORE,legacyView}=saveModule
const el=k=>document.getElementById(k)
const xz=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])
const row=(k,o)=>append(local(k+'.jsonl'),JSON.stringify(o)+'\n',{flush:true})
const snapshot=()=>{
 const q=read76()
 return {n:q.n,p:q.p,l:world.layer(game.p),region:world.identify(game.p),ground:q.ground,air:q.air,cap:q.cap,wet:q.wet,swim:q.swim,busy:q.busy,wall:q.wall,hp:q.hp,v:q.vFoot,stick:q.stick,yaw:io.read().yaw}
}
const stable=q=>q.cap&&!q.busy&&q.ground&&!q.air&&!q.wet&&!q.swim&&q.v<.1&&q.hp===100
const progress=s=>{
 const f=k=>s[k].map(t=>sha(t).slice(0,16)).sort()
 return Object.fromEntries(['stars','unlocked','visits','quests','items','enabled'].map(k=>[k,f(k)]))
}
const saveProof=()=>{
 const mem=localStorage
 const primary=mem.getItem(prefix+SLOT),mirror=mem.getItem(prefix+OLD)
 assert(primary&&mirror&&book.writable)
 const data=JSON.parse(primary)
 assert.deepEqual(JSON.parse(mirror),legacyView(data))
 assert(![SLOT,OLD,ORIGINAL,RESTORE].some(k=>mem.getItem(k)!==null||mem.getItem('windstars.mirror-perf.127k.'+k)!==null))
 assert(![ORIGINAL,RESTORE].some(k=>mem.getItem(prefix+k)!==null))
 const scoped=Array.from({length:mem.length},(_,i)=>mem.key(i)).filter(k=>k.startsWith(prefix))
 assert.deepEqual(scoped.sort(),[prefix+SLOT,prefix+OLD].sort())
 return {data:progress(book.data),slot:progress(data),main:sha(primary),legacy:sha(mirror),primaryBytes:Buffer.byteLength(primary),oldBytes:Buffer.byteLength(mirror),samePrefs:sha(JSON.stringify(data.prefs)),compatible:true,protected:true,writable:true,
    layer:data.position?.layer,quality:data.prefs.quality,adaptive:data.prefs.adaptive}
}
let prior='',t0=Date.now(),id='boot',seq=0
const originalSnap=snap121
snap121=()=>{
 originalSnap()
 const a=read76(),ph=JSON.stringify(progress(book.data))
 if(ph!==prior){row('changes',{n:a.n,id,phase:phase76,p:a.p,values:JSON.parse(ph),recent:labels.slice(-2)});prior=ph}
 assert(a.hp>0&&!a.mounted&&!a.calling&&!a.busy&&!a.flight&&!a.glide)
}
io.init()
phase76='spawn';tick(28)
assert(stable(snapshot())&&trip.fresh&&io.open.length===1&&!io.found.length)
const initial={fresh:trip.fresh,spawn:snapshot(),save:saveProof(),source:trip.source,menuLayers:layers,prefixHash:sha(prefix)}
flush("start.json",initial)
const tap=b=>{assert(b&&!b.disabled&&!b.hidden&&typeof b.onclick==='function');b.click()}
const menu=layer=>{
 if(!dialog.open)tap(el("map"))
 assert(dialog.open&&el("title").textContent.startsWith("自由传送")&&!el('journey').hidden)
 const nav=el("layerNav")
 const tabs=nav.children.filter(b=>b.dataset?.layer)
 assert(!nav.hidden);assert.deepEqual(tabs.map(t=>t.dataset.layer),layers)
 tap(tabs.find(t=>t.dataset.layer===layer))
 const panel=el("journey").children.findLast(p=>p.id==="mapPanel")
 const list=panel.children.findLast(p=>p.id==="destinations")
 const confirm=list.children.find(p=>p.id==="ws-land")
 const chart=el('journey').children.find(p=>p.id==='atlas')
 assert(confirm.disabled&&typeof chart.chooseSpot==='function')
 const options=list.children.filter(b=>!!b.id&&b!==confirm)
 const catalog=options.map(b=>({id:b.id,title:(b.innerHTML?.replace(/<[^>]+>/g,' ')||b.children[0]?.textContent||b.textContent||'').trim().split('传送 ·')[0].trim(),status:b.children[1]?.textContent||'',enabled:!b.disabled&&!b.hidden&&typeof b.onclick==='function'}))
 return {tabs:tabs.map(t=>t.textContent),options,catalog,chart,confirm,title:el("title").textContent}
}
const catalogs={}
for(const layer of layers){
 const v=menu(layer)
 catalogs[layer]={buttons:v.catalog,tabs:v.tabs}
 console.log("MENU",layer,v.catalog.length,v.catalog.map(q=>q.id).join(','))
}
flush("catalog.json",catalogs)
tap(el('close'))
assert(!dialog.open)
const say=(x,z,type)=>{
 io.stick(x,z,type)
 const u=io.read()
 row('gestures',[report.ticks,id,phase76,x,z,type,u.stickX,u.stickY])
}
const smallWalk=(origin,leg,dx,dz)=>{
 const yaw=io.read().yaw,begin=snapshot()
 phase76='short/'+leg
 for(let i=0;i<21;i++){
  const at=game.p
  const step=leg==='back'?[origin[0]-at.x,origin[2]-at.z]:[dx,dz]
  const d=Math.hypot(...step)
  if(i>0&&(leg==='back'?d<.081:xz(origin,at.toArray())>.54))break
  if(!d)return {begin,end:snapshot()}
  const scale=(leg==='back'?Math.min(.78,Math.max(.36,d*1.52)):.77)/d
  const a=step[0]*scale,b=step[1]*scale
  say(a*Math.cos(yaw)+b*Math.sin(yaw),a*Math.sin(yaw)-b*Math.cos(yaw),i?'pointermove':'pointerdown')
  tick()
  if(phys.wall||game.swim||game.climb||game.air||!phys.grounded)break
 }
 say(0,0,'pointerup')
 phase76='settle/'+leg;tick(13)
 return {begin,end:snapshot()}
}
const settle=()=>{
 phase76='settle/landing';tick(24)
 let n=0
 while(!stable(snapshot())&&n++<48)tick()
 const p=snapshot()
 tick(8)
 const q=snapshot()
 return {p,q,stable:stable(p)&&stable(q)&&Math.abs(q.p[1]-p.p[1])<.05&&xz(q.p,p.p)<.1}
}
const attempt=(kind,layer,key,x,z)=>{
 seq++;id=kind+':'+layer+':'+key
 const v=menu(layer),m={id,seq,kind,layer,key,x,z,from:snapshot(),start:saveProof(),title:v.title,tabs:v.tabs}
 const idx=v.options.findIndex(b=>b.id===key)
 const button=kind==='marker'||kind==='return'?v.options[idx]:v.confirm
 if(button===v.confirm){v.chart.chooseSpot(x,z);assert(!button.disabled&&button.textContent.startsWith('传送至 '+layer));m.preview=button.textContent}
 else{assert.deepEqual(v.catalog.map(t=>t.id),catalogs[layer].buttons.map(t=>t.id));m.item=v.catalog[idx]}
 if(!button||button.disabled||button.hidden||typeof button.onclick!=='function'){
  tap(el('close'));m.outcome='NOT_RUN_DISABLED';row('visits',m);return
 }
 const before=canvas.__p0SealedRead().steps,notifications=labels.length
 assert.equal(before,report.ticks)
 phase76='travel/'+id
 tap(button)
 const after=canvas.__p0SealedRead().steps
 m.accepted=!dialog.open;m.delta=after-before
 m.message=dialog.open?el('ws-travel-note').textContent:labels.at(-1)
 m.notices=labels.slice(notifications)
 if(!m.accepted){
  assert.equal(after,before)
  assert.deepEqual(m.from,snapshot())
  m.denied=saveProof();assert.deepEqual(m.denied,m.start)
  m.outcome=kind==='danger'&&m.message?.includes("没有本层")?'REJECTED_SAFELY':'HOLD_REFUSED'
  tap(el('close'));m.end=saveProof()
 }else{
  assert.equal(after,before+1)
  worldSteps=report.ticks=after
  snap121()
  m.first=snapshot();m.immediate=saveProof()
  m.settle=settle()
  const at=m.settle.q
  m.landing=m.settle.stable&&at.l===layer&&m.first.l===layer&&Math.abs(m.first.p[1]-at.p[1])<.5
  const way=[]
  if(m.landing&&kind!=='danger'){
   const a=at.p
   for(const [dx,dz]of [[0,-1],[1,0],[0,1],[-1,0]]){
    const out=smallWalk(a,'out',dx,dz)
    const d=xz(a,out.end.p)
    const back=d>.03&&stable(out.end)?smallWalk(a,'back',0,0):null
    way.push({dir:[dx,dz],out,back,d,returnGap:xz(a,snapshot().p)})
    if(d>.30||!stable(snapshot())||xz(a,snapshot().p)>.24)break
   }
  }
  m.walk=way;m.stopped=snapshot()
  m.walked=way.some(q=>q.d>.30&&stable(q.out.end)&&q.out.end.l===layer)
  m.returned=!!way.at(-1)?.back&&stable(m.stopped)&&m.stopped.l===layer&&xz(at.p,m.stopped.p)<.25
  m.end=saveProof()
  m.outcome=kind==='danger'?'HOLD_UNSAFE_ACCEPT':!m.landing?'HOLD_LANDING':!m.walked?'HOLD_WALK':!m.returned?'HOLD_RETURN':'PASS'
 }
 m.through=report.ticks
 m.chain=latch76.copy().digest('hex')
 row('visits',m)
 console.log('RESULT',seq,id,m.outcome,report.ticks,m.message,game.p.toArray().map(z=>z.toFixed(2)))
}
attempt('danger','L-2','no-tunnel',0,115)
attempt('danger','L+2','no-sky-floor',0,115)
attempt('blank','L-1','old-roof',-144,-90)
attempt('blank','L-2','old-roof',-144,-198)
for(const layer of ['L+2','L+1','L-1','L-2','L0']){
 for(const m of catalogs[layer].buttons){
  if(m.id==='site-0')continue
  attempt('marker',layer,m.id)
 }
}
attempt('marker','L0','site-0')
const final={through:report.ticks,solves:worldSteps,count:seq,source:trip.source,hash:latch76.digest('hex'),p:snapshot(),save:saveProof(),live:again76(),seconds:(Date.now()-t0)/1e3,buttons:io.read().keys,dialog:dialog.open}
flush("end.json",final)
console.log('COMPLETE',final.count,final.through,final.hash)
