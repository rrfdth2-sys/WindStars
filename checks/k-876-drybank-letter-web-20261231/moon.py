"""Run only the separate Moon Gate scene, using the verified DryBank CPU host and a new temporary store."""
from lineage import *
check_source()
sys.path.insert(0,str(ref))
import native
assemble=native.player
def gate_driver(adapter,target):
 # Replace the QA input sequence only. The Adventure constructor in the CPU harness receives a notice sink.
 stage=assemble(adapter,target)
 stage=native.swap(stage,(ref/'letter.js').read_text(),(here/'gate.js').read_text())
 stage=native.swap(stage,'Adventure(scene,phys,zone,()=>{})','Adventure(scene,phys,zone,t=>notes.push(t))')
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
 native.player=gate_driver
 native.main()
 i=read(out/'identity.json')
 # native.py first pins the inherited harness. Store the actual replacement inputs separately.
 i.update(testDriver=digest(here/'gate.js'),assembler=digest(Path(__file__)),inputScope='Moon gate only. No letter.js route is executed.')
 (out/'identity.json').write_bytes(pretty(i))
