"""Stage only in a fresh, private directory. No links to original game files."""
import sys,os,hashlib,json,subprocess,re
from pathlib import Path
assert __debug__
here=Path(__file__).resolve().parent
sha=lambda x:hashlib.sha256(x).hexdigest()
def tree(root):
 return {p.relative_to(root).as_posix():p.read_bytes() for top in root.iterdir() if top.name!='node_modules' for p in ([top] if top.is_file() else top.rglob('*')) if p.is_file()}
def digest(d):
 h=hashlib.sha256()
 for k,b in sorted(d.items()):h.update(k.encode()+b'\0'+b+b'\0')
 return h.hexdigest()
K='3a8ccc194980a9706a8b7b443d3d3ccf09ccb30b82b38595d233e1b09fc1e7c9'
PATCH='fb624e3c3414b4df9cb4b6298ad30508ddb3a79fb0c7b4997346ec844a45a07f'
files=['src/cartography/m02-world-ride.ts','src/cartography/rail-hold.ts','tools/m04-69.mjs']
def check(k,work):
 base=tree(k/'coach')
 assert len(base)==854 and digest(base)==K
 q=tree(work/'coach')
 assert set(base)==set(q) and sorted(x for x in q if base[x]!=q[x])==files
 patch=(here/'recall.patch').read_bytes()
 assert sha(patch)==PATCH
 pin=json.loads(q[files[2]].decode().split('const proof=',1)[1].split('\nfunction attachRidge',1)[0])['files']
 assert all(pin[x]==sha(q[x]) for x in pin) and all(x in pin for x in files[:2])
 a,b=[json.loads((x/'result.json').read_bytes()) for x in [k,work]]
 assert a['source']==K and b['source']==digest(q) and a['observed']==b['observed'] and len(b['observed']['effective'])==57
 assert (k/'flags.json').read_bytes()==(work/'flags.json').read_bytes()
 return dict(parent=K,source=digest(q),count=len(q),patch=PATCH,changed={x:[sha(base[x]),sha(q[x])] for x in files},pins=len(pin),effective=57)
def stage(k,work):
 os.umask(0o077)
 base=tree(k/'coach');assert len(base)==854 and digest(base)==K
 patch=(here/'recall.patch').read_bytes();assert sha(patch)==PATCH
 work.mkdir(); root=work/'coach';root.mkdir()
 for x,b in base.items():
  p=root/x;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
 def apply(reverse=False):
  cmd=['git','apply','--no-index','--whitespace=error-all']+(['--reverse'] if reverse else [])
  for mode in [['--check'],[]]:subprocess.run(cmd+mode+['-'],cwd=root,input=patch,check=True)
  assert subprocess.run(cmd+['--check','-'],cwd=root,input=patch,stderr=subprocess.PIPE).returncode
  return tree(root)
 first=apply()
 rollback=apply(True)
 assert rollback==base and apply()==first
 mod=root/'node_modules';mod.mkdir()
 for q in (k/'coach/node_modules').iterdir():
  if q.is_symlink():(mod/q.name).symlink_to(q.resolve())
 cfg=json.loads((k/'result.json').read_bytes())
 cfg.update(baseSource=K,source=digest(first),sourceDiff={x:[sha(base[x]),sha(first[x])] for x in files})
 (work/'result.json').write_text(json.dumps(cfg,indent=1)+'\n')
 (work/'flags.json').write_bytes((k/'flags.json').read_bytes())
 result=check(k,work)|dict(rollback=digest(rollback),duplicateRejected=True,reapplyIdentical=True)
 (work/'stage.json').write_text(json.dumps(result,indent=1)+'\n')
 print(json.dumps(result))
if __name__=='__main__':stage(*(Path(x).resolve() for x in sys.argv[1:]))
