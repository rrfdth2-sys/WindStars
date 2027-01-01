"""Check the B2 standalone patch in a dedicated temporary copy. Never modify the parent driver."""
import sys,subprocess,json,hashlib,shutil
from pathlib import Path
if not __debug__:raise SystemExit('assertions required')
h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
base,dst=map(lambda p:Path(p).resolve(),sys.argv[1:])
here=Path(__file__).resolve().parent
assert h(base/'trip.mjs')=='9ddf0a04d507144a56c2e47e14c964d523a3748910e4ad9ed3210eacdfa2cd3e'
assert h(here/'radar-drain.mjs')=='1547a213a0adca81207a42ffac34139a49a51513b7b9166d44b9645268dd3f63'
assert not dst.exists();dst.mkdir(mode=0o700)
trip=dst/'trip.mjs'
fn=dst/'radar-drain.mjs'
shutil.copyfile(base/'trip.mjs',trip)
def apply(*options,reject=False):
 e=subprocess.run(['git','apply',*options,str(here/'b2.patch')],cwd=dst,capture_output=True)
 if reject:assert e.returncode!=0
 else:assert not e.returncode,e.stderr
apply('--check')
apply()
assert fn.read_bytes()==(here/'radar-drain.mjs').read_bytes()
assert trip.read_text().count('drainRadar(env)')==1
for p in [trip,fn]:subprocess.run(['node','--check',p.name],cwd=dst,check=True)
before=h(base/'trip.mjs');installed=h(trip)
apply('--check',reject=True)
assert h(trip)==installed
apply('--reverse','--check')
apply('--reverse')
assert not fn.exists()and h(trip)==before==h(base/'trip.mjs')
print(json.dumps(dict(patch=h(here/'b2.patch'),base=before,adapter=h(here/'radar-drain.mjs'),installed=installed,secondApplicationRejected=True,syntax=True,reverted=h(trip),original=h(base/'trip.mjs')),indent=1))
