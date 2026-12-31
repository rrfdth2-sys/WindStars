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
tabs.find(b=>b.dataset.layer==="L0").click()
const initialPanel=el("journey").children.find(p=>p.id==="mapPanel")
const list=initialPanel.children.find(p=>p.id==="destinations")
const confirm=list.children.find(p=>p.id==="ws-land")
const chart=el("journey").children.find(p=>p.id==="atlas")
assert(confirm.disabled&&typeof chart.selectPoint==="function")
const selections=[]
for(const [x,z] of [[-84.525,-182.91]]){
 chart.selectPoint(x,z)
 assert(!confirm.disabled&&confirm.textContent.startsWith("传送至 L0"))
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
for(const [name,x,z] of [["lip",-86.46,-184.56],["ramp",-89.55,-188.24],["approach",-93.79426574707031,-193.1958465576172]]){
 phase76="walk:"+name
 const ok=move76(x,z,false,.085,370)
 event76("walk",name,{x,z,ok,at:game.p.toArray()})
 if(!ok)break
}
tick(18)
const beforeCall=read76()
console.log("AT STATION",JSON.stringify(beforeCall))
assert(beforeCall.r&&beforeCall.call&&beforeCall.ground&&!beforeCall.mounted&&beforeCall.cap&&beforeCall.foot==="ready")
assert(Math.abs(beforeCall.s-1.8)<.002&&!beforeCall.v&&!beforeCall.busy&&!beforeCall.calling&&beforeCall.shell)
assert(startMap.s===beforeCall.s&&startMap.peer===beforeCall.peer&&beforeCall.identity)
const initial={fresh:trip.fresh,source:trip.source,bodySha:sha(body),selections,spawn:startMap,platform:beforeCall}
flush("initial.json",initial)
event76("available","call")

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
