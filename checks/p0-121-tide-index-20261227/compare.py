"""Read-only check against original per-step telemetry. No raw game data exported."""
from pathlib import Path
from hashlib import sha256
from itertools import islice
import json,sys
if not __debug__:raise RuntimeError('run without -O')
here=Path(__file__).resolve().parent
digest=lambda b:sha256(b).hexdigest()
def raw(p,limit):
 b=b''.join(f.read_bytes() for f in sorted(p.glob('steps-*.local.jsonl')))
 rows=list(map(json.loads,islice(b.splitlines(),limit)))
 assert len(rows)==limit
 for i,r in enumerate(rows,1):
  assert i==r['n']==r['solves']==r['steps']==r['tide']['n']
  assert r['active']==106 and r['buffers']==[True,True]
  assert r['vehicles']==5 and r['lifts']==2 and r['legacyCount']==8
  assert not r['fallback'] and not r['guardFallbacks']
 return rows,digest(b)
def match(a,b,original):
 skip=['time','fullIndexes','tide.foot'] if original else ['time']
 assert len(a)==len(b)
 h=sha256();ih=sha256();diff={key:0 for key in skip}
 for x,y in zip(a,b):
  i,j=json.loads(json.dumps(x)),json.loads(json.dumps(y))
  for key in skip:
   at=lambda t:t['tide'].pop('foot') if key=='tide.foot' else t.pop(key)
   diff[key]+=at(i)!=at(j)
  assert i==j and x['input']==y['input'],x['n']
  h.update((json.dumps(i,sort_keys=True,separators=(',',':'))+'\n').encode())
  ih.update((json.dumps(i['input'],sort_keys=True,separators=(',',':'))+'\n').encode())
 return dict(steps=len(a),allOtherFields='equal',excludedDifferenceCounts=diff,states=h.hexdigest(),inputs=ih.hexdigest())
p,l=map(Path,sys.argv[1:])
orig,ho=raw(p,312)
assert ho==json.loads((here/'phases.json').read_bytes())['native']['raw']
a,ha=raw(l/'baseline',337);b,hb=raw(l/'boundary',337)
for lane,items in [('A',a),('B',b)]:
 rows=sum([json.loads((here/f'{lane}-steps-{n}.json').read_bytes()) for n in (1,2,3)],[])
 for x,y in zip(items,rows,strict=True):
  assert x['n']==y['n'] and x['tide']['query']==y['query']
  assert [round(t*1000) for t in x['time']]==[y[k] for k in ['wallUs','threadUs','solveUs']] or all(abs(t*1000-y[k])<=.50001 for t,k in zip(x['time'],['wallUs','threadUs','solveUs']))
  if x['n']>=251:assert x['tide']['z']['real']['locked']=='west'
  if x['n']>=313:assert not x['tide']['mounted'] and not x['tide']['window'] and x['ground']
out=dict(rawSHA256=dict(original=ho,A=ha,B=hb),original_A=match(orig,a[:312],True),original_B=match(orig,b[:312],True),paired=match(a,b,False))
assert out['original_A']==out['original_B']
print(json.dumps(out,indent=2))
