"""Check every legal install and rollback order with only seven editable paths on disk."""
from pathlib import Path
from tempfile import TemporaryDirectory
from itertools import permutations
import sys,hashlib,json,subprocess
if not __debug__:raise RuntimeError('assertions required')
here=Path(__file__).resolve().parent
triad=here.parent/'m04-four-triad-20261229' if len(sys.argv)==3 else Path(sys.argv[3]).resolve()
base=Path(sys.argv[1]).resolve()/'coach'
dest=Path(sys.argv[2]).resolve()
stage=json.loads((here/'stage.json').read_bytes())
def H(b):return hashlib.sha256(b).hexdigest()
def entries(folder):
 return {str(f.relative_to(folder)):f.read_bytes()for f in folder.rglob('*')if 'node_modules'not in f.parts and f.is_file()}
def digest(d):
 h=hashlib.sha256()
 for k in sorted(d):h.update(k.encode()+b'\0'+d[k]+b'\0')
 return h.hexdigest()
tool,game,css='tools/m04-69.mjs','src/game.ts','src/style.css'
def guards(d):return json.loads(d[tool].split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])
d0=entries(base);g0=guards(d0)
assert digest(d0)==stage['original']and len(d0)==857 and len(g0['files'])==83
patches={}
for op,row in stage['upstreamInputs'].items():
 f=triad/row['file']
 assert H(f.read_bytes())==row['sha256']
 patches[op]=[f]
patches['K']=[here/x for x in stage['diffs']]
for f in patches['K']:assert H(f.read_bytes())==stage['diffs'][f.name]
paths=set(stage['sourceDelta']);shared={k:v for k,v in d0.items()if k not in paths}
assert len(paths)==7 and len(shared)==853
assert not dest.exists()and not dest.is_relative_to(base)
states={};trials=[]
with TemporaryDirectory(dir=dest.parent)as tmp:
 root=Path(tmp)
 for k in paths&d0.keys():
  f=root/k;f.parent.mkdir(exist_ok=True,parents=True);f.write_bytes(d0[k])
 def apply(op,undo=False):
  cmd=['git','apply','--no-index','--whitespace=error']+(['-R']if undo else [])
  for opts in [['--check'],[]]:subprocess.run([*cmd,*opts,*patches[op]],cwd=root,check=True)
 def inspect(live):
  label=''.join(sorted(live))or'D'
  local=entries(root)
  assert local.keys()<=paths
  d=shared|local;g=guards(d)
  assert {k:v for k,v in g.items()if k!='files'}=={k:v for k,v in g0.items()if k!='files'}
  assert g['files'].keys()==g0['files'].keys()|((paths-d0.keys())if'A'in live else set())|({css}if'B'in live else set())
  assert all(H(d[k])==v for k,v in g['files'].items())
  assert H(d[game])==stage['newVsTriad'][game][int('K'in live)]
  assert d[css].count(b'#toast:has(> .m04-lake-note)')==3*('B'in live)
  assert d[css].count(b' [data-m02=stop-tide]) #ws-full-perf')==4*('C'in live)
  stamp=digest(d)
  item=dict(guards=len(g['files']),files=len(d),source=stamp)
  assert states.setdefault(label,item)==item
  if not live:assert d==d0
  if label=='ABC':assert stamp==stage['upstreamSource']
  if label=='ABCK':assert stamp==stage['source']
  return label
 orders=[''.join(x)for x in permutations('ABCK')if x.index('A')<x.index('B')]
 assert len(orders)==12
 for order,remove in zip(orders,orders[5:]+orders[:5]):
  live=set();record=[inspect(live)]
  for op in order:
   apply(op);live.add(op)
   if op in 'BC'and {'B','C'}<=live:apply('H')
   record.append(inspect(live))
  for op in remove[::-1]:
   if op in 'BC'and {'B','C'}<=live:apply('H',True)
   apply(op,True);live.remove(op)
   record.append(inspect(live))
  trials.append(record)
assert len(states)==12 and entries(base)==d0
result=dict(states=states,legalInstallOrders=12,legalUndoOrders=12,restoredOriginal=12,checkedTransitions=96,
 dependency='B requires A. H binds B+C and is removed immediately before removing either B or C. K includes its game digest.',trials=trials)
dest.write_text(json.dumps(result,indent=2)+'\n')
print('install/undo orders',len(trials),'states',len(states),'all restored',states['D']['source'])
