"""Pack and re-read the native records. No game or private files needed for the default check."""
from pathlib import Path
from math import ceil,dist
from collections import Counter
import json,hashlib,sys
assert __debug__
here=Path(__file__).resolve().parent
runs=('P','A1','B','A2')
sha=lambda b:hashlib.sha256(b).hexdigest()
load=lambda p:json.loads(p.read_bytes())
dump=lambda x:(json.dumps(x,indent=1,ensure_ascii=False)+'\n').encode()
lock=load(here/'trial-lock.json')
def emit(p,blob):
 if p.exists():assert p.read_bytes()==blob,p
 else:
  with p.open('xb')as w:w.write(blob)
def pack(src,out):
 assert not out.exists()
 out.mkdir(mode=0o700)
 sums={}
 for run in runs:
  b=(src/f'{run}.json').read_bytes()
  assert not any(v in b for v in [b'/workspace/',b'/home/',b'libfile_',b'file:///'])
  assert b.count(b',"stamps":')==b.count(b',"builds":')==1
  head,end=b.split(b',"stamps":')
  times,tail=end.split(b',"builds":')
  emit(out/f'{run}.json',head+b',"builds":'+tail)
  emit(out/f'{run}-times.json',times+b'\n')
  sums[run]=sha(b)
 emit(out/'original-hashes.json',dump(sums))
 for k in ('type','proof'):emit(out/(k+'.json'),(src/(k+'.json')).read_bytes())
def read(d,r):
 raw=(d/f'{r}.json').read_bytes()
 times=(d/f'{r}-times.json').read_bytes()
 assert times[-1:]==b'\n'
 b=raw.replace(b',"builds":',b',"stamps":'+times[:-1]+b',"builds":')
 assert sha(b)==load(d/'original-hashes.json')[r]
 return json.loads(b)
def stats(a):
 v=sorted(a)
 return [sum(a),v[ceil(.50*len(v))-1],v[ceil(.95*len(v))-1],v[-1]]
def dmean(a,b,c):return round((2*b/(a+c)-1)*100,3) if a+c else None
def dig(a):return sha(json.dumps(a,separators=(',',':'),ensure_ascii=False).encode())
groups={'all':list(range(1,38)),'warm':list(range(1,7)),'surface':list(range(7,21)),
 'landing':[21,22,23],'depth':list(range(24,38)),'idle':[7,8,9,10,24,25,26,27],
 'moving':list(range(11,18))+list(range(28,35))}
groups['steady']=groups['surface']+groups['depth']
def analyze(d):
 data={r:read(d,r)for r in runs}
 ref=data['A1']
 assert data['P']['qname']=={'rail intersectionWithShape':70152,'rail castRay':2664,'rail castRayAndGetNormal':1080,'plan castRay':6660}
 assert all(not data[k]['qname'] for k in ('A1','B','A2'))
 checkpoint=load(here/'restore.json')
 assert checkpoint['createdSha256']==checkpoint['independentReadSha256'] and checkpoint['sameBytes']
 assert checkpoint['freshTree']['source']==lock['source'] and checkpoint['freshTree']['variant']==lock['variant']
 assert checkpoint['freshTree']['forwardReverseForward'] and checkpoint['freshTree']['deltaFiles']==1
 assert checkpoint['privateBuild']['source']==lock['variant'] and checkpoint['fixedByteMatches']==70
 assert sha((here/'nested.patch').read_bytes())==lock['patch']
 ty=load(d/'type.json')
 assert ty['errors']==0 and ty['digest']==lock['variant'] and ty['noEmit']
 small=load(d/'proof.json')
 assert small['rapier']=='0.17.3'
 a,b=small['tests']
 assert a['actor']==b['actor'] and len(a['proof'])==len(b['proof'])==16
 for smallrun in [a,b]:
  f=smallrun['final']
  assert f['steps']==44 and f['bypass']==3 and f['restored']==41 and f['invalidated']==2
  assert .14<smallrun['late']<.16 and .94<smallrun['direct']<.96
 assert b['final']['peak']>a['final']['peak']
 assert data['A1']['m']==data['A2']['m'] and ref['m']['observed']!=data['B']['m']['observed']
 headers=ref['headers'];seg=ref['seg']
 assert len(headers)==26 and len(seg)==21
 stable=lambda t:[v for k,v in zip(headers,t)if k not in ('mask','activated')]
 def record(a):return [a[k]for k in ('frame','phase','q','indices','state','geom','fresh','p','props','carriers')]
 same=[stable(x)for x in ref['steps']]
 states=[record(r)for r in ref['rows']]
 jump=lambda j:{k:j[k]for k in ('before','after','at')}
 detail={}
 for variant,v in data.items():
  assert v['m']['source']==lock['source'] and v['m']['raw']==load(here.parent/'p0-meadow-source-20261231/recovery.json')['web']
  assert v['headers']==headers and v['seg']==seg and v['fixture']==ref['fixture']
  assert v['loaded']==ref['loaded'] and v['first']==ref['first']
  assert len(v['loaded'])==63 and v['jump']['before'][0]==120 and v['jump']['after'][0]==121
  assert v['missing']==['__windstars_installed_build.json'] and v['version']=='v24.24.0'
  assert len(v['stamps'])==len(v['steps'])==222 and len(v['rows'])==37
  assert jump(v['jump'])==jump(ref['jump']) and v['jump']['at'][1]<0
  assert [stable(x)for x in v['steps']]==same,variant
  assert [record(x)for x in v['rows']]==states,variant
  assert v['final']['guard']==ref['final']['guard'] and v['final']['seal']==ref['final']['seal']
  assert v['final']['local']==ref['final']['local']
  st=v['final']['regions']
  assert st['steps']==st['restored']==223 and st['bypass']==0 and st['indexed']==9580
  assert st['mesh']==6668 and st['shallow']==2912 and st['tiles']==2577
  assert v['final']['seal']['buffers']==[True,True] and not v['final']['seal']['fallback']
  assert v['final']['guard']['vehicles']==5 and v['final']['guard']['lifts']==2 and v['final']['guard']['fallbacks']==0
  for i,(x,t)in enumerate(zip(v['steps'],v['stamps'])):
   assert x[0]==i//6+1 and x[1]==i+1+(i>=120) and x[20:22]==[1,100]
   assert len(t)==6 and all(len(y)==len(seg)and min(y)>=0 for y in t[:4])
   assert abs(sum(t[0])-t[4])<=12 and abs(sum(t[1])-t[5])<=12
   assert t[2:4]==ref['stamps'][i][2:4]
   if variant!='B':assert x==ref['steps'][i]
   else:assert x[11]>=ref['steps'][i][11] and x[12]<=ref['steps'][i][12]
  y={'routeThreadUs':v['routeCPU'],'routeWallUs':v['routeWall'],'simulationPerWall':round(223/60*1e6/v['routeWall'],6),
     'peakKiB':v['peakKiB'],'load1min':[v['load0'][0],v['load1'][0]],'menu':[v['jump']['cpu'],v['jump']['wall']],
     'maskAt':[v['steps'][i-1][11]for i in [1,120,121,222]],'visits':st['visits'],'phases':{}}
  for group,frames in groups.items():
   ids=[i for i,x in enumerate(v['steps'])if x[0]in frames]
   u=[v['stamps'][i]for i in ids];x=[v['rows'][i-1]for i in frames]
   part={'n':len(ids),'thread':stats([z[4]for z in u]),'wall':stats([z[5]for z in u]),
         'frameCPU':stats([r['cpu']for r in x]),'frameWall':stats([r['wall']for r in x]),
         'simCPU':stats([r['sim']for r in x]),'simGC':sum(r['simGC']for r in x),
         'queries':sum(sum(z[2])for z in u),'full':sum(sum(z[3])for z in u),
         'solver':stats([z[0][seg.index('solve')]for z in u])}
   y['phases'][group]=part
  detail[variant]=y
 costs={}
 for name,v in data.items():
  rows=[]
  for group in ['surface','depth','steady']:
   ids=[i for i,x in enumerate(v['steps'])if x[0] in groups[group]]
   for k,label in enumerate(seg):
    times=[v['stamps'][i]for i in ids]
    rows.append([group,label,*stats([z[0][k] for z in times]),*stats([z[1][k] for z in times]),
                 sum(z[2][k] for z in times),sum(z[3][k]for z in times)])
  costs[name]=rows
 delta={}
 for group in groups:
  sides=[detail[k]['phases'][group] for k in ('A1','B','A2')]
  delta[group]={k:[dmean(*w)for w in zip(*(x[k]for x in sides))]for k in ('thread','wall','frameCPU','frameWall','simCPU','solver')}
 def distance(start,end):
  return round(sum(dist(x[22:25],y[22:25]) for x,y in zip(ref['steps'][start:end-1],ref['steps'][start+1:end])),5)
 common=dict(registered=sorted(set(x[2]for x in ref['steps'])),bodies=sorted(set(x[3]for x in ref['steps'])),
  active=sorted(set(x[5]for x in ref['steps'])),distance=[distance(0,120),distance(120,222)],
  air=[x[1]for x in ref['steps'] if not x[4]],steps=223,simSeconds=round(223/60,7),
  q=ref['final']['seal']['queries'],indexes=ref['final']['seal']['fullIndexes'],matchingStepHash=dig(same),matchingFrameHash=dig(states))
 report=dict(units='us, [sum,nearest rank p50,p95,max], delta % to mean of A1 and A2',common=common,runs=detail,delta=delta)
 tables='run,window,segment,cpu_us,p50_cpu,p95_cpu,max_cpu,wall_us,p50_wall,p95_wall,max_wall,queries,full_updates\n'
 for k,ary in costs.items():
  for row in ary:tables+=','.join(map(str,[k,*row]))+'\n'
 return {'summary.json':dump(report),'segments.csv':tables.encode()}
if __name__=='__main__':
 if len(sys.argv)==4 and sys.argv[1]=='--pack':
  src,d=(Path(v).resolve()for v in sys.argv[2:])
  pack(src,d)
  for k,b in analyze(d).items():emit(d/k,b)
 else:
  d=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else here
  for k,b in analyze(d).items():assert (d/k).read_bytes()==b,k
 print('verified',load(d/'summary.json')['common'])
