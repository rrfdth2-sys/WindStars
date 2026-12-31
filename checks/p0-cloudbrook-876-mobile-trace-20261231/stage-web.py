"""Apply the mobile-only observer diff in a fresh directory, preserving the locked 876 builder and game."""
from prepare import emit,apply,snap,sha
from pathlib import Path
import os,subprocess,json,sys
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
trace,kit,job,out=map(lambda v:Path(v).resolve(),sys.argv[1:5])
mode=sys.argv[5]
assert mode in ('native','build')
pins={'build.py':'306c1620c8fd696c049670aa51ffa0555d0c8efc8522661a30ac91a588f008be',
'frame-core.mjs':'1715a10778689614e30214e69f8d456f91acd61306549d6fc0ae6e198444a79a',
'overlay.mjs':'99938ca04e0907f23103cdede68d8c7bad8ec2b7267b322bd7cb06051134ba8a'}
base={k:(trace/k).read_bytes()for k in pins}
assert {k:sha(v)for k,v in base.items()}==pins
assert sha((job/'brook/coach/src/perf-travel.ts').read_bytes())=='fd99de5f0670c0cf439074a00d2404fdbf644d1a1c59e66e95b17bca17a18d92'
assert sha((job/'brook/coach/src/core/files.ts').read_bytes())=='f4b2591b3b490e12f8a126d6cf8ba20e2638daa2274cacd5b6c7cb8936bc30c8'
assert sha((job/'brook/coach/src/core/m02-save-scope.ts').read_bytes())=='4a56a093bff470525b0577de36cd799d0e1598c1d78fc8bb05d04d6cb5cfffc9'
plug=out/'overlay'
delta=(here/'recorder.patch').read_bytes()
if not out.exists():
 out.mkdir()
 for k,v in base.items():emit(plug/k,v)
 apply(plug,delta,'--check');apply(plug,delta);modified=snap(plug)
 assert set(modified)==set(base)
 apply(plug,delta,'--check',ok=False)
 apply(plug,delta,'-R');assert snap(plug)==base
 apply(plug,delta);assert snap(plug)==modified
 emit(plug/'android-port.mjs',(here/'android-port.mjs').read_bytes())
 for f in plug.glob('*.mjs'):subprocess.run(['node','--check',f],check=True)
 checkout=dict(prior=pins,patch=sha(delta),reverseExact=True,reapplyExact=True,duplicateRejected=True,modified={k:sha(v)for k,v in snap(plug).items()})
 emit(out/'overlay.json',(json.dumps(checkout,indent=1)+'\n').encode())
proof=json.loads((out/'overlay.json').read_bytes())
assert proof['patch']==sha(delta) and proof['modified']=={k:sha(v)for k,v in snap(plug).items()}
assert (here/'android-port.mjs').read_bytes()==(plug/'android-port.mjs').read_bytes()
subprocess.run([sys.executable,'-B',plug/'build.py',kit,job,out,mode],check=True)
st=out/mode
web=st/'web'
files=snap(web)
if mode=='build':files.update(snap(job/'public'))
assert len(files)==101 and len(snap(job/'public'))==70 and snap(job/'public').items()<=files.items()
scripts=b'\n'.join(v for k,v in files.items() if k.endswith('.js'))
for marker in (b'windstars.cloudbrook876.trace1.',b'windstars-frame-v1',b'C876-A01',b'windstars.cloudbrook.frame.v1',b'ws-frame-land',b'.cloudbrook876-trace1',b'windstars.cloudbrook876.trace1.m02-unified-yard.park.v1'):
 assert marker in scripts,marker
for marker in (b'windstars.mirror-perf.127k.',b'ws-frame-receipt',b'.mirror-perf-127k',b'WindStars-Frame-'):
 assert marker not in scripts,marker
if mode=='build':
 assert not any(k in scripts for k in (b'armLanding:',b'CPUOnly',b'__snap=',b'__boot='))
flags=json.loads((st/'observed.json').read_bytes())['effective']
assert flags['VITE_WS_PRIVATE_FULL_PERF']==flags['VITE_WS_PRIVATE_P0_BENCH55']=='1'
print('No Android assembly. All game inputs unchanged.')
