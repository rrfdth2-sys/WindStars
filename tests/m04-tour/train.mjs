// Use only the local fresh-character checkpoint emitted by approach.mjs.
import assert from "node:assert/strict"
import {writeFileSync} from "node:fs"
import {json,digest} from "../../tools/m04-a/pins.mjs"
import {scenario} from "./scenario.mjs"
import {operator} from "./operator.mjs"
import {walkLanding} from "./landing.mjs"
import {bindTour} from "./journal.mjs"
import {backToCamp} from "./back.mjs"
const [root,atlas,base,out]=process.argv.slice(2)
assert(root&&atlas&&base&&out,"RECOVERY RAIL_DATA TIDE_RESULT NEW_RESULT")
const old=json(base),seed=json(base+".slot.local.json")
assert(old.end.station==="m02.tide-ledge.b"&&old.end.min===100)
assert(Object.keys(seed).length===old.savedKeys)
await scenario(root,atlas,async s=>{
  const {r,game,phys,mod,canvas,pos,d}=s
  const {dye}=await mod("preview/m04-tour/paths")
  const events=[],cues=[]
  for(let i=0;i<18;i++)s.step()
  r.updateUI()
  const ready=pos()
  assert(ready.ground&&phys.canStand(game.p)&&canvas.dataset.m02CanBoard==="true")
  assert(Math.hypot(...ready.p.map((v,i)=>v-old.end.p[i]))<.25)
  const ui=await bindTour(s,msg=>cues.push(msg))
  assert.equal(ui.select("04").leg,"up")
  const op=operator(s,e=>{events.push(e);console.log(e.event,e.tick,e.sM)})
  op.ascend()
  assert.equal(d.visit.snapshot().phase,"walking")
  assert.equal(s.guide.snapshot().leg,"dye")
  const ramp=walkLanding(s,dye,(v,trace)=>{v.traceSHA256=digest(trace)})
  op.descend()
  assert.equal(s.guide.snapshot().leg,"return")
  const car=events.find(e=>e.event==="platform-m02.tide-ledge.b").car
  assert.equal(events.at(-1).car,car)
  const railEnd=pos(),railTiming=s.timing()
  const home=await backToCamp(s,ui,q=>console.log("home",q.n,q.p))
  const journal=s.guide.snapshot()
  assert.deepEqual(journal.visited,["岩台晒染坡","巡矿环线","折光大矿厅"])
  assert.equal(pos().min,100)
  // Emit only a private checkpoint made by the fresh-character native walk.
  assert(phys.grounded&&!game.air&&!r.busy()&&!game.fly&&!game.climb&&!game.swim)
  assert(phys.canStand(game.p)&&!r.yardTransferSaveTarget?.())
  const {copyPrefix}=await mod("core/u01-v2-copy"),{SLOT}=await mod("core/save")
  s.book.data.position=s.world.locate(game.p,0)
  assert(s.book.persist())
  const copy=Object.fromEntries([...localStorage.data].filter(([k])=>k.startsWith(copyPrefix)))
  assert.deepEqual(JSON.parse(copy[copyPrefix+SLOT]),s.book.data)
  writeFileSync(out+".home.local.json",JSON.stringify(copy),{flag:"wx",mode:0o600})
  const result={ready,events,ramp,railEnd,railTiming,home,journal,cues,timing:s.timing()}
  writeFileSync(out,JSON.stringify(result,null,2)+"\n",{flag:"wx"})
  console.log("PASS",railEnd,home.end,journal)
},storage=>{
  for(const [key,value] of Object.entries(seed)){
    assert(key.startsWith("windstars.u01-g-m02-unified-copy-v2."))
    storage.setItem(key,value)
  }
})
