"""Run only the Night Mirror Lake to Star Spring swim, using the verified DryBank CPU host and a new temporary store."""
from pathlib import Path
import sys,hashlib
here=Path(__file__).resolve().parent
orig=here.parent/'k-876-drybank-letter-web-20261231'
assert hashlib.sha256((orig/'lineage.py').read_bytes()).hexdigest()=='bb67fe2aff6ef43e4addacfdd4ada3a5816468715874b038a406a6b3ea470485'
sys.path.insert(0,str(orig))
from lineage import *
here=Path(__file__).resolve().parent
check_source()
sys.path.insert(0,str(ref))
import native
assemble=native.player
def water_driver(adapter,target):
 # Change only QA inputs, notice capture and the expected layer on a legitimate restart.
 stage=assemble(adapter,target)
 stage=native.swap(stage,(ref/'letter.js').read_text(),(here/'water.js').read_text())
 stage=native.swap(stage,'Adventure(scene,phys,zone,()=>{})','Adventure(scene,phys,zone,t=>notes.push(t))')
 stage=native.swap(stage,"assert.equal(world.layer(game.p),'L0')","assert.equal(world.layer(game.p),fresh?'L0':'L-2')")
 # armSealedCells sweeps around the actual body before accounting for later wakes.
 # Read the boot balance once before the first simulation tick. Keep the 106 check for the meadow.
 stage=native.swap(stage,' const common72=()=>{',""" const bootCells=canvas.__p0SealedRead()
 const startBalance=bootCells.active-bootCells.wokenHandles+bootCells.retiredHandles
 append(local('orders.jsonl'),JSON.stringify({name:'registered',n:0,p:game.p.toArray(),
  active:bootCells.active,wake:bootCells.wokenHandles,retire:bootCells.retiredHandles,
  startBalance,total:bootCells.total,pinned:bootCells.pinned,buffers:bootCells.buffers,
  fallback:bootCells.fallback,steps:bootCells.steps})+'\\n',{flush:true})
 assert(bootCells.steps===0&&bootCells.total===7784&&!bootCells.fallback&&bootCells.buffers.length===2&&bootCells.buffers.every(Boolean))
 assert(fresh?startBalance===106:startBalance>=106&&startBalance<7784)
 const common72=()=>{""")
 stage=native.swap(stage,'a.active===106+a.wokenHandles-a.retiredHandles','a.active===startBalance+a.wokenHandles-a.retiredHandles')
 assert 'zone.unlock()' in stage and stage.count('zone.unlock()')==1
 assert 'if(tour&&book.data.visits.includes("windstars.base.moon.open"))zone.unlock();' in stage
 for expr in ('game.warp(','game.p.set(','game.p.copy(','setTranslation(','setVelocity(','setEnabled(','setNextKinematic',
       'isTrusted:true','localStorage.setItem(','book.data.visits.push','book.data.quests.push','book.data.items.push',
       'world.collect(','world.restore(','io.save()','game.press(','game.interact(','zone.opened='):
  assert expr not in stage,expr
 return stage
if __name__=='__main__':
 assert len(sys.argv)==3
 out=Path(sys.argv[-1]);assert not out.exists()
 native.player=water_driver
 native.main()
 i=read(out/'identity.json')
 # native.py first pins the inherited harness. Store the actual replacement inputs separately.
 i.update(testDriver=digest(here/'water.js'),assembler=digest(Path(__file__)),inputScope='Night Mirror Lake round trip only. No letter or gate route is executed.')
 (out/'identity.json').write_bytes(pretty(i))
