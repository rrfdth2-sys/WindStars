"""Trace only the unmodified arm. Keep sessions out of the timing table."""
import os,sys,subprocess,json
from pathlib import Path
from build import sha
assert __debug__
check=Path(__file__).resolve().parent
src,inputs,seed,run,out=[Path(x).resolve()for x in sys.argv[1:]]
assert not out.exists()
assert sha(inputs.read_bytes())=='490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6'
assert sha(seed.read_bytes())=='c64ae69d60628d943c991247f6f513e050419756c9abcebb6309933e3f856ed0'
body=(run/'host.mjs').read_text()
for a,b in [('function measureNative(w){',(check/'origins.mjs').read_text()+'\nfunction measureNative(w){\n observeCurrent(w)'),('function tick(n){','function tick(n){\n   sampleNo=n')]:
 assert body.count(a)==1;body=body.replace(a,b)
out.mkdir()
(out/'host.mjs').write_text(body);(out/'node_modules').symlink_to(src/'coach/node_modules')
env=dict(HOME=str(out),PATH=os.environ['PATH'],LANG='C.UTF-8',NODE_ENV='production',GOMAXPROCS='1',UV_THREADPOOL_SIZE='1',RAYON_NUM_THREADS='1',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1')
with (out/'trace.log').open('w')as log:
 subprocess.run(['node','--v8-pool-size=1',out/'host.mjs',out,'tide',inputs,seed],cwd=src/'coach',env=env,stdout=log,stderr=subprocess.STDOUT,check=True)
r=[json.loads((d/'samples.json').read_bytes())for d in [run,out]]
assert r[0]['course']==r[1]['course']and [q[10:]for q in r[0]['measurements']]==[q[10:]for q in r[1]['measurements']]
print(r[1]['course'])
