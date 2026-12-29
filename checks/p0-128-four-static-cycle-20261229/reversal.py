"""Verify the patch in a temporary folder containing only the four candidate modules."""
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess,sys,json,hashlib
assert __debug__
d=Path(__file__).resolve().parent
root=Path(sys.argv[1]).resolve()
allowed=set(["src/cartography/m02-return-unified-closed.ts","src/world/solver-regions.ts","src/world/sealed-cells.ts","src/world/p0-owner53.ts"])
changes=json.loads((d/'changes.json').read_text())
assert {a for a,x,y in changes}==allowed
original={name:(root/name).read_bytes()for name in allowed}
modified={name:x.decode()for name,x in original.items()}
for name,a,b in changes:
 assert modified[name].count(a)==1
 modified[name]=modified[name].replace(a,b)
def sha(x):return hashlib.sha256(x).hexdigest()
with TemporaryDirectory(dir=Path(sys.argv[2]).resolve())as path:
 base=Path(path)
 for name,v in original.items():
  f=base/name;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(v)
 for reverse in [False,True]:
  cmd=['git','apply','--no-index','--whitespace=error']+(['-R']if reverse else[])
  for check in [True,False]:subprocess.run(cmd+(['--check']if check else[])+[str(d/'candidate.patch')],cwd=base,check=True)
  assert {str(p.relative_to(base))for p in base.rglob('*')if p.is_file()}==allowed
  for name in allowed:
   assert (base/name).read_bytes()==(original[name] if reverse else modified[name].encode())
   assert (root/name).read_bytes()==original[name]
receipt={name:{'original':sha(original[name]),'applied':sha(modified[name].encode()),'reversed':sha(original[name])}for name in sorted(allowed)}
print('forward and reverse verified',len(receipt))
target=d/'reversal.json'
if target.exists():assert json.loads(target.read_bytes())==receipt
else:target.write_text(json.dumps(receipt,indent=2)+'\n')
