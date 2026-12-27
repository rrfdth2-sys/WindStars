"""Apply the two-file delta in isolation. Use private licensed inputs from the 96 build."""
import sys,hashlib,tempfile,difflib
from pathlib import Path
if not __debug__:raise SystemExit("assertions required")
A=Path(sys.argv[1]).resolve()
for name,value in [('build.py','469d10cfed12f0b6a038f75332d5941599dfd882a0b89f2753b314da1544eb71'),('prepare.py','065de75d636dfc0be793040043fe6ae3df9d57a919022687d6f0b611edbf19bb')]:
 assert hashlib.sha256((A/name).read_bytes()).hexdigest()==value
sys.path.insert(0,str(A))
from prepare import *
H=Path(__file__).resolve().parent
fixture='src/cartography/m02-transfer-native-fixture.ts'
adapter='tools/m04-69.mjs'
flag='VITE_WS_PRIVATE_P0_TRACK_107'
def once(text,a,b):
 assert text.count(a)==1
 return text.replace(a,b)
def changes(src,on):
 patch=H/'candidate.patch'
 assert file(patch)=='9f8e38a204e6995788c4ec5279255cf9865ec283b2a1140aeaa3d806ea1996e8'
 assert len(src)==853 and identity(src)==SOURCE
 with tempfile.TemporaryDirectory(dir=Path(sys.argv[6]).resolve()) as tmp:
  p=Path(tmp)
  for k in (fixture,adapter):put(p/k,src[k])
  def apply(*args):subprocess.run(['git','apply','--whitespace=error-all',*args,str(patch)],cwd=p,check=True)
  apply()
  changed=inventory(p)
  assert set(changed)=={fixture,adapter}
  apply('-R')
  assert inventory(p)=={k:src[k] for k in changed}
 if not on:
  changed[adapter]=once(changed[adapter].decode(),',\n    "'+flag+'": "1"','').encode()
  assert changed[adapter]==src[adapter]
 return {**src,**changed}
code=(A/'build.py').read_text()
code=code[code.index('def build('):code.index("if __name__==")]
assert code.count('[main,yard,adapter]')==2
code=code.replace('[main,yard,adapter]','[fixture,adapter]').replace('n=1)) for k','n=2)) for k')
code=once(code,"stock=local/'stock'","stock=(local/'stock').resolve()")
exec(compile(code,'<pinned-build>','exec'))
if __name__=='__main__':
 args=[Path(p).resolve() for p in sys.argv[2:7]]
 mode=sys.argv[7]
 build(*args,mode)
 if mode=='on':assert (args[-1]/mode/'candidate.patch').read_bytes()==(H/'candidate.patch').read_bytes()
