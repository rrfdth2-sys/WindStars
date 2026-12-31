"""Final source and material audit. Validate sampled Web capsule clearance from the authored mesh."""
from pathlib import Path
import sys,runpy,json,hashlib,io,contextlib,collections,struct
assert __debug__
dry,base,candidate,cloud,public=[Path(p).resolve()for p in sys.argv[1:]]
g=Path(__file__).with_name('geometry.py')
assert hashlib.sha256(g.read_bytes()).hexdigest()=='ff0395159580594ae7dc6f8ba49c4b43e71842f60ee5c9f85822f9796dc8fad4'
buf=io.StringIO()
with contextlib.redirect_stdout(buf):e=runpy.run_path(str(g))
assert buf.getvalue().encode()==(base/'contact.json').read_bytes()
inventory,sha,digest,manifest=e['inventory'],e['sha'],e['digest'],e['manifest']
load=lambda f:json.loads(f.read_bytes())
receipt=load(base/'build.json')
A=e['s'];C=inventory(candidate/'coach');before=inventory(cloud/'brook/coach')
assert digest(A)==receipt['base']and digest(C)==receipt['source']and digest(before)==receipt['cloud']
assert A.keys()==C.keys()==before.keys()
assert [f for f in A if C[f]!=A[f]]==receipt['COnly']
assert [f for f in A if A[f]!=before[f]]==receipt['dryBankOnly']
assert set(f for f in A if C[f]!=before[f])=={'src/cartography/props.ts','src/perf-travel.ts'}
fixed=inventory(public)
views={'A':e['w'],'C':inventory(candidate/'CloudBrook-Private/web')}
for label,v in views.items():
 assert manifest(v)==receipt['web'+label]and fixed.items()<=v.items()
assert digest(inventory(dry/'CloudBrook-Private/runtime'))==digest(inventory(candidate/'CloudBrook-Private/runtime'))
assert len(inventory(dry/'CloudBrook-Private/runtime'))==17
dive=before['src/perf-travel.ts'].splitlines()
drylines=C['src/perf-travel.ts'].splitlines()
import difflib
signs=collections.Counter(x[0] for x in difflib.ndiff(list(map(bytes.decode,dive)),list(map(bytes.decode,drylines))))
pins=['src/cartography/world.json','src/physics.ts','src/character.ts','src/game.ts','src/controls.ts','src/main.ts','src/perf-travel.ts','package-lock.json']
assert all(C[k]==A[k]for k in pins)
rail=[k for k in A if k.startswith('src/')and any(w in k.lower()for w in ('rail','turnout','buffer','switch','interlock'))]
assert rail and all(C[k]==before[k]for k in rail)
assets=collections.Counter(Path(f).suffix for f in fixed)
assert len(fixed)==70 and assets['.glb']==39 and assets['.gltf']==5
r=dict(intactVsDryBank=sum(C[k]==A[k]for k in A),intactVsCloud=sum(C[k]==before[k]for k in A),
 scope=receipt['COnly'],dryBank=receipt['dryBankOnly'],dryBankAdded=signs['+'],dryBankRemoved=signs['-'],
 unchangedHashes={k:sha(C[k])for k in pins},runtimeFiles=17,allPublicIdentical=len(fixed),assetTypes=dict(sorted(assets.items())),
 authored=sha(A['src/cartography/world.json']),railFileNameSample=len(rail),
 pinnedRailSample=digest({k:C[k]for k in rail}),web={})
for a in 'AC':
 w=list(map(json.loads,(base/('web-'+a+'.jsonl')).read_bytes().splitlines()))
 frames=[v for v in w if v['kind']=='frame']
 gaps={k['step']:e['gap'](k['p'])for k in frames}
 assert min(gaps.values())>0
 r['web'][a]=dict(count=len(gaps),capsuleMinimumCappedAt10cm=round(min(gaps.values()),6),within3cm={str(k):round(v,6)for k,v in gaps.items()if v<.03})
print(json.dumps(r,indent=1,sort_keys=True))
