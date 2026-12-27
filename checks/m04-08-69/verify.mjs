// Offline consistency checks for the published receipts. Does not run the game.
import assert from "node:assert/strict"
import {readFileSync as read} from "node:fs"
const json=k=>JSON.parse(read(new URL(k+".json",import.meta.url)))
const b=json("build"),a=json("approach"),w=json("web"),r=json("rail"),obs=json("observations"),c=obs.cruise,restored=json("recovery")
const home="m02.tide-ledge.b",north="m02.silver-ridge.b",owner="m02.ridge-tide"
const ok=(v,msg)=>assert(v,msg)
const near=(x,y,limit=.0001)=>ok(Math.abs(x-y)<=limit,JSON.stringify({x,y,limit}))
const noGap=(p,t)=>{
 assert.deepEqual(p.before,[21792,1414]);assert.deepEqual(p.after,p.before)
 ok(p.checked===t&&p.solves===t&&p.final.steps-p.baseSteps===t)
 ok(p.walking+(p.riding||0)===t&&p.final.retirement&&p.final.total===7784)
 ok(p.ownerCount===3&&p.authority==="native-services-only")
 ok(p.guard.vehicles===5&&p.guard.lifts===2&&p.guard.owned===7784)
 assert.deepEqual(p.final.buffers,[true,true])
 if(p.guard.fallbacks||p.final.fallback||p.firstFallback)console.warn("Full protection observed",p.firstFallback,p.guard)
}
assert.equal(b.base.sha256,"87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f")
assert.equal(b.opened.sha256,"872ac9a6f674ede6d4a0dbf9df14c9da617b7f4415439b639f444b77087e7a83")
assert.equal(b.original.sha256,"809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a")
assert.equal(b.web.sha256,"c31c63591750b8ad8c40ad9c1b1fa4aa50005fad67406600d59c72d14632e55b")
ok(b.base.count===849&&b.opened.count===852&&b.flags===34&&b.fixed===70&&b.diff.length===7)
ok(b.diff.every(k=>k.startsWith("src/preview/")||k.startsWith("tools/m04-")))
for(const k of ["operator","landing","legacy"])assert.equal(b.files[k],b.changed[k])
for(const t of [b.clean,b.tour]){
 ok(!t.chunks["目标车速"].length&&!t.chunks.m02SpeedPanel.length)
 ok(t.chunks["编辑巡航"].length&&t.chunks["手动停靠"].length)
}
ok(a.status==="PASS"&&a.end.station===home&&a.end.layer==="L-2"&&a.end.min===100&&a.end.ground)
ok(a.compatibility.preservedKeys===6&&!a.compatibility.reloadWrites&&a.compatibility.checkedExport)
assert.deepEqual(a.route.points.at(-1).slice(2,5),a.end.p)
noGap(a.p0,a.end.tick)
const web=w.changes.map(row=>({...w.shared,...row}))
ok(w.status==="PASS"&&w.fresh&&!w.errors.length&&w.manifest===b.web.sha256&&w.nativeTick===a.end.tick)
ok(web.every((q,i)=>q.steps>(web[i-1]?.steps??0)&&q.owner===owner&&q.vehicle===r.short.id&&q.closed===r.short.closedPort&&
  q.quality===2&&!q.adaptive&&q.offline&&!q.lost&&!q.slider&&!q.blocker&&q.hp===100&&q.capsule!==q.busy&&
  q.buffers.every(Boolean)&&q.owned===7784&&q.vehicles===5&&q.lifts===2&&q.noPublic&&!q.routable&&!q.fullResets))
const q=Object.fromEntries(web.map(e=>[e.name,e]))
near(w.restoreErrorM,Math.hypot(...q.restored.p.map((x,i)=>x-a.end.p[i])),1e-8)
ok(q.restored.ground&&q.restored.board&&q.boarded.revision===1&&q["signal-moving"].speed>0)
ok(q["signal-stopped"].s===r.short.signal&&q["brake-after-release"].brake==="brake")
ok(q["off-platform-refusal"].text.includes("站台")&&q["off-platform-refusal"].busy&&q["off-platform-refusal"].revision===1)
for(const side of ["west","main"]){
 const state=q["locked-"+side].sw
 ok(state.real.proved&&!state.real.moving&&state.real.locked===side&&state.selected===side&&!state.denied)
}
ok(q["return-moving"].speed<0&&q.alighted.ground&&q.alighted.board&&q.alighted.revision===2&&q.alighted.station===home)
ok(q.restored.car===q.alighted.car&&q.restored.car===r.events[0].car)
const trusted=w.inputs.filter(x=>x[0]==="tap"?x[3]&&x[4]==="touch":x[2]).map(x=>x.slice(0,2).join("."))
assert.deepEqual(trusted,["tap.board","keydown.KeyW","keyup.KeyW","keydown.KeyF","keyup.KeyF","tap.west","tap.main","keydown.KeyS","keyup.KeyS","tap.exit"])
console.log("PASS",a.end.m,"m to Tide,",q.alighted.steps,"production Web solves")
ok(restored.status==="PASS"&&restored.original===b.base.sha256&&restored.candidate===b.opened.sha256)
ok(restored.originalWeb===b.original.sha256&&restored.webItems===100&&restored.resources.length===5)
const log=obs.rail.lines.map(row=>row.split(" "))
for(const [i,t] of log.entries()){
 const [label,k,world,steps,active,busy,s,phase]=t
 ok(label==="steps"&&+k===(i+1)*500&&world===k&&steps===k&&+active===106&&busy==="true"&&phase==="ride")
 if(i>0)ok(+s>=+log[i-1][6])
 if(+k>2210&&+k<5291)near(+s,r.short.deck)
}
ok(+log.at(-1)[1]===obs.rail.lastConfirmedStep&&obs.rail.status==="INTERRUPTED")
console.log("Observed console checkpoint",log.at(-1)[1],log.at(-1)[6],"m. No inference after this point.")
const ev=Object.fromEntries(c.events.map(([name,tick,s,v,trip])=>[name,{tick,s,v,trip}]))
ok(!c.rawRetained&&c.status==="PASS"&&c.exitCode===0&&c.stage==="home-foot"&&c.run.available.length===4&&c.run.loopDisabled)
noGap(c.audit,c.timing.steps)
ok(c.approach.tick+c.run.steps===c.timing.steps&&c.approach.ground)
ok(ev["auto-depart"].trip==="run"&&ev["auto-depart"].v>0)
ok(ev.held.trip==="pause"&&ev.held.v===0&&ev["held-one-second"].s===ev.held.s&&ev["held-one-second"].tick-ev.held.tick===60)
ok(c.resumed.mode==="AUTO"&&c.resumed.target===c.run.turn&&ev.resumed.v>0&&ev.resumed.s>ev.held.s)
ok(ev["north-stop"].v===0&&ev["north-stop"].s>ev.resumed.s&&ev["auto-reverse"].v<0)
ok(c.returning.mode==="AUTO"&&c.returning.target===c.run.first&&c.returning.tick===ev["auto-reverse"].tick)
const back=c.foot
ok(back.station===c.run.first&&back.v===0&&back.trip==="off"&&back.serial===2&&back.capsule&&back.ground)
near(back.s,ev["at-platform"].s,.04)
near(c.run.terminalDelta,Math.hypot(...c.seatedCart.split(",").map((x,i)=>x-back.cart.split(",")[i])),1e-8)
console.log("Consistent cruise excerpts",c.run.steps,"cruise and transfer solves, terminal offset",c.run.terminalDelta,"m")
const trips=Object.fromEntries(r.events.map(e=>[e.event,e]))
ok(r.events.every((e,i)=>e.tick>(r.events[i-1]?.tick??0)&&e.health===100&&e.capsule===(e.phase==="walk")&&
  (e.phase!=="ride"||e.vehicle===owner+".loaded")))
ok(r.short.noPublicRouting&&!r.short.oldTideWestInService&&r.short.closedPort==="m02.ridge-link.run.end")
ok(r.stats.up>=3000&&r.stats.up+r.stats.down===r.stats.pausedS&&!r.stats.pinMotion&&!r.stats.openMotion&&!r.stats.missingRider)
ok(trips["lock-west"].sw.authorized&&trips["lock-west"].sw.real.locked==="west")
ok(trips["clear-high"].speed>0&&trips.braked.speed===0&&trips.braked.brake==="brake"&&!trips.braked.at&&trips.braked.phase==="ride")
for(const [side,index] of [["high",1],["low",0]]){
 const dock=trips["dock-"+side]
 if(!dock)continue
 const move=trips["motion-"+side].deck
 ok(move.rider&&move.phase==="transfer"&&!move.permit&&move.pins.every(x=>!x)&&move.gate.every(x=>!x))
 ok(dock.deck.rider&&dock.deck.permit&&dock.deck.align[index]&&dock.deck.pins[index]&&dock.deck.gate[index]&&!dock.deck.movingWithPin)
 near(dock.deck.y,index*r.short.rise);near(dock.sM,r.short.deck)
}
if(trips["board-"+north]){
 const stop=trips["north-stop"],foot=trips["foot-"+north],again=trips["board-"+north]
 ok(stop.at===north&&stop.speed===0&&foot.capsule&&foot.standing&&foot.observer==="walking")
 ok(trips["platform-"+north].observer==="back"&&again.observer==="returned"&&again.car===stop.car&&again.revision===3)
 console.log("PASS north stop, walk and reboard",again.tick,again.car)
}
if(r.status==="PASS"){
 noGap(r.p0,r.railEnd.tick)
 ok(r.stats.down>=3000&&trips["dock-low"]&&r.stats.minimum<0)
 ok(r.ramp.status==="PASS"&&!r.ramp.invalid&&r.ramp.sameCar&&r.ramp.canBoard&&r.ramp.points.length===21)
 const brake=trips["reverse-signal"].rev
 ok(brake.brake==="brake"&&brake.v===0&&brake.observations===1);near(brake.s,r.short.reverseSignal)
 ok(trips["lock-main"].sw.real.locked==="main"&&r.railEnd.station===home&&r.railEnd.ground&&r.journal.leg==="return")
 ok(r.events.at(-1).revision===4&&r.events.at(-1).car===r.events[0].car)
 console.log("PASS Tide round trip",r.railEnd.tick,r.ramp.distance)
}else{
 assert.equal(r.status,"PARTIAL")
 console.warn("PARTIAL Tide through",r.last,"pending",r.next)
 if(process.argv.includes("--require-return"))process.exitCode=2
}
