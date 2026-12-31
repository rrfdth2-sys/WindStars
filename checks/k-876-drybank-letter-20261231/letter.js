// One named map transfer in the first process. Only the existing stick and F callbacks after it.
const lodge='windstars.base.hearth',landmark='windstars.base.strata.hearth',quest=lodge+'.beacon'
const letter='穿过银月林的石门，沿铜轨而下。湖底石幕下有一条通往星泉的水道。'
const hereNow=()=>world.interact(game.p)?.prompt??''
const observe=()=>({...snapshot(),place:world.label(game.p),prompt:hereNow(),anim:game.anim})
const valid=q=>stable(q)&&q.l==='L0'&&q.region===lodge&&q.yaw===0
const deskDist=q=>Math.hypot(q.p[0]-58.60,q.p[2]-104.04)
const saved=()=>projection(localStorage.getItem(prefix+SLOT))
const proof=(name,received,extra={})=>{
 const live=observe(),save=saveProof(),slot=saved()
 const at={name,pass,n:report.ticks,hash:latch76.copy().digest('hex'),live,save,slot,dialog:dialog.open,...extra}
 row('journal',at)
 console.log('CHECK',pass,name,at.n,live.p.map(x=>+x.toFixed(3)),live.place,live.prompt,slot.counts.quests,slot.counts.items)
 for(const [field,key]of [['quests',quest],['items',quest+'.reward']]){
  const goal=received?[key]:[]
  assert.deepEqual(book.data[field],goal,name+' '+field+' live')
  assert.deepEqual(JSON.parse(localStorage.getItem(prefix+SLOT))[field],goal,name+' '+field+' disk')
 }
 assert.deepEqual(save.slot,save.data,name+' committed')
 assert(stable(live)&&!dialog.open)
 return at
}
let finger=35
function use(name,expected,reply){
 const b=el('F'),c=observe()
 assert(valid(c)&&c.prompt===expected&&!dialog.open&&!rail.busy()&&!b.hidden&&!b.disabled&&typeof b.onpointerdown==='function')
 const i=labels.length,prior=localStorage.getItem(primaryKey)
 const pointerId=++finger
 const ev={type:'pointerdown',pointerType:'touch',isPrimary:true,pointerId,button:0,timeStamp:performance.now()}
 phase76=name
 row('orders',{name,stage:'down',n:report.ticks,pointerId,target:'F',prompt:c.prompt,place:c.place,p:c.p,enabled:true})
 b.onpointerdown(ev)
 assert(b.hasPointerCapture(pointerId))
 tick()
 const m=labels.slice(i),later=localStorage.getItem(primaryKey)
 b.onpointerup?.({...ev,type:'pointerup'})
 b.releasePointerCapture(pointerId)
 row('orders',{name,stage:'up',n:report.ticks,pointerId,target:'F',prompt:hereNow(),notices:m,prior:sha(prior),after:sha(later),captured:b.hasPointerCapture(pointerId)})
 assert.deepEqual(m,[reply],name+' actual notice')
 tick(name==='door'?42:18)
}
const walkTo=(name,axis,goal,limit=285)=>{
 phase76=name
 const from=observe(),target=Math.sign(goal-from.p[axis])
 assert(valid(from)&&target&&!dialog.open)
 const intent=target*.84
 const move=type=>say(axis===0?intent:0,axis===2?-intent:0,type)
 const n0=report.ticks
 row('orders',{name,stage:'walk',n:n0,axis,goal,from:from.p})
 say(0,0,'pointerdown')
 move('pointermove')
 try{
  while((goal-game.p.toArray()[axis])*target>.09&&report.ticks-n0<limit)tick()
 }finally{say(0,0,'pointerup')}
 tick(22)
 const to=observe()
 row('orders',{name,stage:'rest',n:report.ticks,axis,goal,to:to.p,prompt:to.prompt,ground:to.ground,place:to.place})
 console.log('WALK',name,report.ticks,to.p.map(x=>+x.toFixed(3)),to.place,to.prompt)
 assert(valid(to)&&to.v<.025&&Math.abs(to.p[axis]-goal)<.33&&Math.abs(to.p[2-axis]-from.p[2-axis])<.40,name+' stop')
 assert.deepEqual(io.read().keys,[])
 return to
}
id=pass
if(fresh){
 proof('spawn',false)
 const box=menu('L0')
 const i=box.options.findIndex(x=>x.id===landmark)
 assert(i>=0&&box.catalog[i].enabled&&box.catalog[i].title.includes('听风楼'))
 const selected=box.catalog[i]
 row('orders',{stage:'map',n:report.ticks,title:box.title,tabs:box.tabs,selected})
 phase76='hearth-marker'
 const before=canvas.__p0SealedRead().steps
 tap(box.options[i])
 assert(!dialog.open&&canvas.__p0SealedRead().steps===before+1)
 report.ticks=worldSteps=before+1
 snap121()
 assert(settle().stable)
 const front=proof('porch',false,{travel:labels.slice()})
 assert(valid(front.live)&&Math.hypot(front.live.p[0]-61,front.live.p[2]-114)<.3)
 use('door','推开木门','右侧木梯通往阁楼')
 assert(proof('opened',false).live.prompt==='合上木门')
 walkTo('threshold',2,110.53)
 walkTo('stair-base',0,64.68)
 walkTo('stair-climb',2,102.91,480)
 const top=proof('upstairs',false)
 assert(top.live.place==='听风楼 · 二层'&&top.live.prompt===''&&deskDist(top.live)>2.35)
 // Invalid proximity: a real interaction outside the letter radius.
 phase76='outside'
 const non=el('F'),j=labels.length,pointerId=++finger,pre=sha(localStorage.getItem(primaryKey))
 assert(!non.hidden&&!non.disabled)
 non.onpointerdown({type:'pointerdown',pointerId,pointerType:'touch',button:0,isPrimary:true,timeStamp:performance.now()})
 assert(non.hasPointerCapture(pointerId))
 tick()
 non.releasePointerCapture(pointerId)
 row('orders',{name:'outside',stage:'negative',n:report.ticks,target:'F',p:game.p.toArray(),prompt:hereNow(),notices:labels.slice(j),prior:pre,after:sha(localStorage.getItem(primaryKey))})
 assert.equal(labels.length,j)
 proof('outside',false)
 walkTo('to-desk',0,60.09)
 const offer=proof('offered',false)
 assert(offer.live.prompt==='收取旅人的信'&&deskDist(offer.live)<2.35)
 use('claim','收取旅人的信',letter)
 assert(proof('claimed',true).live.prompt==='重读旅人的信')
 walkTo('away',0,62.37)
 const away=proof('distant',true)
 assert(away.live.prompt===''&&deskDist(away.live)>2.35)
 walkTo('back',0,60.09)
 assert(proof('returned',true).live.prompt==='重读旅人的信')
 use('read-again','重读旅人的信',letter)
 proof('read-again',true)
}else{
 const restart=proof('reopened',true)
 assert(valid(restart.live)&&restart.live.place==='听风楼 · 二层'&&deskDist(restart.live)<2.35)
 use('reopened-read','重读旅人的信',letter)
 proof('reopened-read',true)
}
// Normal map close is bound to save by the production control path.
phase76='close-map';tap(el('map'));assert(dialog.open)
row('orders',{name:phase76,stage:'open',n:report.ticks,title:el('title').textContent})
tap(el('close'));assert(!dialog.open)
tick(12)
const finish=proof('final',true)
assert(valid(finish.live)&&finish.live.prompt==='重读旅人的信')
assert(localStorage instanceof FileLocal&&sessionStorage.length===0)
localStorage.audit('close')
seq=fresh?1:0
