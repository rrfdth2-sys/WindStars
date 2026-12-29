"""Count native enable calls during the first 72 steps of the short summons. Diagnostic only."""
from pathlib import Path
from build import digest,inventory,manifest,read,sha
from native import replace
import json,sys,os,subprocess
assert __debug__
def check(src,web,run,tide,seed,out):
 where=Path(__file__).resolve().parent
 coach=src/'coach'
 proof=read(web/'proof.json')
 assert digest(inventory(coach))==proof['source'] and manifest(inventory(web/'runner/web'))==proof['manifest']
 assert read(run/'samples.json')['n']==576 and not out.exists()
 assert sha(tide.read_bytes())=='490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6'
 assert sha(seed.read_bytes())=='c64ae69d60628d943c991247f6f513e050419756c9abcebb6309933e3f856ed0'
 body=(run/'host.mjs').read_text()
 assert body.endswith((where/'course.mjs').read_text())
 body=replace(body,'function measureNative(w){',(where/'switch-count.mjs').read_text()+'\nfunction measureNative(w){')
 body=replace(body,'    ;(await mod("world/sealed-cells")).armSealedCells(phys,canvas)','''    const count128=countWrites(phys.world,membership)
    ;(await mod("world/sealed-cells")).armSealedCells(phys,canvas)
    count128.ready()''')
 body=replace(body,'{...context,membership,perf','{...context,count128,membership,perf')
 body=replace(body,'course=async({mod,membership','course=async({mod,count128,membership')
 body=replace(body,'     tick(++n)','     count128.begin();tick(++n);count128.end()')
 body=body[:body.index("   phase='approach'")]+" }\n count128.restore()\n"+body[body.index(" const result={which,marks,actions"):]
 body=replace(body,'const result={which,marks,actions','const result={which,marks,actions,writes:count128.list')
 out.mkdir();(out/'node_modules').symlink_to(coach/'node_modules');(out/'host.mjs').write_text(body)
 env=dict(HOME=str(out),PATH=os.environ['PATH'],LANG='C.UTF-8',NODE_ENV='production',GOMAXPROCS='1',UV_THREADPOOL_SIZE='1',RAYON_NUM_THREADS='1',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1')
 with (out/'native.log').open('w')as log:
  x=subprocess.run(['node','--v8-pool-size=1',out/'host.mjs',out,'tide',tide,seed],cwd=coach,env=env,stdout=log,stderr=subprocess.STDOUT)
 if x.returncode:
  print('\n'.join(t[:200]for t in (out/'native.log').read_text().splitlines()[-16:]));raise SystemExit(x.returncode)
 trace=read(out/'samples.json');print(out.name,trace['n'],trace['writes'][47:51],flush=True)
 assert trace['n']==72 and len(trace['measurements'])==trace['n']
if __name__=='__main__':check(*[Path(s).resolve()for s in sys.argv[1:]])
