// CPU UI only. From fresh spawn, select one legal map point and press the ordinary confirm button.
const m04tour=guide,{ground,sites}=land
const {travelBlock,chooseLanding}=await mod("perf-travel")
/* MENU */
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
const panel=el("journey").children.find(p=>p.id==="mapPanel")
const list=panel.children.find(p=>p.id==="destinations")
const confirm=list.children.find(p=>p.id==="ws-land")
const chart=el("journey").children.find(p=>p.id==="atlas")
assert(confirm.disabled&&typeof chart.selectPoint==="function")
const selections=[]
for(const [x,z] of [[-84.525,-182.91],[-84.2,-183.65],[-84.5,-184.75]]){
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
for(const [name,x,z] of [["lip",-86.46,-184.56],["ramp",-89.55,-188.24],["approach",-93.87,-193.285],["center",-94.56,-194.12]]){
 phase76="walk:"+name
 const ok=move76(x,z,false,.11,370)
 event76("walk",name,{x,z,ok,at:game.p.toArray()})
 if(!ok&&!offered76("call"))break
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
// A separate, in-memory, player-only export for an optional browser import. Never load it in this world.
const {SaveBook,decodeSave}=await mod("core/save")
const copyBook=new SaveBook(new Memory())
assert(copyBook.writable&&copyBook.data.position===null)
copyBook.data.position=world.locate(game.p,0)
copyBook.data.prefs.quality=2;copyBook.data.prefs.adaptive=false
const content=await copyBook.export()
assert.deepEqual(await decodeSave(content),copyBook.data)
write(local("platform.local.json"),content,{mode:0o600,flag:"wx"})
flush("platform-summary.json",{scope:"new v2 test progress, original player's station foot only, no train fields",sha:sha(content),layer:copyBook.data.position.layer,position:game.p.toArray()})
