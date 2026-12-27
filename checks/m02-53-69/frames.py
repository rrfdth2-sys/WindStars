"""Export a restricted set of the original observed fields, preserving order and sampling gaps."""
import hashlib,json,sys
from pathlib import Path
assert __debug__
root=Path(sys.argv[1])
out=Path(sys.argv[2])
fields='serial step fixed solves phase s v value enabled disabled visible mode trip target foot collider busy revision board owner viewport renderSize'.split()
def val(v):
    if v is None:return ''
    if isinstance(v,bool):return str(int(v))
    if isinstance(v,list):return 'x'.join(map(str,v))
    return str(v)
rows=[]
for run,key in [('baseline','before'),('narrow','after'),('wide','wide')]:
    raw=(root/run/'samples.local.json').read_bytes()
    meta=json.loads((Path(__file__).parent/(key+'.json')).read_bytes())['metrics']
    assert hashlib.sha256(raw).hexdigest()==meta['rawRowsSha256']
    a=json.loads(raw)
    assert len(a)==meta['frames'] and sum(x.get('mode')=='AUTO' for x in a)==meta['auto']
    for x in a:
        row=[run]+[val(x.get(k)) for k in fields]
        assert not any('\n' in s or '\t' in s for s in row)
        rows.append('\t'.join(row))
with out.open('x') as f:
    f.write('\t'.join(['run']+fields)+'\n')
    f.write('\n'.join(rows)+'\n')
print(len(rows),out.stat().st_size)
