// From the untouched R8 start, through two dry mine landmarks to the original Tide Hall berth.
import assert from "node:assert/strict"
import {writeFileSync} from "node:fs"
import {scenario,walk} from "./scenario.mjs"
import {legacyRestore} from "./legacy.mjs"

const [root,atlas,out,existingV2]=process.argv.slice(2)
assert(root&&atlas&&out,"RECOVERY RAIL_DATA NEW_RESULT [READ_ONLY_V2_EXPORT]")
await scenario(root,atlas,async s=>{
  const {game,pos,r,phys,canvas,mod,world,book}=s
  assert(Math.hypot(game.p.x,game.p.z-115)<.001&&!book.data.position)
  const {mines,mineStops}=await mod("preview/m04-tour/paths")
  const legs=[20],stops=[]
  for(let i=1;i<mines.length;i++){
    legs.push(mines[i])
    if(i===mineStops.atrium||i===mineStops.copper){
      stops.push(legs.length)
      legs.push(i===mineStops.atrium?15:12)
    }
    if(i===mines.length-5)legs.push(12)
  }
  legs.push(20)
  const origin=pos(),route=walk(s,legs)
  r.updateUI()
  const legacy=await legacyRestore(s,existingV2)
  const {copyPrefix}=await mod("core/u01-v2-copy"),{SLOT}=await mod("core/save")
  assert(phys.grounded&&!game.air&&!r.busy()&&!game.fly&&!game.climb&&!game.swim)
  assert(!r.yardTransferSaveTarget?.()&&phys.canStand(game.p))
  assert.equal(route.wet,0);assert.equal(pos().min,100)
  for(const index of stops){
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
