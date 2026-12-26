import assert from "node:assert/strict"
import {walk} from "./scenario.mjs"

export async function backToCamp(s,ui,note){
  const {game,phys,pos,r,mod,canvas}=s,p=game.p
  const {walks,watch}=await mod("preview/m04-tour/paths")
  assert.equal(s.guide.snapshot().leg,"return")
  assert.equal(canvas.dataset.m02Station,"m02.tide-ledge.b")
  const start=pos(),rows=[]
  for(const [n,leg] of walks.return.entries()){
    const q=walk(s,[leg])
    const v=watch.return[n]
    if(v){
      ui.look(Math.atan2(v.look[0]-p.x,p.z-v.look[1]))
      for(let k=0;k<36;k++)s.step()
    }
    if(n===walks.return.length-1)for(let k=0;k<20;k++)s.step()
    const c=canvas.forgeColdReadOnly()
    const event={n,leg,...pos(),wet:q.wet,air:q.air,stand:phys.canStand(p),
      active:c.activeForge,cold:c.cold,buffers:c.buffersEnabled,trigger:c.hotReason}
    if(v)event.observed=s.guide.snapshot().visited.includes(v.stamp)
    rows.push(event)
    note(event)
    assert(!r.busy()&&!q.wet&&c.buffersEnabled)
    assert.equal(event.min,100)
  }
  assert(rows.filter(e=>e.observed&&e.ground&&e.stand).length===2)
  assert(phys.grounded&&phys.canStand(p)&&Math.hypot(p.x,p.z-115)<.26)
  assert.equal(s.guide.active(),false)
  return {start,end:pos(),rows}
}
