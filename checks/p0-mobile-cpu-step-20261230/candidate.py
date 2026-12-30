"""Volatile module overlay. Build the source-only diff without touching the reference."""
from pathlib import Path
import sys,json,hashlib,difflib
here=Path(__file__).resolve().parent
pins={'src/world/p0-owner53.ts':'614fa9200eac1ff20fc188c63bd803672563548c047377bc88e773bec3e95f81',
'studio/forge/p0-playable-guarded.ts':'e1ec48e3ac1f2f34811368d5a5fc350fedc4fb02d0e678f1328e93a57ddf1a1e'}
def once(s,a,b):
 assert s.count(a)==1,a[:72]
 return s.replace(a,b)
def modules(root,enabled):
 data={}
 for f,h in pins.items():
  raw=(root/f).read_bytes()
  assert hashlib.sha256(raw).hexdigest()==h
  data[f]=raw.decode()
 if enabled:
  for f,a,b in json.loads((here/'changes.json').read_text()):data[f]=once(data[f],a,b)
 return data
if __name__=='__main__':
 root=Path(sys.argv[1]);a,b=modules(root,False),modules(root,True)
 for k in a:sys.stdout.writelines(difflib.unified_diff(a[k].splitlines(True),b[k].splitlines(True),'a/'+k,'b/'+k))
