"""Materialize exactly the reversible two-file delta on the exact 877 journal + straight source. Requires no build or network."""
from pathlib import Path
import hashlib,sys,os,subprocess,json
if not __debug__:raise RuntimeError('assertions required')
os.umask(0o077)
here=Path(__file__).resolve().parent
A='c0fb5bfd4628709bbc3461ce0abe12157bc0927561c21bfab7c96801d4a0831d'
B='83dc9d433fd0d40d343c9ea41230344558458fdc648de92d193087d43aee491e'
P='c6deb5a596ee5375fe19c147386381dbd7a3099853df1a4fea6a5f44847365e8'
keys=["src/cartography/m02-s43-carrier.ts"]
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
patch=(here/'sections.patch').read_bytes()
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
print(json.dumps(dict(mode=sys.argv[1],input=signature(before),output=signature(after),files=len(after),otherIdentical=len(after)-2,duplicateRefused=True,delta=P,
 changes={k:[sha(before[k]),sha(after[k])]for k in keys+[M]})))
