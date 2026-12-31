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
 for k in ('fault','state-proof','station-A','station-B'):emit(out/(k+'.json'),(src/(k+'.json')).read_bytes())
 proof=load(src/'confirmation/new/restore.json')
 name='WindStars-Mirror-K-870-DeckRead-HOLD-Private-20261231.zip'
 a,b=(src/name).read_bytes(),(src/'confirmation'/name).read_bytes()
 assert a==b and sha(a)=='ff1db2c801ba19336121ba759352d0708524064e1aa44234fb51aa1c1952816d'
 assert not (src/'types.log').read_bytes()
 emit(out/'restore.json',dump(dict(name=name,bytes=len(a),createdSha256=sha(a),independentReadSha256=sha(b),sameBytes=a==b,
   typeCheck=dict(command='node node_modules/typescript/bin/tsc --noEmit --pretty false',exitCode=0,diagnosticBytes=0),freshTree=proof)))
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
 p=data['P']
 assert p['qname']=={'rail intersectionWithShape':19314,'rail castRay':2664,'rail castRayAndGetNormal 0.26 true':864,
    'rail castRayAndGetNormal 0.3 false':216,'plan castRay':3996}
 assert p['narrow']=={'rail':888}
 assert all(not data[k]['qname'] for k in ('A1','B','A2'))
 assert len([x for x in p['causes']if x[2:6]==['rail','castRayAndGetNormal',.30,False]])==17
 assert [(r[0],r[1])for r in p['causes']if r[2]=='rail']==[(r[0],r[1])for r in p['builds']if r[2]=='rail']
 checkpoint=load(d/'restore.json')
 assert checkpoint['createdSha256']==checkpoint['independentReadSha256'] and checkpoint['sameBytes']
 fresh=checkpoint['freshTree']
 assert fresh['source']==lock['reference'] and fresh['candidate']==lock['trial']
 assert fresh['reverseForward'] and fresh['changes']==1 and fresh['candidateFiles']==870
 assert fresh['faultSha']==sha((d/'fault.json').read_bytes())
 assert sha((here/'deck.patch').read_bytes())==lock['patch']
 failure=load(d/'fault.json')
 assert failure['version']=='0.17.3'and failure['mismatch']==['raw-foreign']and len(failure['rows'])==40
 cases={(x['mode'],x['label']):x for x in failure['rows']}
 assert len(cases)==40
 for (mode,label),r in cases.items():
  a=cases['A',label]
  assert r['landing']==r['landingFull']==a['landing'] and r['full']==a['full']==a['after']
  if mode=='B' and label=='raw-foreign':
   assert r['after'] is None and r['full'][0]=='foreign' and .179<r['full'][1]<.181
  else: assert r['after']==r['full']
 proof=load(d/'state-proof.json')
 assert proof['omittedField']=='fullIndexes'and proof['untimed']
 u,w=proof['runs']
 assert u['withoutIndex']==w['withoutIndex'] and len(u['withoutIndex'])==37
 for s in (u,w):
  assert s['originalHashesMatch']and s['initialVisits']==0 and s['savedSpawn']['layer']=='L0'
 stations=[load(d/('station-'+k+'.json'))for k in 'AB']
 def control(v):return {k:x for k,x in v.items()if k not in ('m','duration','peakKiB')}
 assert control(stations[0])==control(stations[1])
 for s,r in zip(stations,['A1','B']):
  assert s['high'] and s['saveUnchanged'] and s['guards']==[5,2,[True,True]]
  assert s['m']==data[r]['m'] and s['end']==1221 and s['frames']==260
  assert [e[0]for e in s['events']]==['passenger','deploy','plate','aisle','bench','sit','seated','stand','exit','platform','retract','off']
 assert ref['m']==data['A2']['m']and ref['m']['observed']!=data['B']['m']['observed']
 headers=ref['headers'];seg=ref['seg']
 assert len(headers)==26 and len(seg)==21
 stable=lambda t:[v for k,v in zip(headers,t)if k not in ('deferred','stepBuild','explicit','demand','reads')]
 def record(a):return [a[k]for k in ('frame','phase','q','geom','fresh','p','props','carriers')]
 same=[stable(x)for x in ref['steps']]
 states=[record(r)for r in ref['rows']]
 def jump(j):return [j[k][:2]+j[k][3:]for k in ['before','after']]+[j['at']]
 detail={}
 for variant,v in data.items():
  assert v['m']['source']==lock['reference'] and v['m']['raw']=='029368e6c0c4ef63d3b366165e71f172850523d2460c030b5e493103d23f4917'
  assert v['m']['fixed']==70 and v['m']['flags']==57 and v['m']['files']==101 and v['m']['proof']==ref['m']['proof']
  assert v['headers']==headers and v['seg']==seg and v['fixture']==ref['fixture']
  assert v['loaded']==ref['loaded'] and v['first']==ref['first']
  assert len(v['loaded'])==63 and v['jump']['before'][0]==120 and v['jump']['after'][0]==121
  assert v['missing']==['__windstars_installed_build.json'] and v['version']=='v24.24.0'
  assert len(v['stamps'])==len(v['steps'])==222 and len(v['rows'])==37
  assert jump(v['jump'])==jump(ref['jump']) and v['jump']['at'][1]<0
  assert [stable(x)for x in v['steps']]==same,variant
  assert [record(x)for x in v['rows']]==states,variant
  if variant!='P':
   assert v['deck']==ref['deck'] and len(v['deck'])==216
   assert sum(x['state']!=y['state']for x,y in zip(v['rows'],ref['rows']))==(26 if variant=='B'else 0)
  for k in ['guard','regions','dock']:assert v['final'][k]==ref['final'][k]
  seal=v['final']['seal']
  assert {k:x for k,x in seal.items()if k!='fullIndexes'}=={k:x for k,x in ref['final']['seal'].items()if k!='fullIndexes'}
  assert seal['fullIndexes']==(10 if variant=='B'else 26)
  st=v['final']['regions']
  assert st['steps']==st['restored']==223 and st['bypass']==0 and st['indexed']==8206
  assert st['mesh']==6668 and st['shallow']==1538 and st['tiles']==2577
  assert seal['buffers']==[True,True]and not seal['fallback']
  assert v['final']['guard']['vehicles']==5 and v['final']['guard']['lifts']==2 and v['final']['guard']['fallbacks']==0
  for i,(x,t)in enumerate(zip(v['steps'],v['stamps'])):
   assert x[0]==i//6+1 and x[1]==i+1+(i>=120) and x[20:22]==[1,100]
   assert len(t)==6 and all(len(y)==len(seg)and min(y)>=0 for y in t[:4])
   assert abs(sum(t[0])-t[4])<=12 and abs(sum(t[1])-t[5])<=12
   assert t[2]==ref['stamps'][i][2]
   if variant!='B':assert x==ref['steps'][i] and t[3]==ref['stamps'][i][3]
  y={'routeThreadUs':v['routeCPU'],'routeWallUs':v['routeWall'],'simulationPerWall':round(223/60*1e6/v['routeWall'],6),
     'peakKiB':v['peakKiB'],'load1min':[v['load0'][0],v['load1'][0]],'menu':[v['jump']['cpu'],v['jump']['wall']],
     'indexes':seal['fullIndexes'],'maskAt':[v['steps'][i-1][11]for i in [1,120,121,222]],'visits':st['visits'],'phases':{}}
  for group,frames in groups.items():
   ids=[i for i,x in enumerate(v['steps'])if x[0]in frames]
   u=[v['stamps'][i]for i in ids];x=[v['rows'][i-1]for i in frames]
   part={'n':len(ids),'thread':stats([z[4]for z in u]),'wall':stats([z[5]for z in u]),
         'frameCPU':stats([r['cpu']for r in x]),'frameWall':stats([r['wall']for r in x]),
         'simCPU':stats([r['sim']for r in x]),'simGC':sum(r['simGC']for r in x),
         'queries':sum(sum(z[2])for z in u),'full':sum(sum(z[3])for z in u),
         'rail':stats([z[0][seg.index('rail')]for z in u]),
         'railBuildUs':sum(b[3]for b in v['builds']if b[0]in frames and b[2]=='rail'),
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
  delta[group]={k:[dmean(*w)for w in zip(*(x[k]for x in sides))]for k in ('thread','wall','frameCPU','frameWall','simCPU','solver','rail')}
 def distance(start,end):
  return round(sum(dist(x[22:25],y[22:25]) for x,y in zip(ref['steps'][start:end-1],ref['steps'][start+1:end])),5)
 common=dict(registered=sorted(set(x[2]for x in ref['steps'])),bodies=sorted(set(x[3]for x in ref['steps'])),
  active=sorted(set(x[5]for x in ref['steps'])),distance=[distance(0,120),distance(120,222)],
  air=[x[1]for x in ref['steps'] if not x[4]],steps=223,simSeconds=round(223/60,7),
  q=ref['final']['seal']['queries'],indexes=[data[r]['final']['seal']['fullIndexes']for r in runs[1:]],matchingStepHash=dig(same),matchingFrameHash=dig(states),stateWithoutIndex=dig(proof['runs'][0]['withoutIndex']),station=stations[0]['frameSha'],veto=failure['mismatch'])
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
