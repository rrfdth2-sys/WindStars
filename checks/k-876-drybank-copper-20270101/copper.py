"""Run only the Moon Vein adit walking loop, using the verified DryBank CPU host and a new temporary store."""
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
def copper_driver(adapter,target):
 # Change only QA inputs, notice capture and the expected layer on a legitimate restart.
 stage=assemble(adapter,target)
 stage=native.swap(stage,(ref/'letter.js').read_text(),(here/'copper.js').read_text())
 stage=native.swap(stage,'Adventure(scene,phys,zone,()=>{})','Adventure(scene,phys,zone,t=>notes.push(t))')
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
 native.player=copper_driver
 # Bound only the host process wall time for a continuous walk in both directions.
 import subprocess,types
 class RouteProcess(subprocess.Popen):
  def wait(self,timeout=None):
   return super().wait(timeout=300 if timeout==153 else timeout)
 native.subprocess=types.SimpleNamespace(Popen=RouteProcess,run=subprocess.run,check_output=subprocess.check_output)
 native.main()
 i=read(out/'identity.json')
 # native.py first pins the inherited harness. Store the actual replacement inputs separately.
 i.update(testDriver=digest(here/'copper.js'),assembler=digest(Path(__file__)),inputScope='Adit to dry lake shore and back. No underwater passage or Moon Gate route.')
 (out/'identity.json').write_bytes(pretty(i))
