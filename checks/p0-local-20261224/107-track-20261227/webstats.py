"""Check the real high-quality launcher runs. Keep raw images, poses and recordings local."""
import sys,json,hashlib,math
from pathlib import Path
from collections import Counter
from PIL import Image,ImageChops
if not __debug__:raise SystemExit("use assertions")
L=Path(sys.argv[1]);H=Path(__file__).resolve().parent
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def data(p):return json.loads(p.read_bytes())
def clock(s):
 assert s and all(math.isfinite(y) and y>=0 for y in s)
 x=sorted(s)
 return dict(n=len(s),p50=round(x[math.ceil(.5*len(s))-1],3),p95=round(x[math.ceil(.95*len(s))-1],3),sumMs=round(sum(x),3))
def stats(r):return {k:clock([q[k] for q in r]) for k in ('total','solver','readMs')}
result={'order':'B,A','quality':2,'adaptive':False,'size':[480,300],'driver':sha(L/'entry.mjs'),'scope':'simulate(), physicsPipeline.step(), instrumented world reads inside simulate(). Overlap. Software rendering.'}
assert data(L/'identity.json')==data(H/'web-identity.json')
for v in 'AB':
 p=L/('web-'+v)
 d=data(p/'record.json');t=d['init'];x=d['steps'];rows=d['rows'];frames=d['frames']
 assert d['variant']=='test'+v and d['digest']==data(L/'identity.json')['test'+v]
 assert t['bodies']==1414 and t['colliders']=={'A':21793,'B':20419}[v] and t['active']==106 and t['total']==7784
 assert t['offline'] and t['quality']==2 and not t['adaptive'] and t['size']==[480,300] and 'SwiftShader' in t['gpu']
 assert t['old']==8 and t['bones']==65 and t['clips']==28 and t['buffers']==[True,True] and t['vehicles']==5 and t['lifts']==2
 assert t['prevented'] and not t['routable'] and t['switches']==2 and t['ground'] and t['probe'] and not t['debug']
 assert not d['errors'] and d['startSteps']==96 and len(rows)==len(frames)==23
 assert d['plan']==[['idle',4],['walk',14],['stop',5]] and all(q['solves']==1 and q['queries']>0 and q['in'][-1]==1/60 and q['out'][9] and not q['out'][10] and q['out'][11]==100 for q in x)
 assert rows[0]['yardHidden'] and not rows[-1]['yardHidden'] and rows[0]['anim']==rows[-1]['anim']=='idle' and any(r['anim']=='run' for r in rows)
 n=0
 for i,(r,fr) in enumerate(zip(rows,frames)):
  f=r['frame'];s=x[n:n+f['steps']];n+=len(s)
  assert r['old']==8 and r['ground'] and r['guard'] and r['receiver'] and r['alive'] and r['quality']==2 and r['scale']==t['size']
  assert f['serial']==d['startSerial']+i+1 and f['ownerSteps']==96+n and fr['n']==n
  assert f['steps']==f['fixed']==f['solverCalls']==len(s) and f['colliders']==t['colliders'] and f['active']==106 and f['pins'] and not f['fallback']
  assert all(q['label']==fr['flag']==r['label'] for q in s)
  assert abs(sum(q['solver'] for q in s)-f['solver'])<1e-4
  assert f['reads']-sum(q['queries'] for q in s)==89 and f['readMs']+1e-5>=sum(q['readMs'] for q in s)
  assert f['draw']>0 and f['tri']>0 and fr['lights']
 assert n==len(x) and all(sha(p/(label+'.png'))==digest for label,digest in d['images'])
 result[v]=dict(source=d['digest'],browser=d['browser'],frames=len(rows),counts=dict(Counter(q['label'] for q in x)),active=106,colliders=t['colliders'],
    bodies=1414,forge=7784,clips=28,bones=65,keys=8,guards=True,buffers=2,groundTicks=n,health=100,errors=0,hiddenAtStart=True,shownAtEnd=True,
    metrics=stats(x),readsWithinSteps=sum(q['queries'] for q in x),outsideReadsPerFrame=89,record=sha(p/'record.json'),screens=d['images'])
 if v=='A':orig=d;continue
 assert d['oldHash']==orig['oldHash'] and d['browser']==orig['browser']
 common=next((i for i,(a,b) in enumerate(zip(orig['steps'],x)) if any(a[k]!=b[k] for k in ('in','out','label','queries'))),min(len(x),len(orig['steps'])))
 aligned=next((i for i,(a,b) in enumerate(zip(orig['frames'],frames)) if a!=b),len(frames))
 assert common>0 and aligned>=4
 for a,b in zip(orig['rows'][:aligned],rows[:aligned]):
  assert all(a['frame'][k]==b['frame'][k] for k in ('draw','tri','programs','reads','steps','active'))
 result['samePrefix']={'steps':common,'frames':aligned,'equal':'Step inputs, outputs and read counts. Frame cameras, hero, scenery, draw, triangles and programs.'}
 for k in ('A','B'):result[k]['matchingPrefix']=stats((orig if k=='A' else d)['steps'][:common])
 result['images']={}
 for label in ('idle','walk','stop'):
  a,b=[Image.open(L/('web-'+k)/(label+'.png')).convert('RGB') for k in 'AB']
  assert a.size==b.size==(480,300)
  delta=ImageChops.difference(a,b)
  result['images'][label]=dict(changedPixels=sum(px!=(0,0,0) for px in (delta.get_flattened_data() if hasattr(delta,'get_flattened_data') else delta.getdata())),maxChannel=max(hi for low,hi in delta.getextrema()),total=480*300)
 assert result['images']['idle']['changedPixels']==0
 result['differentLengths']=len(x)!=len(orig['steps'])
(H/'web.json').write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n')
print(json.dumps(result['samePrefix']),result['images'])
