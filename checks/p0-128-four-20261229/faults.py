"""Run physical faults in a separate instrumented process. The game receives only its own query results."""
from pathlib import Path
from build import digest,inventory,read,sha
from native import replace
import json,sys,os,subprocess
assert __debug__
def check(src,web,run,tide,seed,out):
 where=Path(__file__).resolve().parent
 coach=src/'coach'
 assert digest(inventory(coach))==read(web/'proof.json')['source']
 assert read(run/'samples.json')['n']==576 and not out.exists()
 assert sha(tide.read_bytes())=='490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6'
 assert sha(seed.read_bytes())=='c64ae69d60628d943c991247f6f513e050419756c9abcebb6309933e3f856ed0'
 body=(run/'host.mjs').read_text()
 assert body.endswith((where/'course.mjs').read_text())
 body=replace(body,'phys=new Physics();','phys=new Physics();const early=phys.world.colliders.raw.coSetTranslation;')
 body=replace(body,'const perf=measureNative(phys.world)','''const plug=phys.world.createCollider(R.ColliderDesc.cuboid(.08,.08,.08).setTranslation(500,-190,500))
    phys.world.updateSceneQueries()
    const perf=measureNative(phys.world)''')
 body=replace(body,'{...context,membership,','{...context,early,plug,membership,')
 body=replace(body,'async({mod,membership,','async({mod,R,early,plug,membership,')
 body=body[:body.index(" if(which==='walk'||which==='probe')")]+(where/'faults.mjs').read_text()+body[body.rindex('\n}\nawait withHost'):]
 out.mkdir();(out/'node_modules').symlink_to(coach/'node_modules');(out/'host.mjs').write_text(body)
 env=dict(HOME=str(out),PATH=os.environ['PATH'],LANG='C.UTF-8',NODE_ENV='production',GOMAXPROCS='1',UV_THREADPOOL_SIZE='1',RAYON_NUM_THREADS='1',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1')
 with (out/'native.log').open('w')as log:
  x=subprocess.run(['node','--v8-pool-size=1',out/'host.mjs',out,'tide',tide,seed],cwd=coach,env=env,stdout=log,stderr=subprocess.STDOUT)
 if x.returncode:
  print('\n'.join(t[:200]for t in (out/'native.log').read_text().splitlines()[-16:]));raise SystemExit(x.returncode)
 print(read(out/'negative.json'))
if __name__=='__main__':check(*[Path(s).resolve()for s in sys.argv[1:]])
