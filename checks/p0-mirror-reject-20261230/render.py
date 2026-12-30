"""Require exact geometry inputs before a single short headless pbuffer comparison."""
import hashlib,sys,json,os,subprocess,shutil
from pathlib import Path
assert __debug__
os.umask(0o077)
root,work,old,prior=map(lambda p:Path(p).resolve(),sys.argv[1:])
here=Path(__file__).resolve().parent
d=work/'visual';g=work/'guard'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(g/'guard.json')=='d87774a7cd5c8a15d7165515134ec867056c63bbdcd4c99d07d28e278f91a3bd'
assert sha(old/'camera-private.json')=='e0f31be143a0b5cca6d75a3f597927f1dd3e3fc366bdaee44037d43e0cd2de9d'
assert sha(old/'poses-private.json')=='06192abebc751c8b29737277c0f30e082da6a8fb452fb4b05f95fb9ed554d163'
assert sha(prior/'pixels.py')=='bb7d5ea867d96f71bbf23c5ec69deb8815567004d3095dcbf1ebbb012186476f'
assert sha(prior/'pixels.json')=='8ad0bb84362cdae0dc9a08b809a9446b546102c76fc7e31a5886f1221cfc7b9a'
d.mkdir();(d/'pixels').mkdir();(d/'src').mkdir()
(d/'node_modules').symlink_to(root/'node_modules',target_is_directory=True)
for k in ['bindings.ts','private.json','src/nature.ts']:shutil.copyfile(g/k,d/k)
prefix=(g/'guard.mjs').read_text().split('// Independent correctness-only probes.')[0]
assert 'VITE_WS_PRIVATE_K_REJECT' in prefix and 'VITE_WS_PRIVATE_K_POINT'not in prefix
(d/'visual.mjs').write_text(prefix+(here/'visual.mjs').read_text())
env=dict(HOME=str(d),LANG='C.UTF-8',PATH=os.environ['PATH'],GOMAXPROCS='1',UV_THREADPOOL_SIZE='1',RAYON_NUM_THREADS='1',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1',NODE_ENV='production')
subprocess.run(['node','--v8-pool-size=1',d/'visual.mjs',d,old],cwd=root,env=env,check=True,timeout=90)
q=subprocess.check_output([sys.executable,'-B',prior/'pixels.py',old,d],env=env,timeout=60)
(d/'pixels.json').write_bytes(q)
assert json.loads(q)==json.loads((prior/'pixels.json').read_bytes())
print('PASS',len(list((d/'pixels').iterdir())),'unique buffers and 12 offscreen poses',sha(d/'pixels.json'))
