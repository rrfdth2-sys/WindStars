"""Build four short isolated windows. No play loop, scene replay, browser or network."""
import sys,hashlib,os,json,subprocess,shutil
from pathlib import Path
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
mobile,old,prior,raw,out=[Path(a).resolve() for a in sys.argv[1:6]]
root=mobile/'coach'
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def check(f,h):assert sha(f)==h,f.name
def verify():
 check(old/'SHA256SUMS','a8b786a773cd3b37f283aa1a60b75962f6db83e4ab3f093e2119f53472bab901')
 for line in (old/'SHA256SUMS').read_text().splitlines():
  h,p=line.split('  ')
  check(old/p,h)
 assert subprocess.check_output([sys.executable,'-B',old/'provenance.py',mobile,prior,raw])==(old/'provenance.json').read_bytes()
 guard=json.loads((old/'guard.json').read_bytes())
 assert guard['passed'] and (guard['direct'],guard['maskedFallback'],guard['comparisons'])==(70,70,140)
 check(prior/'thread.c','fe85fb10e22e1b240d909778c0b11a9677df8c29000dc3d1c1ea21ba58a71cf0')
 check(raw/'unit/keys-private.json','8a15e0d79a294d4d6f4b04e0abebbe1f711599f9296dc1c9c9cd787e85d1a496')
 check(raw/'unit/bindings.ts','f721ac4321c63559b5d3a0e50861a78ea1cfb2e9f5f8fd23452f5f8403661d97')
 check(raw/'unit/src/nature.ts','3412598b492b8588c24946b343554cb9034d1af32e7efbb8d210b91a2ce8fe4a')
 check(raw/'unit/host.mjs','82748cb6615b3bc6402bb31978263b16e99dd704fdd4882f97613b8fa4254521')
 check(here/'PROTOCOL.zh-CN.md','899a252fa1c19306d53b8846e4a34ae7e6efa10d4df605ad517b08cae2a806e5')
 assert os.sysconf('SC_CLK_TCK')==100
host=(raw/'unit/host.mjs').read_text()
suffix=(old/'unit.mjs').read_text()
assert host.endswith(suffix)
# Retain the original host up to, but never including, the 70-key loop.
head=host[:host.index('async function runUnits({mod})')]
assert head.count("const body=s.slice(s.indexOf('export function meadow('))")==1
assert 'withHost(' in head and 'await withHost(' not in head
head=head.replace("const body=s.slice(s.indexOf('export function meadow('))","const body=decorate(s.slice(s.indexOf('export function meadow(')),b)")
assert not any(x in head for x in ['privateKRoots','VITE_WS_PRIVATE_K_ROOTS','spare.has(','game.warp(','game.p.set('])
def run(name,order):
 d=out/name
 d.mkdir()
 (d/'node_modules').symlink_to(root/'node_modules')
 (d/'src').mkdir()
 for f in ('keys-private.json','bindings.ts','src/nature.ts'):
  shutil.copyfile(raw/'unit'/f,d/f)
 env=dict(HOME=str(d),LANG='C.UTF-8',PATH=os.environ['PATH'],GOMAXPROCS='1',UV_THREADPOOL_SIZE='1',RAYON_NUM_THREADS='1',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1',NODE_ENV='production')
 config=json.dumps([name,order])
 source=head+'\nconst [label,order]='+config+';\n'+(here/'window.mjs').read_text()
 (d/'host.mjs').write_text(source)
 for file,so in [(prior/'thread.c','clock.node'),(here/'meter.c','meter.node')]:
  subprocess.run(['gcc','-O2','-Wall','-Wextra','-Werror','-shared','-fPIC',file,'-o',d/so],cwd=d,env=env,check=True)
 subprocess.run(['node','--check',d/'host.mjs'],cwd=root,env=env,check=True)
 with (d/'events.log').open('x') as log:
  result=subprocess.run(['nice','-n','13','taskset','-c','1,2','node','--v8-pool-size=1','--expose-gc','--trace-gc-nvp','--trace-opt','--trace-deopt','--trace-osr',d/'host.mjs',d],env=env,cwd=root,stdout=log,stderr=subprocess.STDOUT)
 result.check_returncode()
 data=json.loads((d/'window.json').read_bytes())
 assert data['order']==order and data['label']==name and len(data['windows'])==len(order)
 print(name,order,'complete',flush=True)
if __name__=='__main__':
 verify()
 for args in [('P1','ABBAAB'),('P2','BAABBA'),('D1','ABBA'),('D2','BAAB')]:run(*args)
 verify()
 print('Inputs rechecked.',flush=True)
