"""Materialize exactly the reversible eight-file delta on the exact 877 journal + straight source. Requires no build or network."""
from pathlib import Path
import hashlib,sys,os,subprocess,json
if not __debug__:raise RuntimeError('assertions required')
os.umask(0o077)
here=Path(__file__).resolve().parent
A='c0fb5bfd4628709bbc3461ce0abe12157bc0927561c21bfab7c96801d4a0831d'
B='d1b0bddea9ba3e6a5923f4360beeeb501aebac7651f2cb62760db7ac9ce89b7c'
P='172a70ddb6db26ee36c443d85d5e3f3e77f2e4c65619b1892356f818ee1cc869'
keys=["src/main.ts","src/world/solver-regions.ts","src/world/sealed-cells.ts","src/world/local-index.ts","src/world/p0-motion83.ts","src/cartography/m02-transfer-native-fixture.ts","src/cartography/m02-unified-yard.local.ts"]
M='tools/m04-69.mjs'
def inventory(root):
 data={}
 for top in root.iterdir():
  if top.name=='node_modules':continue
  assert not top.is_symlink()
  for f in [top]if top.is_file()else top.rglob('*'):
   assert not f.is_symlink()
   if f.is_file():data[f.relative_to(root).as_posix()]=f.read_bytes()
 assert len(data)==877
 return data
def signature(data):
 h=hashlib.sha256()
 for k,v in sorted(data.items()):h.update(k.encode()+b'\0'+v+b'\0')
 return h.hexdigest()
def sha(v):return hashlib.sha256(v).hexdigest()
if len(sys.argv)!=4 or sys.argv[1]not in ['apply','reverse']:raise SystemExit('source.py apply|reverse INPUT_TREE FRESH_OUTPUT')
reverse=sys.argv[1]=='reverse'
src,dest=map(lambda s:Path(s).absolute(),sys.argv[2:])
assert src.is_dir()and not dest.exists()and not dest.is_symlink()and dest.parent.is_dir()
assert not dest.resolve().is_relative_to(src.resolve())
patch=(here/'stationary.patch').read_bytes()
assert sha(patch)==P
before=inventory(src)
assert signature(before)==(B if reverse else A)
dest.mkdir()
for k,data in before.items():
 p=dest/k;p.parent.mkdir(exist_ok=True,parents=True)
 with p.open('xb')as f:f.write(data)
assert inventory(dest)==before
cmd=['git','apply','--no-index','--whitespace=error']+(['--reverse']if reverse else [])
for suffix in [['--check'],[]]:subprocess.run(cmd+suffix,cwd=dest,input=patch,check=True)
after=inventory(dest)
assert signature(after)==(A if reverse else B)
assert inventory(src)==before and sorted(k for k in before if before[k]!=after[k])==sorted(keys+[M])
a,b=(after,before)if reverse else(before,after)
oldpins=json.loads(a[M].split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])['files']
expected=a[M].decode()
for k in keys:
 if k in oldpins:
  assert oldpins[k]==sha(a[k])
  expected=expected.replace(sha(a[k]),sha(b[k]))
 else:
  expected=expected.replace('  "files": {','  "files": {\n    "'+k+'": "'+sha(b[k])+'",')
assert expected.encode()==b[M]
assert subprocess.run(cmd+['--check'],cwd=dest,input=patch,capture_output=True).returncode!=0
print(json.dumps(dict(mode=sys.argv[1],input=signature(before),output=signature(after),files=len(after),otherIdentical=len(after)-8,duplicateRefused=True,delta=P,
 changes={k:[sha(before[k]),sha(after[k])]for k in keys+[M]})))
