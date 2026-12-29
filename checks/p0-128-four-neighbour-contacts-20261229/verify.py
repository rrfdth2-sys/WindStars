"""Offline, no original game required. Recompute gameplay decisions and timed window totals."""
import csv,json,hashlib,math,statistics,sys
from pathlib import Path
assert __debug__
D=Path(__file__).resolve().parent
E=D.parent/'p0-128-four-native-stream-20261229'
Z=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else D
def sha(s):return hashlib.sha256(s).hexdigest()
def data(name):return json.loads((Z/name).read_bytes())
def table(name):
 with (Z/name).open()as f:return list(csv.DictReader(f))
def p(v):
 assert all(math.isfinite(x)and x>=0 for x in v)
 return statistics.median(v),sorted(v)[math.ceil(.95*len(v))-1]
if Z==D:
 for name,digest in data('checksums.json').items():
  assert sha((D/name).read_bytes())==digest,name
for name,digest in data('evidence.json')['scripts'].items():
 assert sha((D/name).read_bytes())==digest,name
proof=data('evidence.json')['proof']
assert (proof['types'],proof['node'],proof['rapier'])==('5.9.3','v24.24.0','0.17.3')
for name,rec in json.loads((D/'reversal.json').read_bytes()).items():
 assert rec['before']==rec['reversed']
 assert rec['applied']==proof['applied'].get(name,proof['core'])
def mark(m):
 assert m['registered']==m['indexed']
 assert m['streamedIndexed']==int(m['hot'])*200
 assert m['permanent']==354 and m['heads']==m['caps']==2
 assert m['visual']=='38a4e08f072084e90101e8a305858ded83c36f56e8aee7d478e63eec010c2471'
s=data('seams.json')
assert s['archive']=='5a36121b5060144bc0d9f84d1cd302645f14500ef9a3088729c1972fedddd40a'
if (E/'seams.csv').is_file():
 assert sha((E/'seams.csv').read_bytes())==s['archive']
 with (E/'seams.csv').open()as f:old=[r for r in csv.DictReader(f)if r['case']=='present-symmetric']
 assert sum(r['A91']!=r['B91']for r in old)==17
 assert sum(r['A91']=='1'and r['offset32']=='0'for r in old)==33
rs=table('seams.csv')
assert len(rs)==1728
assert [k['order']for k in s['runs']]==['forward','reverse','interleaved']
digests=set()
for c in s['runs']:
 assert [x['stage']for x in c['stages']]==['hot','cold','back']and not c['stats']['aborts']
 for g in c['stages']:
  mark(g['mark'])
  assert g['mark']['registered']==(483 if g['stage']=='cold'else 683)
  rows=[x for x in rs if x['order']==c['order'][0]and x['stage']==g['stage']]
  assert [(int(x['i']),int(x['dx32']))for x in rows]==[(i,d)for i in range(64)for d in [0,-1,1]]
  values=[]
  for r in rows:
   a=[json.loads(r[k])for k in ('i','dx32','ok','owner','gen','toi','ny')]
   i,d,ok,k,gen,t,y=a
   assert ok==int(d<=0)and k==1-ok and gen==1 and t==(.25 if ok else .21875) and (y>.77)==bool(ok)
   values.append(a)
  digest=sha(json.dumps(values,separators=(',',':')).encode())
  assert digest==g['digest'] and (g['supported'],g['offSeam'],g['legacyLost'],g['legacyGain'])==(64,128,0,31)
  digests.add(digest)
assert len(digests)==1

for run in s['runs']:
 st=run['stats'];local=st['local']
 assert st['native']['castRayAndGetNormal']==local['rays']==576
 assert local['localRay']==local['competing']==384 and local['solo']==192
 assert not local['fallback']
g=data('geometry.json')
mark(g['mark'])
d=g['compile']['data']
assert (d['faces'],d['ids'],d['cells'],d['links'],d['packedBytes'])==(7624,554,707,3256,203896)
assert (d['sharedEdges'],d['sharedFaces'],d['p50'],d['p95'],d['max'],d['overflow'])==(882,3528,3,12,19,0)
z=g['stats']
assert z['obligations']==24672 and z['acrossCells']==5242 and z['minimumSlack']>.0069
assert (z['faces'],z['sharedEdges'],z['incidences'])==(d['faces'],d['sharedEdges'],d['sharedFaces'])
assert [r['rank']for r in g['samples']]==[math.floor((i+.5)*882/12)for i in range(12)]
assert [r['rank']for r in g['samples']if r['protectedArea']]==[36,257,698,771]
for r in g['samples']:
 assert (r['reads']>1)==r['protectedArea']==bool(r['fallback']) and r['reads']>0
 assert 0<=r['tied']<=r['count'] and 0<=r['distance']<=.34
 if r['directProtected']:assert r['protectedArea']
print('Geometry',z,'Packed bytes',d['packedBytes'],'Seams 1728 checks, 9 matching digests, zero losses, 31 intended changes')
pairs=data('edges.json')
assert [p0['rev']for p0 in pairs]==[False,True]
for a in pairs:
 mark(a['mark'])
 assert a['list']==pairs[0]['list'] and a['native']==pairs[0]['native']
 assert len(a['list'])==12 and a['plant']==[True,False,False]
 assert [r[1]for r in a['list']]==[True,True,False,True,False,True,True,True,False,True,True,False]
 assert [r[2]for r in a['list']]==['level/level','cross-cell/lower','steep-first/wall','no-chain/middle','sensor/touch','equal-id/a','outside-band/first','seam/level',None,'border.level','border.level','border.wall']
 assert a['chosen']==min(a['native']) and a['local']['localCast']==1 and not a['local']['fallback']
h=data('physical.json')
assert [m['indexed']for m in h['marks']]==[555,355,555,355,555]
for m in h['marks']:mark(m)
assert h['invalidated']==200 and h['stats']['native']['castRayAndGetNormal']==600
assert h['stats']['local']['localRay']==1854 and not h['stats']['local']['fallback']
w=table('physical.csv')
assert [int(r['probe'])for r in w]==list(range(200))
assert h['archive']=='65176e950a2ad51e983ccf710caae6d434168143b3aff034645e1388ce0ce8c2'
S=D.parent/'p0-128-four-stable-hits-20261229'
if (S/'physical.csv').is_file():
 assert sha((S/'physical.csv').read_bytes())==h['archive']
 with (S/'physical.csv').open()as f:
  for row,old in zip(w,csv.DictReader(f),strict=True):
   assert all(row[k]==old[k] for k in ['probe','idDigest16','toi','nx','ny','nz','initial'])
   assert (row['direct']=='3')==(old['direct']=='4')
assert sum(r['direct']=='3'for r in w)==199
assert len({r['idDigest16']for r in w})==128
for r in w:
 assert 0<=float(r['toi'])<=.12 and (r['initial'],r['ray'],r['direct']) in [('1','2','3'),('1','1','1')]
veto=data('fallback.json')
assert len(veto)==11
assert {e['kind']for e in veto}=={'coverage','unclassified','extra-body','late','teleport','protected','range','dense','multi','actor','shape'}
for e in veto:
 assert e['stop']and e['held']==e['after']>=555 and e['guard']==e['local']['fallback']
 assert e['retired']==(e['kind']!='shape')
 delta=0 if e['kind']=='shape'else 201 if e['kind']in ['unclassified','late']else 200
 assert e['after']==e['before']+delta
 assert e['decision']==('supported'if e['kind']=='range'else 'blocked')
 if e['kind']=='late':
  assert e['alias']=={'rawAlias':True,'rawValid':False,'checked':False,'old':False,'copied':False,'fresh':'late'}
 if e['kind']in ['unclassified','protected','multi']:assert e['stop']=='uncertain-obstacle'
print('Physical probes',len(w),'three scans, 199 streamed winners and one permanent, 11 restored failure cases')
walk=data('walk.json')
assert len(walk)==2 and walk[0]['digest']==walk[1]['digest']
for a in walk:
 for m in a['marks']:mark(m)
 for n,r in zip([52,34],a['segments'],strict=True):
  assert n==r['count']==r['grounded']==r['supported']and r['wall']==0 and r['maxGap']<.06 and r['distance']>n*.044
ride=data('ride.json')
assert len(ride['cases'])==2 and len(ride['rows'])==36
for k in ('tie','side','near'):
 r=[x for x in ride['rows']if x['key']==k]
 assert len(r)==12 and len({a['selected']for a in r})==len({a['overlap']for a in r})==1
 assert len({a['oldOverlap']for a in r})==2
 if k=='tie':assert len({a['oldCast']for a in r})==2
 for a in r:
  best=min((i['t'],i['id'])for i in a['individual'])
  assert (a['travel']*4,a['selected'])==best and a['overlap']==k+'.a'
for x in ride['cases']:

 for m in x['marks']:mark(m)
 c=x['result'];st=x['steady']
 assert c['ids']==['brake.a'] and c['traceDigest']=='a380403e942e0db8d18e65e8e4a26e93df0004df1cf82725328fd1652bfa7fef'
 assert c['lastSpeed']==0 and c['why']=='OBSTACLE' and c['brake']=='brake' and c['n']==181 and 0<c['travel']<1.448
 assert x['stockReads']==36 and not st['local']['fallback']
 assert sum(st['native'].values())-x['stockReads']==st['local']['shells']==1371
 f=x['faults']
 if x['rev']:
  assert f['berth']==[[True]*4,[True,True,False,False],[False]*4,[True]*4]
  assert f['locks']['states']==[None,'s43.unowned-occupancy']+['s43.native-pin-or-support']*3+[None,'s43.native-observation-invalid']
  assert f['locks']['limits']==[None]+['m02.shaft.landing-not-locked']*7+[None]
 else:
  assert f['recall']['emptyStopsForPlayer']and f['recall']['passengerExcluded']and f['recall']['restore']
print('Walk',walk[0]['segments'],'Brake',ride['cases'][0]['result'])
runs=data('timing.json');samples=table('timing.csv')
assert [r['tag']for r in runs]==['A0','B0','B1','A1']and len(samples)==704 and len({r['traceDigest']for r in runs})==1
for row in runs:
 b=row['tag'].startswith('B')
 assert [e['load']for e in row['events']]==([False,True]if b else [])
 assert not row['stats']['aborts']and row['n']==176 and row['simSec']==176/60
 for m in row['marks']:mark(m)
 assert sum(w['after']['calls']-w['before']['calls']for w in row['windows'])==100
 assert not row['stats'].get('guard')
 if b:
  comp=row['stats']['compile'];loc=row['stats']['local']
  assert comp['data']['packedBytes']==215480 and comp['data']['overflow']==0 and comp['elapsedMs']>=0
  assert loc['rays']+loc['shells']==123 and loc['competing']==loc['localRay']==7 and loc['solo']==116
  assert not loc['localOverlap']and not loc['localCast']
  print(row['tag'],'compile ms',comp['elapsedMs'],'CPU us',comp['threadUs'],'unload and reentry ms',[a['totalMs']for a in row['events']])
 assert [m['indexed']for m in row['marks']]==[561,361 if b else 561,561]
 for leg in row['windows']:
  arr=[r for r in samples if r['run']==row['tag']and r['leg']==leg['name']]
  assert [int(r['i'])for r in arr]==list(range(leg['n']))
  assert sum(int(r['rebuilds'])for r in arr)==leg['after']['rebuilds']-leg['before']['rebuilds']
  assert all(int(r['registered'])==(361 if b and leg['name']=='near'else 561)for r in arr)
  assert sum(int(r['wallUs'])for r in arr)<=leg['wallMs']*1000+len(arr)*.5
  assert abs(sum(int(r['indexUs'])for r in arr)-(leg['after']['indexMs']-leg['before']['indexMs'])*1000)<=len(arr)*.5
 assert abs(sum(w['wallMs']for w in row['windows'])-row['loopMs'])<1e-6
 assert abs(row['progress']-row['simSec']*1000/row['loopMs'])<1e-6
for key in ['A0','B0','B1','A1','A','B']:
 rows=[r for r in runs if r['tag'].startswith(key)]
 s=[q for q in samples if q['run'].startswith(key)]
 t=sum(r['loopMs']for r in rows)
 legs=[w for r in rows for w in r['windows']]
 delta=lambda k:sum(w['after'][k]-w['before'][k]for w in legs)
 print(key,len(s),'wall us P50/P95',p([int(q['wallUs'])for q in s]),'ms wall, CPU',round(t,3),sum(w['threadUs']for w in legs)/1000,
       'sim s / real s',round(len(s)/60*1000/t,3),'queries',delta('calls'),'index updates',delta('rebuilds'))
print('HOLD. This isolated binding replay does not measure the full game or FPS.')
