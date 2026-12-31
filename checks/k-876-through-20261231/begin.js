// CPU UI only. From fresh spawn, select one legal map point and press the ordinary confirm button.
const m04tour=guide,{ground,sites}=land
const {travelBlock,chooseLanding}=await mod("perf-travel")
/* MENU */
/* CAMERA */
phase76="spawn"
tick(24)
assert(stationary76()&&!rail.calling()&&car()[2]===0)
const startMap=read76()
event76("initial","meadow")
el("map").click()
assert(dialog.open&&el("title").textContent.startsWith("自由传送"))
const tabs=el("layerNav").children.filter(b=>b.dataset.layer)
assert(tabs.length===5)
tabs.find(b=>b.dataset.layer==="L+1").click()
const initialPanel=el("journey").children.find(p=>p.id==="mapPanel")
const list=initialPanel.children.find(p=>p.id==="destinations")
const confirm=list.children.find(p=>p.id==="ws-land")
const chart=el("journey").children.find(p=>p.id==="atlas")
assert(confirm.disabled&&typeof chart.selectPoint==="function")
const selections=[]
for(const [x,z] of [[-61.76424076676976,-202.82183217151558]]){
 chart.selectPoint(x,z)
 assert(!confirm.disabled&&confirm.textContent.startsWith("传送至 L+1"))
 const before=canvas.__p0SealedRead().steps
 confirm.click()
 const after=canvas.__p0SealedRead().steps
 const attempt={x,z,label:confirm.textContent,accepted:!dialog.open,before,after,notice:labels.at(-1)??el("ws-travel-note")?.textContent}
 selections.push(attempt)
 console.log("SELECT",JSON.stringify(attempt),game.p.toArray())
 if(dialog.open){assert.equal(after,before);continue}
 // The ordinary menu calls Physics.warp which advances one solve. Never issue another step to mimic that.
 assert.equal(after,before+1);assert.equal(before,report.ticks)
 worldSteps=report.ticks=after
 phase76="map"
 snap121()
 break
}
assert(!dialog.open)
tick(32)
event76("arrival","selected",selections)
assert(stationary76()&&!rail.calling())
const atPlatform=read76()
assert(phase76==='map'&&selections.length===1&&atPlatform.layer==='L+1'&&yLive876('passenger'))
assert(atPlatform.s===startMap.s&&atPlatform.v===0&&atPlatform.identity)
flush("initial.json",{fresh:trip.fresh,source:trip.source,bodySha:sha(body),selections,spawn:startMap,platform:atPlatform})
event76('available','passenger')
const eastNav876=()=>{
 if(!stationary76()||rail.calling()||dialog.open)return false
 const child=(box,id)=>box?.children.findLast(n=>n.id===id)
 const words=n=>typeof n==='string'?n:(n?.textContent||'')+(n?.children||[]).map(words).join('')
 el('map').click()
 assert(dialog.open&&el('title').textContent.startsWith('自由传送'))
 const nav=child(el('wayControls'),'wayNavigate')
 assert(nav&&!nav.disabled)
 nav.click()
 assert(dialog.open&&el('title').textContent.startsWith('星图导航'))
 const list=child(child(el('journey'),'mapPanel'),'wayList')
 assert(list&&list===el('wayList'))
 const panel=list.children.find(n=>n.dataset?.m04Tour==='m04-six-walks')
 const btn=panel?.children.find(n=>n.onclick&&words(n).includes('松岭南站'))
 if(!btn||btn.disabled||btn.hidden){el('close').click();return false}
 const text=words(btn)
 btn.click()
 event76('menu','east',{text,active:guide.active(),leg:guide.snapshot().leg,index:guide.snapshot().index})
 return !dialog.open&&guide.active()&&guide.snapshot().leg==='home'
}
const journal76=k=>{
 if(!stationary76()||rail.mounted()||rail.calling()||dialog.open||world.layer(game.p)!=="L-2")return false
 const child=(box,id)=>box?.children.findLast(n=>n.id===id)
 const words=n=>typeof n==="string"?n:(n?.textContent||"")+(n?.children||[]).map(words).join("")
 el("map").click()
 assert(dialog.open&&el("title").textContent.startsWith("自由传送"))
 const nav=child(el("wayControls"),"wayNavigate")
 assert(nav&&!nav.disabled)
 nav.click()
 assert(dialog.open&&el("title").textContent.startsWith("星图导航"))
 const list=child(child(el("journey"),"mapPanel"),"wayList")
 assert(list&&list===el("wayList"))
 const panel=list.children.find(n=>n.dataset?.m04Cascade==="dew")
 const title=words(panel?.children[0])
 const btn=panel?.children.find(n=>n.onclick&&words(n).includes(k==="start"?"沿北壁寻露":"再访双檐"))
 const ok=btn&&!btn.disabled&&!btn.hidden
 const result={title,option:ok?words(btn):"",level:world.layer(game.p),stamped:!!guide.snapshot().dew,active:guide.active()}
 if(ok&&k==="start"&&title==="悬瀑望台 · 菌檐垂露"&&!guide.active()&&!guide.snapshot().dew){
  btn.click()
  event76("journal","start",result)
  return !dialog.open&&guide.active()&&guide.snapshot().leg==="cascade"
 }
 el("close").click()
 event76("journal",k,result)
 return !!ok&&k==="verify"&&title==="已收录 · 一滴过双檐"&&guide.snapshot().dew&&!guide.active()&&!dialog.open
}
