"""Checked source overlay. The 96 original input pins belong to the original tree only."""
import hashlib,json,os,subprocess,sys,difflib,shutil
from pathlib import Path
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
prior=here.parent/'p0-rail-870-20261231'
sha=lambda b:hashlib.sha256(b).hexdigest()
load=lambda p:json.loads(p.read_bytes())
def put(p,data):
 p.parent.mkdir(parents=True,exist_ok=True)
 with p.open('xb')as f:f.write(data)
def write(p,x):put(p,(json.dumps(x,ensure_ascii=False,indent=1)+'\n').encode())
def inv(p):
 return {q.relative_to(p).as_posix():q.read_bytes() for q in p.rglob('*')if q.is_file() and 'node_modules'not in q.relative_to(p).parts}
def digest(d):
 h=hashlib.sha256()
 for k,v in sorted(d.items()):h.update(k.encode()+b'\0'+v+b'\0')
 return h.hexdigest()
files=['src/cartography/m02-transfer-native-fixture.ts','src/world/p0-motion83.ts','src/world/local-index.ts']
def stage(src,d,gen=False):
 a=inv(src)
 assert len(a)==870 and digest(a)=='3a2fafd34ad403a461a095772144d1142f2a98225306765c323f5598e2dbc024'
 assert all(sha(a[k])==load(prior/'lineage.json')['modules'][k] for k in files)
 pins=json.loads(a['tools/m04-69.mjs'].split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])['files']
 assert len(pins)==96 and all(sha(a[k])==v for k,v in pins.items())
 patch=here/'arms.patch'
 if gen:
  p=''.join(''.join(difflib.unified_diff(a[k].decode().splitlines(True),(d/'alt'/Path(k).name).read_text().splitlines(True),'a/'+k,'b/'+k,n=2)) for k in files)
  put(patch,p.encode())
 assert not (d/'on').exists()
 for k,v in a.items():put(d/'on'/k,v)
 def toggle(reverse=False):
  subprocess.run(['git','apply','--whitespace=error',*(['--reverse']if reverse else []),str(patch)],cwd=d/'on',check=True)
  return inv(d/'on')
 b=toggle()
 assert sorted(k for k in a if a[k]!=b[k])==sorted(files) and toggle(True)==a and toggle()==b
 if gen:assert all((d/'alt'/Path(k).name).read_bytes()==b[k] for k in files)
 changes={k:[sha(a[k]),sha(b[k])] for k in files}
 meta=dict(original=digest(a),trial=digest(b),changes=changes,patch=sha(patch.read_bytes()),pinsCheckedOnOriginal=len(pins),pinnedOverlays=sorted(set(files)&set(pins)),forwardReverseForward=True)
 if gen:write(here/'trial-lock.json',meta)
 else:assert load(here/'trial-lock.json')==meta
 print(meta,flush=True)
def build(kit,u,d):
 # Same pre-transform as A. Only replace candidate.mjs. No exceptions to the original pins.
 for k,h in [('prepare.py','4d83ea8b3fee2279301d56860793570d9171ceda2c111d1cb09b6ad51e08ab5f'),('tap.mjs','c3add460cd402b63f0f1ab0071696d3af80ae4fefa97c5418d518eb2183a1bcb')]:
  assert sha((prior/k).read_bytes())==h
 # The previous probe returned nothing for modules without timers. Forward
 # only the two newly observed overlay members at the end of transform().
 tap=(prior/'tap.mjs').read_text()
 assert tap.count('}}\nexport function verify()')==1
 tap=tap.replace('}}\nexport function verify()',""" if(pass&&pass.forward(id))return s
}}
export function verify()""")
 put(d/'tap.mjs',tap.encode())
 for k in ['trial-lock.json','candidate.mjs','arms.patch']:put(d/k,(here/k).read_bytes())
 sys.path.insert(0,str(prior))
 import prepare
 prepare.here=d
 prepare.prepare(kit,u,d,'B')
 (d/'on'/'node_modules').symlink_to(d/'source'/'node_modules',target_is_directory=True)
 subprocess.run(['node',u/'node_modules/typescript/bin/tsc','--noEmit','--pretty','false'],cwd=d/'on',check=True)
if __name__=='__main__':
 kit,u,d=map(lambda x:Path(x).resolve(),sys.argv[1:4])
 stage(u/'seat/coach',d,sys.argv[4:]==['--generate'])
 build(kit,u,d)
