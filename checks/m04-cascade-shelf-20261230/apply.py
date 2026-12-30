"""Rebuild only the small overlay from the independent private diagnostic tree."""
from pathlib import Path
import os, json, subprocess, sys, hashlib
if not __debug__: raise RuntimeError('Assertions required')
os.umask(0o077)
here=Path(__file__).resolve().parent
base,inputs,web,temp=map(lambda k:Path(k).resolve(),sys.argv[1:])
temp.mkdir(parents=True)
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
def files(d):
 return {p.relative_to(d).as_posix():p for p in d.rglob('*') if p.is_file() and 'node_modules' not in p.relative_to(d).parts}
def digest(d):
 v=hashlib.sha256()
 for k,p in sorted(files(d).items()):v.update(k.encode()+b'\0'+p.read_bytes()+b'\0')
 return v.hexdigest()
assert digest(base)=='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
common=['src/preview/m04-tour/tea.ts','src/preview/m04-d/ridge.ts','tools/m04-69.mjs']
root=temp/'sparse'
for k in common:
 d=root/k;d.parent.mkdir(parents=True,exist_ok=True);d.write_bytes((base/k).read_bytes())
def patch(*args):
 subprocess.run(['git','apply','--no-index','--whitespace=error',*args,here/'cascade.patch'],cwd=root,check=True)
patch('--check');patch()
assert subprocess.run(['git','apply','--no-index','--check',here/'cascade.patch'],cwd=root,capture_output=True).returncode!=0
expected=common+['src/preview/m04-tour/'+n+ext for n in ('cascade',) for ext in ['.ts','-art.ts','-forge.json']]
assert set(files(root))==set(expected)
delta={k:sha(p) for k,p in files(root).items()}
patch('-R','--check');patch('-R')
assert set(files(root))==set(common) and all(sha(root/k)==sha(base/k) for k in common)
patch()
assert delta=={k:sha(p) for k,p in files(root).items()}
receipts={}
for name in ['clean','candidate']:
 d=temp/name
 for k,p in (files(base)|(files(root) if name=='candidate' else {})).items():
  q=d/k;q.parent.mkdir(parents=True,exist_ok=True);os.link(p,q)
 modules=d/'node_modules';modules.mkdir()
 for child in (base/'node_modules').iterdir():
  if not child.name.startswith('.'):(modules/child.name).symlink_to(child,target_is_directory=child.is_dir())
 h=digest(d)
 if name=='candidate':
  assert all((d/k).is_file() for k in expected)
 report=temp/(name+'.json')
 subprocess.run(['node',here/'entry.mjs',d,inputs,web,report],check=True,timeout=50,env=dict(os.environ,GOMAXPROCS='1'))
 cmd=['node','node_modules/typescript/bin/tsc','--noEmit','--target','ES2022','--module','ESNext','--moduleResolution','Bundler','--strict','--skipLibCheck','--resolveJsonModule','src/vite-env.d.ts','src/preview/m04-tour/tea.ts','src/preview/m04-d/ridge.ts']
 subprocess.run(cmd,cwd=d,check=True,timeout=65)
 receipts[name]=dict(json.loads(report.read_bytes()),tree=h,files=len(files(d)),tsc=0)
 assert digest(d)==h
a,b=receipts.values()
assert [a['pins'],b['pins']]==[87,90] and [a['files'],b['files']]==[861,864]
for k in ('main','transformed','compiled','hooks','scenery','licence','land','flora'):assert a[k]==b[k]
assert digest(base)==a['tree']
receipt=dict(patch=sha(here/'cascade.patch'),outputs=delta,reverseExact=True,**receipts)
(temp/'checked.json').write_text(json.dumps(receipt,indent=1)+'\n')
print('Two entry transforms and targeted strict TypeScript checks OK',a['tree'],b['tree'])
