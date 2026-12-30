"""Check patch scope, strict TS and rollback on fresh source overlays only."""
import sys,os,subprocess,hashlib,json
from pathlib import Path
if not __debug__:raise RuntimeError('assertions required')
os.umask(0o077)
here=Path(__file__).resolve().parent
base,out=map(lambda k:Path(k).resolve(),sys.argv[1:])
assert not out.exists() and not out.is_relative_to(base)
key='src/eco.ts'
patch=here/'eco.patch'
pins=json.loads((here/'receipt.json').read_bytes())
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def inventory(root):
 h=hashlib.sha256()
 data={p.relative_to(root).as_posix():p for p in root.rglob('*') if p.is_file()and 'node_modules'not in p.relative_to(root).parts}
 for k,v in sorted(data.items()):h.update(k.encode()+b'\0'+v.read_bytes()+b'\0')
 return data,h.hexdigest()
files,stock=inventory(base)
assert stock==pins['programTree'] and len(files)==861
assert all(sha(base/k)==h for k,h in pins['sourcePins'].items())
assert subprocess.check_output(['git','apply','--numstat',patch],text=True).split()[2:]==[key]
out.mkdir(parents=True)
def change(*args,ok=True):
 p=subprocess.run(['git','apply','--no-index','--whitespace=error',*args,patch],cwd=out,capture_output=True)
 assert (p.returncode==0)==ok,p.stderr[:180]
for k,v in files.items():
 t=out/k;t.parent.mkdir(parents=True,exist_ok=True)
 if k==key:t.write_bytes(v.read_bytes())
 else:os.link(v,t)
(out/'node_modules').symlink_to(base/'node_modules',target_is_directory=True)
assert inventory(out)[1]==stock
cmd=['node','node_modules/typescript/bin/tsc','--noEmit','--target','ES2022','--module','ESNext','--moduleResolution','Bundler','--strict','--skipLibCheck','--resolveJsonModule','src/vite-env.d.ts',key]
subprocess.run(cmd,cwd=base,check=True,timeout=55)
change('--check');change()
new,tree=inventory(out)
assert set(new)==set(files) and [k for k in sorted(files) if sha(files[k])!=sha(new[k])]==[key]
a,b=[(r/key).read_text()for r in [base,out]]
assert a.split('    function pt(')[0]==b.split('    // Per-tile palette.')[0]
assert a[a.index('      indices.push('):]==b[b.index('      indices.push('):]
assert a.count('pick()')==b.count('pick()') and 'col.clone()'not in b and 'toArray('not in b
assert b.count('new T.Color(')==1 and b.count('convertLinearToSRGB()')==1
subprocess.run(cmd,cwd=out,check=True,timeout=55)
change('--check',ok=False)
change('-R','--check');change('-R')
assert inventory(out)[1]==stock
change('--check');change()
assert inventory(out)[1]==tree and inventory(base)[1]==stock
print(json.dumps(dict(patch=sha(patch),source=stock,variant=tree,files=len(files),modified=key,stock=sha(base/key),
 candidate=sha(out/key),tsc=[0,0],reverseExact=True,reapplyExact=True,duplicateRejected=True,
 prefixToIndices='Same material, seed initialization and loop from index emission onward. Only pt and blade color handling change.',
 colorImplementation=sha(base/'node_modules/three/src/math/Color.js')),indent=1))
