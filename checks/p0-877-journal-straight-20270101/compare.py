"""Read-only comparison of the actual direct players and archived application traces."""
from pathlib import Path
import hashlib,sys,re,json,csv
if not __debug__:raise SystemExit('assertions must be enabled')
here=Path(__file__).resolve().parent
state,old,eco,prior,four=map(lambda p:Path(p).resolve(),sys.argv[1:])
def sha(b):return hashlib.sha256(b).hexdigest()
def h(p):return sha(p.read_bytes())
def js(p):return json.loads(p.read_bytes())
def manifest(w):
 return sha(json.dumps([dict(name=k,bytes=p.stat().st_size,sha256=h(p))for k,p in sorted(w.items())],ensure_ascii=False,separators=(',',':')).encode())
def files(d):
 q={}
 for p in d.rglob('*'):
  if p.is_file():
   assert not p.is_symlink()
   q[p.relative_to(d).as_posix()]=p
 assert len(q)==101
 return q
current=state/'merged'
app=current/'WindStars-Journal-Straight-20270101'
assert h(current/'files.json')=='c44f41c1b98a1c3ae019919be8336abe636a9e44d018be94526f7360d043c3be'
assert all(h(app/f)==v for f,v in js(current/'files.json').items())
merged=files(app/'web')
assert manifest(merged)==js(here/'build.json')['manifest']=='b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1'
a=files(eco/'WindStars-Journal-20270101/web')
b=files(old/'candidate/straight/web')
assert manifest(a)=='94f373cf6d12dc75ce3d63a56b2d94620ac70d517abde264e088aee502eb632b'
assert manifest(b)=='632e526ae914aebd2d3ef11fade772e1ce13e0e7a3fae42c3d5f3c5c1ba53f07'
def compare(other,expect):
 # Ignore only the actual named build outputs in import paths, never any attributes or numbers.
 def index(f):
  key=lambda k:re.sub(r'-[A-Za-z0-9_-]{8}\.(js|css)$',r'.\1',k)
  data={key(k):p for k,p in f.items()}
  assert len(f)==len(data)
  return data
 x,y=index(merged),index(other)
 assert x.keys()==y.keys()
 renamed={p.name:y[k].name for k,p in x.items()if p.name!=y[k].name}
 assert all(k.endswith('.js')and v.endswith('.js')for k,v in renamed.items())
 same=0;refs=[];changed=[]
 for k,p in sorted(x.items()):
  new=p.read_bytes();past=y[k].read_bytes()
  if new==past:same+=1;continue
  assert k.endswith('.js')or k=='index.html'
  tst=new
  for u,v in renamed.items():tst=tst.replace(u.encode(),v.encode())
  if tst==past:refs.append(k)
  else:changed.append(k)
 assert changed==[expect]
 return dict(originalWeb=manifest(other),rawEqual=same,onlyBuiltReferences=refs,otherDifferences=changed,
             affectedOld=h(y[expect]),affectedNew=h(x[expect]),allCompared=len(x),renamed=len(renamed))
delta=compare(a,'assets/m02-unified-yard.local.js')
reverse=compare(b,'assets/index.js')
def testSource(t):
 g=hashlib.sha256()
 for k in sorted(p.relative_to(t).as_posix()for p in t.rglob('*')if p.is_file()and p.relative_to(t).parts[0]!='node_modules'):
  g.update(k.encode()+b'\0'+(t/k).read_bytes()+b'\0')
 return g.hexdigest()
source=js(here/'source.json')
assert testSource(current/'source/coach')==source['source']
assert testSource(eco/'source/coach')==source['journalSource']
assert testSource(old/'candidate/source')=='2079f1a414faece7f25c91ef515e771f24204d009482bba1ce07bf369d18fc6f'
original=old/'station-B/station.json'
assert h(original)=='f2ebd048b59cb8f2c3f88aa3730fd13e01c48038a0974741a00046e680ebc2e0'
u=js(original);v=js(state/'station/station.json')
track='assetSet end events final frameSha frames guards high initialSnap inputSha inputs missing probes recovery sameHandles saveUnchanged slotHash start steps vehicle waits'.split()
assert all(u[k]==v[k]for k in track)
assert h(old/'B/route.json')=='8e0c250309831952a0cd4b8c8d8b6160d8f009393f0eb267ae8fcef704a28ce9'
r=js(old/'B/route.json');t=js(state/'travel/route.json')
assert t['frames']==r['frames']and t['actions']==r['actions']
assert all(t['evidence'][k]==v for k,v in r['evidence'].items()if k!='ray')
assert js(state/'travel/proof.json')['parts']==js(old/'B/proof.json')['parts']
assert [s[:3]for s in t['solves']]==[s[:3]for s in r['solves']]
assert t['boundaries']==js(state/'travel/boundaries.json')
assert h(four/'smoke.jsonl')=='268eba845464216bb1c845ffd2b1b876ca486178541ab885c9fec7a997b99cf8'
def sample(p):return next(x for x in map(json.loads,p.read_bytes().splitlines())if x['tag']=='frame'and x['n']==54)
baseline=sample(four/'smoke.jsonl');first=sample(here/'boot-only.jsonl')
assert {k for k in baseline if baseline[k]!=first[k]}=={'ms','time','colliders'}
assert baseline['colliders']-first['colliders']==262
assert baseline['drawn']==first['drawn']==[4884,6818242]
head=js(prior/'guarded.json')['report']['runningHead']
assert head['n']==366==head['a']==head['b']and head['lost']==head['role']==head['maxDeltaM']==0
row,=[x for x in csv.DictReader((prior/'roles.csv').read_text().splitlines())if x['owner']=='exchange'and x['role']=='steel']
assert [int(row[k])for k in ('meadow_registered','meadow_masked','meadow_solverOn')]==[366,13,353]
result=dict(source=source['source'],web=manifest(merged),filesSHA=h(current/'files.json'),directBytes=sum((app/k).stat().st_size for k in js(current/'files.json')),
  journalDelta=delta,straightDelta=reverse,
  verifiedPrior={'commit':'4208958aa391b6db0352c521cf81d598f09e17ec','oldStation':h(original),'oldTravel':h(old/'B/route.json'),'oldStaticTest':h(prior/'guarded.json'),'oldHeads':head,'registeredHeads':366,'solverHeadsInOriginalMeadow':353},
  preservedStationFields=track,sameStationSamples=len(v['steps']),sameRouteSamples=len(t['frames']),sameSolverSequence=len(t['solves']),unchangedNonBed=t['evidence']['others'],sameOriginalRenderInstances=t['evidence']['instances'],
  webControl={'commit':'b4d8f4481846e455cf4e84c9729c1af9dcc6a744','log':h(four/'smoke.jsonl'),'baseline':baseline,'equalExcept':['time','ms','colliders'],'new':first['colliders']})
print(json.dumps(result,ensure_ascii=False,indent=1))
