"""Fingerprint exact private inputs and exercise patch roundtrip only on a temporary copy."""
from pathlib import Path
import subprocess,json,tempfile,hashlib,sys,os
assert __debug__
os.umask(0o077)
def sha(x):return hashlib.sha256(x).hexdigest()
def blob(x):return hashlib.sha1(b'blob '+str(len(x)).encode()+b'\0'+x).hexdigest()
mobile,approval,private=[Path(k).resolve()for k in sys.argv[1:4]]
here=Path(__file__).resolve().parent
source=mobile/'coach'
deltas={}
for k,h in {
 'REPLAY.zh-CN.md':'eb5b250b66398af0bbee8733828067284814d73a',
 'applied.json':'7a6d3d74735992043c23da60f677ed0246f06ca0',
 'web.json':'dc3a18f818369e7c758521ca52cd34d8ca84cf72',
 'adapter.py':'faa7d72e0a02a5c49ef120c2ee8f5f0e40563f0c',
 'menu.mjs':'e551d4fb4ddb582338b50f98fcb8461942d41fac'}.items():
 assert blob((approval/k).read_bytes())==h
 deltas[k]=h
assert (approval/'applied.json').read_bytes()==(mobile/'applied.json').read_bytes()
assert json.loads((approval/'web.json').read_bytes())==json.loads((mobile/'web1/proof.json').read_bytes())
files=sorted((p.relative_to(source).as_posix(),p)for k in source.iterdir()if k.name!='node_modules'for p in ([k]if k.is_file()else k.rglob('*'))if p.is_file())
assert len(files)==861
h=hashlib.sha256()
for k,p in files:
 assert not p.is_symlink()
 h.update(k.encode()+b'\0'+p.read_bytes()+b'\0')
tree=h.hexdigest()
web=json.loads((mobile/'web1/proof.json').read_bytes())
assert tree==web['source']=='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
assert web['entries']==101 and web['effective']==57 and web['identicalAssets']==70
pins=json.loads((source/'tools/m04-69.mjs').read_bytes().split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])['files']
assert len(pins)==87 and all(sha((source/k).read_bytes())==v for k,v in pins.items())
launch=mobile/'web1/runner'
assert sha((launch/'play.mjs').read_bytes())==web['launcher']
assert subprocess.check_output(['node','play.mjs','--verify'],cwd=launch,text=True).strip()=='OK 101 '+web['manifest']
modified=private/'b/src'
patch=(here/'candidate.patch').read_bytes()
assert [s.split()[2][2:]for s in patch.decode().splitlines()if s.startswith('diff --git')]==['src/nature.ts','src/k-root-preview.ts']
with tempfile.TemporaryDirectory(dir=private)as scratch:
 p=Path(scratch)/'src';p.mkdir()
 old=(source/'src/nature.ts').read_bytes()
 (p/'nature.ts').write_bytes(old)
 def apply(*args):
  return subprocess.run(['git','apply',*args,'-'],input=patch,cwd=scratch,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
 assert apply('--check').returncode==apply().returncode==0
 for name in ('nature.ts','k-root-preview.ts'):assert (p/name).read_bytes()==(modified/name).read_bytes()
 assert apply('--check').returncode!=0
 assert apply('--reverse').returncode==0 and (p/'nature.ts').read_bytes()==old and not (p/'k-root-preview.ts').exists()
 assert apply().returncode==0
 for name in ('nature.ts','k-root-preview.ts'):assert (p/name).read_bytes()==(modified/name).read_bytes()
data=dict(base='437291b92faa19561ae6b32c5e95fe442f11acd1',approved='b1a71eb3829d8d108a887ed167ce4623c5388de8',approvalBlobs=deltas,source=tree,count=len(files),pins=len(pins),flags=web['effective'],assets=web['identicalAssets'],manifest=web['manifest'],launcher=web['launcher'],entries=101,appliedToPrivateCopyOnly=True,reverseExact=True,reapplyExact=True,duplicateRejected=True,patch=sha(patch),selected={k:sha((source/k).read_bytes())for k in ('src/main.ts','src/nature.ts','src/eco.ts','src/land.ts','src/scatter-trial.ts','src/world/cliff-tufts.ts','src/cartography/m02-dual-entry.ts')},privateCandidate={k:sha((modified/k).read_bytes())for k in ('nature.ts','k-root-preview.ts')})
print(json.dumps(data,indent=2))
