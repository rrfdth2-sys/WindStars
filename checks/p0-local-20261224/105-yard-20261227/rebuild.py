"""Replay the candidate using the pinned production build harness from 104."""
from pathlib import Path
import sys,hashlib,tempfile
if not __debug__:raise SystemExit('use assertions')
A=Path(sys.argv[1]).resolve()
assert hashlib.sha256((A/'build.py').read_bytes()).hexdigest()=='469d10cfed12f0b6a038f75332d5941599dfd882a0b89f2753b314da1544eb71'
sys.path.insert(0,str(A))
from prepare import *
import difflib
H=Path(__file__).resolve().parent
desk='src/cartography/m02-transfer-desk.ts'
yard='src/cartography/m02-unified-yard.local.ts'
sealed='src/world/sealed-cells.ts'
adapter='tools/m04-69.mjs'
flag='VITE_WS_PRIVATE_P0_IDLE_105'
def once(s,a,b):
 assert s.count(a)==1
 return s.replace(a,b)
def changes(src,on):
 patch=H/'candidate.patch'
 assert file(patch)=='6fee2ed8edf4415770d25f80c5e8163a45a9f6a11e59579529749eeb43ea7a1c'
 assert len(src)==853 and identity(src)==SOURCE
 with tempfile.TemporaryDirectory(dir=Path(sys.argv[6]).resolve()) as tmp:
  p=Path(tmp)
  for name in (desk,yard,sealed,adapter):put(p/name,src[name])
  subprocess.run(['git','apply','--whitespace=error-all','--unidiff-zero',str(patch)],cwd=p,check=True)
  changed=inventory(p)
  assert set(changed)=={desk,yard,sealed,adapter}
  fs={**src,**changed}
  assert identity(fs)=='241b6f9a7839dbcce30f06a703c1c48a950fc875a829c74f1e60d7e03dc66230'
 if not on:fs[adapter]=once(fs[adapter].decode(),',\n    "'+flag+'": "1"','').encode()
 return fs
code=(A/'build.py').read_text()
code=code[code.index('def build('):code.index("if __name__==")]
assert code.count('[main,yard,adapter]')==2
exec(compile(code.replace('[main,yard,adapter]','[desk,yard,sealed,adapter]'),'<verified-build>','exec'))
if __name__=='__main__':build(*(Path(p).resolve() for p in sys.argv[2:7]),sys.argv[7])

