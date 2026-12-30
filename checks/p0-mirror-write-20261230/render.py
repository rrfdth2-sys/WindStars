"""One small Linux CPU-only grass layer check. No browser, device or original profile."""
from pathlib import Path
import hashlib,json,sys,subprocess,os
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
src,prior,records,work,out=[Path(k).resolve()for k in sys.argv[1:6]]
def sha(k):return hashlib.sha256(k.read_bytes()).hexdigest()
candidate=work/'r1B'
pose=records/'poses-private.json'
cameras=candidate/'camera-private.json'
assert sha(cameras)=='e0f31be143a0b5cca6d75a3f597927f1dd3e3fc366bdaee44037d43e0cd2de9d'
assert sha(pose)=='06192abebc751c8b29737277c0f30e082da6a8fb452fb4b05f95fb9ed554d163'
assert sha(prior/'pixels.py')=='bb7d5ea867d96f71bbf23c5ec69deb8815567004d3095dcbf1ebbb012186476f'
assert sha(prior/'pixels.json')=='8ad0bb84362cdae0dc9a08b809a9446b546102c76fc7e31a5886f1221cfc7b9a'
assert json.loads((candidate/'raw.json').read_bytes())['mode']=='B'
out.mkdir()
(out/'node_modules').symlink_to(src/'node_modules')
(out/'pixels').mkdir()
(out/'bindings.ts').write_bytes((candidate/'bindings.ts').read_bytes())
prefix=(candidate/'host.mjs').read_text().split('const baseline=JSON.parse(read(')[0]
assert 'VITE_WS_PRIVATE_K_POINT' in prefix and 'VITE_WS_PRIVATE_K_ROOTS' not in prefix
(out/'host.mjs').write_text(prefix+(here/'render.mjs').read_text())
env=dict(HOME=str(out),LANG='C.UTF-8',PATH=os.environ['PATH'],GOMAXPROCS='1',UV_THREADPOOL_SIZE='1',RAYON_NUM_THREADS='1',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1',NODE_ENV='production')
subprocess.run(['node','--v8-pool-size=1',out/'host.mjs',out,cameras,pose,candidate/'src/nature.ts'],check=True,cwd=src,env=env)
data=subprocess.check_output([sys.executable,'-B',prior/'pixels.py',records,out],env=env)
assert json.loads(data)==json.loads((prior/'pixels.json').read_bytes())
(out/'pixels.json').write_bytes(data)
print('Rendered and verified independent candidate grass pixels.')
