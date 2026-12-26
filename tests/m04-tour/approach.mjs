// From the untouched R8 start, through two dry mine landmarks to the original Tide Hall berth.
import assert from "node:assert/strict"
import {writeFileSync} from "node:fs"
import {scenario,walk} from "./scenario.mjs"
import {legacyRestore} from "./legacy.mjs"

const [root,atlas,out,existingV2]=process.argv.slice(2)
assert(root&&atlas&&out,"RECOVERY RAIL_DATA NEW_RESULT [READ_ONLY_V2_EXPORT]")
const legs=[20,[-14,110],[-23,101],[-29,81],[-81,29],[-111,-1],[-113,-27],[-113,-50],[-113,-71],[-113,-85],[-113.8,-93.2],[-109.4,-93.3],15,[-105,-92],[-100,-91],[-92,-91],[-92,-96],[-92,-100.2],12,[-92,-104.8],[-92,-113],[-106,-113],[-106,-120],[-106,-156],[-106,-160],[-106,-190],[-106,-200],[-101,-200],[-97,-201],12,[-94.78,-198.24],[-93.94,-198.24],[-91.8,-198.24],[-90.02,-198.24],20]
await scenario(root,atlas,async s=>{
  const {game,pos,r,phys,canvas,mod,world,book}=s
  assert(Math.hypot(game.p.x,game.p.z-115)<.001&&!book.data.position)
  const origin=pos(),route=walk(s,legs)
  r.updateUI()
  const legacy=await legacyRestore(s,existingV2)
  const {copyPrefix}=await mod("core/u01-v2-copy"),{SLOT}=await mod("core/save")
  assert(phys.grounded&&!game.air&&!r.busy()&&!game.fly&&!game.climb&&!game.swim)
  assert(!r.yardTransferSaveTarget?.()&&phys.canStand(game.p))
  assert.equal(route.wet,0);assert.equal(pos().min,100)
  for(const index of [12,18]){
    assert.equal(route.records[index].layer,"L-1")
    assert(route.records[index].ground)
  }
  assert.equal(canvas.dataset.m02Station,"m02.tide-ledge.b")
  assert.equal(canvas.dataset.m02CanBoard,"true")
  book.data.position=world.locate(game.p,0)
  assert(book.persist())
  // Only the new character's candidate copy is written. No imported player payload.
  const saved=Object.fromEntries([...localStorage.data].filter(([k])=>k.startsWith(copyPrefix)))
  assert.deepEqual(JSON.parse(saved[copyPrefix+SLOT]),book.data)
  const c=canvas.forgeColdReadOnly()
  assert(c.buffersEnabled)
  const result={origin,route,legacy,end:pos(),timing:s.timing(),retained:c.retained,active:c.activeForge,
    buffers:c.buffersEnabled,reason:c.hotReason,savedKeys:Object.keys(saved).length}
  writeFileSync(out+".slot.local.json",JSON.stringify(saved),{flag:"wx",mode:0o600})
  writeFileSync(out,JSON.stringify(result,null,2)+"\n",{flag:"wx"})
  console.log("PASS",result.end)
})
