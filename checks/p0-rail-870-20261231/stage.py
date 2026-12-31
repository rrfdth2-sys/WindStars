"""Validate and materialize the single private overlay. Requires a clean scratch root."""
from prepare import *
import difflib
member='src/cartography/m02-unified-yard.local.ts'
def inventory(p):
 return {q.relative_to(p).as_posix():q.read_bytes()for q in p.rglob('*')if q.is_file()and 'node_modules'not in q.relative_to(p).parts}
def digest(d):
 h=hashlib.sha256()
 for k,v in sorted(d.items()):h.update(k.encode()+b'\0'+v+b'\0')
 return h.hexdigest()
def stage(d,generate=False):
 src=d/'source';on=d/'on'
 a=inventory(src)
 assert len(a)==870 and digest(a)==ROOT
 assert sha(a[member])=='30408afb01a40b44629715ae99fceeb3eb805e52258f0df6c09ca2d5838a9779'
 target=here/'deck.patch'
 if generate:
  change=(d/'member.ts').read_text()
  p=''.join(difflib.unified_diff(a[member].decode().splitlines(True),change.splitlines(True),'a/'+member,'b/'+member,n=2))
  put(target,p.encode())
 assert not on.exists()
 for k,v in a.items():put(on/k,v)
 def apply(back):
  subprocess.run(['git','apply','--whitespace=error',*(['--reverse']if back else []),str(target)],cwd=on,check=True)
  return inventory(on)
 b=apply(False)
 assert len(b)==870 and [k for k in a if b[k]!=a[k]]==[member]
 assert apply(True)==a and apply(False)==b
 if generate:assert b[member]==(d/'member.ts').read_bytes()
 proof=json.loads(b['tools/m04-69.mjs'].split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])
 assert len(proof['files'])==96 and all(sha(b[k])==v for k,v in proof['files'].items())
 (on/'node_modules').symlink_to(src/'node_modules',target_is_directory=True)
 meta=dict(reference=ROOT,trial=digest(b),member=member,before=sha(a[member]),after=sha(b[member]),patch=sha(target.read_bytes()),pins=96,changedFiles=1,files=870,forwardReverseForward=True)
 if generate:write(here/'trial-lock.json',meta)
 else:assert load(here/'trial-lock.json')==meta
 print(meta,flush=True)
if __name__=='__main__':stage(Path(sys.argv[1]).resolve(),sys.argv[2:]==['--generate'])
