"""Offline replay of the redacted check. With a private record, emit evidence.json first."""
import math,sys,json,hashlib
from pathlib import Path
if not __debug__:raise SystemExit('Enable assertions')
here=Path(__file__).resolve().parent
def read(name):return json.loads((here/(name+'.json')).read_bytes())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
modes=[read(n) for n in ('on','off','rollback')]
on,off,rev=modes
stock=read('census')
for m in modes:
 assert m['base']==stock['source'] and m['patch']==sha(here/'candidate.patch') and m['tsc'] and m['reverse']
 assert [m[k] for k in ('fixed96','storage','rejected','webCount','reachable')]==[70,30,6,101,29]
 assert m['runtime']==on['runtime']
assert off['web']==rev['web']==stock['web']!=on['web'] and off['identicalWeb'] and rev['identicalWeb']
assert rev['files']==853 and rev['source']==stock['source'] and not rev['changed'] and rev['launcher']==off['launcher']
assert set(on['changed'])==set(off['changed'])=={'src/main.ts','tools/m04-69.mjs','src/cartography/traffic.ts','src/cartography/cable-cabin.ts','src/cartography/transit112.ts'}
assert on['flags']==off['flags']+1 and on['effective']==off['effective']+1
assert read('round2')['verified'] and read('round1')['verified']
assert len(read('guards')['guards'])==26
def project(p):
 d=json.loads(p.read_bytes())
 assert not d['errors'] and not d['error'] and not d['pixelError'] and d['alive'] and not d['issues']
 assert 'SwiftShader' in d['init']['gpu'] and d['init']['offline'] and d['init']['ground'] and not d['init']['debug']
 d['recordSha256']=sha(p)
 d['init'].pop('avatar');d['init']['gpu']='SwiftShader'
 for f in [d['before'],d['after'],d['warmed'],*d['timing']]:
  assert math.hypot(f['pose'][0],f['pose'][2]-115)<.25
  del f['pose']
 return d
def q(a,p):return sorted(a)[math.ceil(len(a)*p)-1]
def rnd(n):return round(n,4)
def verify(d):
 assert not d['errors'] and not d['error'] and not d['pixelError'] and d['alive'] and not d['issues']
 assert [v[0] for v in d['chain'][-2:]]==['terrain','batch']
 assert all(len(v)==64 and all(c in '0123456789abcdef' for c in v) for v in [d['recordSha256'],d['oldHash']])
 assert d['digest']==on['web'] and d['paths']==['A','B','A'] and d['browser']==stock['browser']
 assert d['visits']==['reflection','main','grade'] and not any(d['previous'].values())
 init=d['init']
 assert init['gpu']=='SwiftShader' and init['world']=='风语草原' and init['offline'] and init['ground'] and init['old']==8
 assert init['quality']==2 and init['size']==[480,300] and not init['adaptive'] and init['buffers']==[True,True]
 assert init['prevented'] and not init['routable'] and init['cap']=='m02.ridge-link.run.end' and init['switches']==2
 assert init['vehicles']==5 and init['lifts']==2 and init['total']==7784 and init['bodies']==1414 and init['colliders']==21798
 assert init['bones']==65 and init['clips']==28 and not init['probe'] and not init['debug']
 first,last,ready=d['before'],d['after'],d['warmed']
 frames=d['timing']
 assert ''.join(f['path'] for f in frames)=='ABBABAABBAABABBA'
 seq=[first,last,ready,*frames]
 for f in seq:
  assert f['colliders']==init['colliders'] and f['active']==106 and f['programs']==first['programs']
  assert f['old']==8 and f['safe'] and f['ground'] and f['q']==2 and not f['adaptive']
  assert f['steps']==f['solverCalls']==f['fixed']==6 and f['pins'] and not f['fallback']
 for a,b in zip(seq,seq[1:]):
  count=2 if a is last else 1
  assert b['serial']-a['serial']==count and b['ownerSteps']-a['ownerSteps']==6*count
 for f in frames:
  assert f['order']==d['visits'] and math.isclose(sum(f['ms'].values()),f['submit'])
  assert 0<=f['submit']<=f['render']+.1<=f['frame']+.2 and f['tri']>5000000
 a,b,c=d['sides']
 totals=lambda side,k:sum(t[k] for t in side.values())
 assert last['draw']==sum(totals(s,'draw') for s in (a,b,c)) and last['tri']==sum(totals(s,'tri') for s in (a,b,c))
 passes={}
 for name,size in [('main',[480,300]),('reflection',[768,480]),('shadow',[1536,1536]),('grade',[480,300])]:
  x,y,z=a[name],b[name],c[name]
  assert d['compares'][name]['size']==size
  assert all(t['name']==name and t['tri']>0 and t['draw']>0 for t in (x,y,z))
  for t in (x,y,z):
   for field in ('rowHash','viewHash','pixelHash'):
    assert len(t[field])==64 and all(n in '0123456789abcdef' for n in t[field])
  assert all(len(set(t[k] for t in (x,y,z)))==1 for k in ('tri','count','rowHash','viewHash','transparent','water'))
  assert x['draw']==z['draw']==x['count'] and x['instances']==z['instances']==0
  assert x['draw']-y['draw']==y['instances']-y['groups']
  for t in (x,y,z):
   assert not t['errors'] and t['gl']==[t['groups']]*4 and t['checked']==41*t['instances']
   assert sum(t['sizes'].values())==t['groups']
   assert all(k.split('/')[0] in ('BoxGeometry','CylinderGeometry') and 2<=int(k.split('/')[-1])<=16 and n>0 for k,n in t['sizes'].items())
   assert sum(int(k.split('/')[-1])*n for k,n in t['sizes'].items())==t['instances']
  for pair,left,right in [('A1B',x,y),('A1A2',x,z),('BA2',y,z)]:
   flag=d['compares'][name][pair]
   assert (left['pixelHash']==right['pixelHash'])==(not any(flag.values()))
  passes[name]=dict(A=x['draw'],B=y['draw'],saved=x['draw']-y['draw'],tri=x['tri'],groups=y['groups'],instances=y['instances'],transparent=x['transparent'])
 assert b['main']['water']==1 and b['reflection']['water']==0 and not b['shadow']['groups'] and not b['grade']['groups']
 restored=read('valley')['shadow']
 assert sum(v['calls'] for v in restored.values())==stock['frames'][0]['passes']['shadow']['families']['valley/props + wildlife'][0]
 saved=totals(a,'draw')-totals(b,'draw')
 assert saved>250 and all(v['saved']>=0 for v in passes.values())
 for name in ('main','shadow','grade'):
  assert all(not any(d['compares'][name][key].values()) for key in ('A1B','A1A2','BA2'))
 reflection=d['compares']['reflection']
 for name in ('A1B','A1A2','BA2'):
  z=reflection[name]
  assert 0<=z['pixels']<=z['components']<=3*z['pixels'] and not z['alpha'] and not z['over1'] and z['peak']<=1 and z['sum']==z['components']
 rawExact=not any(reflection[key]['pixels'] for key in ('A1B','A1A2','BA2'))
 compare={}
 for k in ['submit','render','frame','sim','main','reflection','grade','draw','tri']:
  def measure(f):return f[k] if k in f else f['ms'][k]
  p={}
  for side in 'AB':
   v=[measure(f) for f in frames if f['path']==side]
   assert len(v)==8 and all(math.isfinite(x) and x>=0 for x in v)
   p[side]=dict(p50=rnd(q(v,.5)),p95=rnd(q(v,.95)),mean=rnd(sum(v)/len(v)),minimum=rnd(min(v)))
  deltas=[]
  for i in range(0,len(frames),2):
   u,v=sorted(frames[i:i+2],key=lambda f:f['path'])
   assert u['path']=='A' and v['path']=='B'
   deltas.append(rnd(measure(v)-measure(u)))
  p['BminusA']=deltas
  p['Bsmaller']=sum(x<0 for x in deltas)
  compare[k]=p
 # The WebGL hooks counted uploads of these original fixed-size arrays by identity.
 # This is API payload size. It does not estimate driver traffic or GPU work time.
 shapes={};pairs=0;tris=0
 for lane in b.values():
  for k,n in lane['sizes'].items():
   shape,size=k.split('/');size=int(size)
   pairs+=n if size==2 else 0
   tris+=n*size*{'BoxGeometry':12,'CylinderGeometry':32}[shape]
   shapes[shape]=shapes.get(shape,0)+n*size
 slots=16*totals(b,'groups')
 used=totals(b,'instances')
 cost=dict(fixedSlots=slots,usedSlots=used,fillPct=rnd(100*used/slots),pairs=pairs,
   matrixCalls=totals(b,'groups')*3,arrayArgumentBytes=slots*41*4,usedMatrixBytes=used*41*4,
   partsByGeometry=shapes,packedTriangles=tris,packedTrianglePct=rnd(100*tris/totals(b,'tri')))
 estimates=[]
 for f in stock['frames']:
  byTag={}
  for k,t in f['passes'].items():
   assert sum(r[0] for r in t['families'].values())==t['totals'][0]
   assert sum(r[1] for r in t['families'].values())==t['totals'][1]
   assert sum(r[1] for r in t['runs'])==t['target'][0]
   assert sum(r[1]-1 for r in t['runs'])==t['savings']
   for name,size,_,_ in t['runs']:
    assert name.startswith('connections/') and 1<=size<=16
    byTag[name]=byTag.get(name,0)+size-1
  assert sum(byTag.values())==f['estimatedSaving']
  estimates.append(dict(frame=f['tag'],families=byTag,total=sum(byTag.values())))
 return dict(scope='R8-96 Q2 offline SwiftShader, 1 source census / 1 feasibility session',
   recommendation='HOLD',rawExact=rawExact,mainShadowGradeExact=True,reflection=reflection,
   shadowHistoryUnchanged=True,original=totals(a,'draw'),candidate=totals(b,'draw'),saved=saved,
   fractionPct=rnd(100*saved/totals(a,'draw')),triangles=totals(b,'tri'),
   batches=totals(b,'groups'),instances=totals(b,'instances'),matrixComponents=totals(b,'checked'),
   passes=passes,batchCost=cost,stockEstimates=estimates,framesPerSide=8,method='nearest rank, P95=max for n=8, no outlier removal',timing=compare)
if __name__=='__main__':
 if len(sys.argv)==2:
  evidence=project(Path(sys.argv[1]));verify(evidence)
  print(json.dumps(evidence,indent=2,ensure_ascii=False))
 else:
  print(json.dumps(verify(read('evidence')),indent=2,ensure_ascii=False))
