"""Produce/verify an opt-in source-only hunk. The delivered source, Web entry and app remain read-only."""
from pathlib import Path
import sys,hashlib,difflib,json,os
if not __debug__:raise RuntimeError('enable assertions')
root=Path(__file__).resolve().parent
base=Path(sys.argv[1]);stamp=json.loads((root/'stock.json').read_bytes())
sha=lambda b:hashlib.sha256(b).hexdigest()
src='src/main.ts'
a=(base/src).read_bytes()
assert sha(a)==stamp['staged'][src][1]=='e703aadceaf4cae5f5b46180b0dfe7c5c79038eeea714f23bbcb111ded304289'
lines=[
 ('      const signed=underground && wayfinding.hasLocalMarker(p,layer);',
  '      // Proximity does not prove readable text. Keep real directions even by a plaque.\n      const forkHint = underground ? mineHint(p) : "";'),
 ('        ? (signed ? "" : "✧ " + mineHint(p))',
  '        ? (!forkHint && wayfinding.hasLocalMarker(p,layer) ? "" : "✧ " + forkHint)')
]
b=a.decode()
for old,new in lines:
    assert b.count(old)==1 and new not in b
    b=b.replace(old,new)
undo=b
for old,new in reversed(lines):undo=undo.replace(new,old)
b=b.encode()
assert undo.encode()==a
diff=''.join(difflib.unified_diff(a.decode().splitlines(True),b.decode().splitlines(True),'a/'+src,'b/'+src,n=1)).encode()
record={'stockSource':stamp['source'],'target':src,'before':sha(a),'after':sha(b),'reversed':sha(undo.encode()),
    'patch':sha(diff),'bytes':len(diff),'filesChanged':1,'entryPatched':False,'default':'OFF',
    'rule':'Do not erase a nonempty fork hint solely on proximity. Preserve the empty-hint behaviour and all subsequent overrides.'}
patch=root/'directions.patch'
if len(sys.argv)==4 and sys.argv[2]=='--stage':
    os.umask(0o077)
    out=Path(sys.argv[-1]).resolve()
    assert not out.exists() and not out.is_relative_to(base.resolve())
    out.mkdir()
    with (out/'main.ts').open('xb')as w:w.write(b)
    if patch.exists():assert patch.read_bytes()==diff
    else:
        with patch.open('xb')as f:f.write(diff)
    print(json.dumps(record,indent=1))
else:
    assert len(sys.argv)==2
    assert patch.read_bytes()==diff and record==json.loads((root/'candidate.json').read_bytes())
    print('Single source hunk and inverse checked')
