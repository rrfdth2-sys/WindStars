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
edges=data('edges.json')['rows']
assert len(edges)==42
for x,y in zip(edges[:21],edges[21:]):
 assert not x['rev']and y['rev']and {**x,'rev':True}==y
 assert x['ok']==(x['expected']is not None)
 if x['ok']:assert x['selected']==x['label']+'/'+x['expected']and x['ny']>.77
print('Seams: 1728 checks, 9 equal digests, no support loss, 31 intentional gains vs original all-resident fixture. Additional cases:',len(edges))
h=data('physical.json')
assert [m['indexed']for m in h['marks']]==[555,355,356,556,555,355,555,355,555]
for m in h['marks']:mark(m)
assert h['oldInvalid']==200 and h['generation']==4
assert h['stale']=={'legacyAlias':True,'rawValid':False,'checkedAlias':False,'expiredToken':False,'oldObject':False,'copiedToken':False,'freshName':'fixture.late-blocker'}
assert abs(h['lateToi']-.9)<.0001 and h['deckToi']>h['lateToi']
w=table('physical.csv')
assert [int(r['probe'])for r in w]==list(range(200))
with (D/'roles.csv').open() as f:families={r['idDigest16']:r for r in csv.DictReader(f)}
assert len(families)==128
for r in w:
 record=families[r['idDigest16']]
 streamed=record['role'] in ('long-undisturbed-fern-belt-chord','visible-bearing-diagonal','cross-braced-load-path')
 assert int(record['streamed'])==int(streamed)
 assert [int(r[k])for k in ('initial','late','reentry','direct')]==([1,2,3,4]if streamed else[1,1,1,1])
assert sum(r['direct']=='4'for r in w)==199
assert all(0<=float(r['toi'])<=.12 for r in w)
print('Physical probes',len(w),'distinct winners',len({r['idDigest16']for r in w}),'generations 1..4')
veto=data('fallback.json')
assert len(veto)==len({e['kind']for e in veto})==9
for e in veto:
 assert e['oldRejected']and e['stop']and e['held']==e['after']>=555
 assert e['before']==(555 if e['kind']=='edited-member'else 355)
 if e['kind']in ['overflow','anonymous-obstacle','protected-obstacle']:assert e['decision']=='blocked'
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
 assert x['updated']['ids']==['brake.a']and x['updated']['traceDigest']==x['baseline']['traceDigest']
 assert x['updated']['lastSpeed']==0 and x['updated']['why']=='OBSTACLE' and x['updated']['brake']=='brake'
 assert x['player']['emptyStopsForPlayer']and x['player']['passengerExcluded']and x['player']['restore']
 for g in x['stages']:
  mark(g['marker'])
  assert g['report']==[[True]*4,[True,True,False,False],[False]*4,[True]*4]
  assert g['gates']['states']==[None,'s43.unowned-occupancy']+['s43.native-pin-or-support']*3+[None,'s43.native-observation-invalid']
  assert g['gates']['limits']==[None]+['m02.shaft.landing-not-locked']*7+[None]
print('Fallback',len(veto),'Walk',walk[0]['segments'],'Brake',ride['cases'][0]['updated'])
runs=data('timing.json');samples=table('timing.csv')
assert [r['tag']for r in runs]==['A0','B0','B1','A1']and len(samples)==704 and len({r['traceDigest']for r in runs})==1
for row in runs:
 b=row['tag'].startswith('B')
 assert [e['load']for e in row['events']]==([False,True]if b else [])
 assert not row['stats']['aborts']and row['n']==176 and row['simSec']==176/60
 for m in row['marks']:mark(m)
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
