"""Produce a reversible two-file diff. No writes to Four."""
import json,sys,difflib
from pathlib import Path
assert __debug__
here=Path(__file__).resolve().parent
root=Path(sys.argv[1])
before={};after={}
for path,a,b in json.loads((here/'changes.json').read_bytes()):
 assert path in ['src/world/p0-owner53.ts','studio/forge/p0-playable-guarded.ts']
 src=after.get(path,before.setdefault(path,(root/path).read_text()))
 assert src.count(a)==1
 after[path]=src.replace(a,b)
assert len(after)==2
parts=[]
for name,src in after.items():
 parts.extend(difflib.unified_diff(before[name].splitlines(True),src.splitlines(True),'a/'+name,'b/'+name))
patch=''.join(parts)
if sys.argv[2:]==['create']:(here/'candidate.patch').write_text(patch)
else:assert (here/'candidate.patch').read_text()==patch
