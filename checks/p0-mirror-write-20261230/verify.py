"""Audit all released evidence using Python alone. The original game and device are unnecessary."""
from pathlib import Path
import sys,csv,json,hashlib,math
sys.dont_write_bytecode=True
assert __debug__
here=Path(__file__).resolve().parent
read=lambda k:json.loads((here/k).read_bytes())
sha=lambda b:hashlib.sha256(b).hexdigest()
hashes={}
for row in (here/'SHA256SUMS').read_text().splitlines():
 digest,k=row.split('  ')
 assert k not in hashes and '/'not in k and sha((here/k).read_bytes())==digest,k
 hashes[k]=digest
assert set(hashes)=={p.name for p in here.iterdir()if p.is_file()and p.name!='SHA256SUMS'}
r=read('outcome.json');u=read('tiles.json');g=read('guard.json');t=read('types.json');p=read('provenance.json')
assert r['origin']==p['parent']=='90ccaa86d1f27ed7077ed4dc2593fc093ed9dd92'
assert p['tree']=='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
assert (p['sourceFiles'],p['pins'],p['flags'],p['entries'])==(861,87,57,101)
assert not p['privateGateDefault'] and not p['oldCacheOrStage']
assert p['duplicateRejected']and p['reverseAndReapply']and p['cameraSequences']==9
assert p['patch']==hashes['candidate.patch']==g['patch']
assert p['candidate']==t['candidate']and t['original']==p['originalFile']
assert t['strict'] and t['noEmit']and t['diagnostics']==0
assert r['camera']==p['camera']=='e0f31be143a0b5cca6d75a3f597927f1dd3e3fc366bdaee44037d43e0cd2de9d'
assert r['input']=='2291ab3f967a40d1577eef041bd3b3ce5528b892611971a0f02a47eb4de2482b'
assert r['metresPerRun']==27.53 and r['stepsPerRun']==600 and r['callbacksPerRun']==182 and r['quality']==2
assert g['keys']==70 and g['comparisons']==140 and g['direct']==g['maskedFallback']==70
assert g['passed'] and len(g['extra'])>=9 and g['bytes']==55709136 and g['randomWords']==2794444
assert g['queries']==218400 and g['roots']==97295 and g['changed']==69
assert g['geometry']=='24b1d8d2a88091d2cf788abedda1879d627feb69c26c98e9a8b0c93f1f030a4b'
assert g['plain']==u['hash']=='bca93dd33236d658c097a2cdb2b136622f8a6f5cbfe3754eae0d09dccc6993b7'
def metrics(values):
 s=sorted(values);assert len(s)>0 and min(s)>=0
 return {'n':len(s),'p50':round(s[(len(s)-1)//2]/1000,3),'p95':round(s[math.ceil(len(s)*.95)-1]/1000,3),'max':round(s[-1]/1000,3)}
def table(name):
 return [{k:(v if k in ('id','phase')else float(v))for k,v in row.items()}for row in csv.DictReader((here/name).open())]
def groups(rows):
 hot=rows[2:];enter=[x for x in hot if x['gNew']]
 return dict(cold=rows[:1],boundary=rows[1:2],hot=hot,enter=enter,turn=[x for x in enter if x['phase']=='swing'],walk=[x for x in enter if x['phase']!='swing'],other=[x for x in hot if not x['gNew']])
def stats(part):return {k:metrics(x[k]for x in part)for k in ('grass','host','hostWall','sim','eco','build','copy')}
bySide={'A':{},'B':{}}
reference=None
errors=0
for n in range(1,4):
 full=table(f'route-{n}.csv')
 assert len(full)==546
 block=[]
 for c in 'ABC':
  key=f'r{n}{c}';mode='B'if c=='B'else'A'
  rows=[x for x in full if x['id']==key]
  assert [x['i']for x in rows]==list(range(182))and sum(x['steps']for x in rows)==600
  inp=[[x[k]for k in ('phase','px','stick','steps','gNew','gDrop','uNew','gBytes')]for x in rows]
  if reference is None:reference=inp
  assert inp==reference
  assert sum(x['gBytes']for x in rows)==r['geometryBytesPerRun']
  assert sum(x['gBytes']for x in rows[2:])==r['hotGeometryBytesPerRun']==33360516
  assert sum(x['gNew']for x in rows)==126 and sum(x['gDrop']for x in rows)==77
  for i,x in enumerate(rows):
   assert x['masked']==0 and x['direct']==(x['gNew']if c=='B'else 0)
   assert x['alloc']==int(x['direct']>0)
   assert abs(x['host']-sum(x[k]for k in ('sim','follow','eco','grass')))<.003
   assert x['steps']==(6 if i<18 else 3)
  s=groups(rows)
  assert [len(v)for v in s.values()]==[1,1,180,10,6,4,170]
  assert [x['i']for x in s['turn']]==[4,6,8,10,12,14]
  assert [x['i']for x in s['walk']]==[58,114,123,167]
  for k,v in s.items():bySide[mode].setdefault(k,[]).extend(v)
  q={k:stats(v)for k,v in s.items()}
  block.append(q)
  stored=r['runs'][key]
  assert stored['side']==mode and stored['hotCPU']==q['hot']['host'] and stored['hotWall']==q['hot']['hostWall']
  for k in ('turn','walk','enter'):assert stored[k]==q[k]['grass']
  assert stored['peakRow']==max(s['hot'],key=lambda x:x['host'])['i']
  assert stored['mem']['peak']==[max(x[k]for x in rows)for k in ('rss','heap','external','arrays')]
 b=r['brackets'][n-1];assert b['index']==n
 fails=[]
 for name,change in b['deltasPct'].items():
  region,k,stat=name.split('.')
  a,y,z=[q[region][k][stat]for q in block]
  assert change==round((2*y/(a+z)-1)*100,2)
  if region=='hot'and stat in ('p95','max')and 2*y>a+z:fails.append(name)
 assert b['tailRegressions']==fails
 errors+=len(fails)
assert r['routeOnly']==('HOLD_OFF'if errors else'CPU_ONLY_OFF')
for side,q in bySide.items():assert {k:stats(v)for k,v in q.items()}==r['pooled'][side]
tiles=table('tiles.csv')
assert len(tiles)==110
allT={'A':[],'B':[]};all7={'A':[],'B':[]}
for name,run in u['runs'].items():
 blocks=[row for row in tiles if row['id']==name]
 assert [x['group']for x in blocks]==list(range(10))
 assert run['bytes']==sum(x['bytes']for x in blocks)
 assert run['peak']==[max(x[k]for x in blocks)for k in ('rss','heap','external','arrays')]
 times=[x['tile'+str(i)]for x in blocks for i in range(7)]
 seven=[x['groupCPU']for x in blocks]
 assert run['single']==metrics(times)and run['seven']==metrics(seven)
 assert run['v8Allocated']>0 and run['naturalGC']>=0
 if not name.startswith('warm'):
  allT[run['side']]+=times;all7[run['side']]+=seven
for k in 'AB':
 assert u['pooled'][k]['single']==metrics(allT[k]) and u['pooled'][k]['seven']==metrics(all7[k])
assert len(allT['A'])==420 and len(allT['B'])==210
px=read('pixels.json')
assert px['depth']==24 and px['msaa']==4 and px['size']==[844,390] and len(px['rows'])==12
assert sum(x['covered']for x in px['rows'])==1067034
assert all(q['left']==q['right'] and q['differentPixels']==0 for q in px['rows'])
gc=list(csv.DictReader((here/'gc.csv').open()))
for key,run in u['runs'].items():
 values=[e for e in gc if e['id']==key]
 assert sum(int(e['allocatedBytes'])for e in values)==run['v8Allocated']
 assert run['naturalGC']==len(values)-1 and [int(e['forcedEnd'])for e in values]==[0]*(len(values)-1)+[1]
 assert round(sum(float(e['pauseMs'])for e in values[:-1]),3)==run['naturalPauseMs']
verdict=read('decision.json')
assert verdict['decision']=='HOLD_OFF'and not verdict['defaultEnabled']and not verdict['deviceVerified']and verdict['browserRuns']==0
assert verdict['routeOnly']==r['routeOnly']
risks=['route_tail']if errors else []
for scale in ['single','seven']:
 for metric in ['p95','max']:
  if u['pooled']['B'][scale][metric]>u['pooled']['A'][scale][metric]:risks.append(f'{scale}_{metric}')
assert verdict['tailRisks']==risks and 'seven_p95'in risks and 'seven_max'in risks
worst=verdict['worstGroup']
assert worst['sameKeyOrder']and [worst[k]for k in ('group','withinGroup','ordinal','routeRow')]==[7,5,54,114]
for n in [1,2,3]:
 track=table(f'route-{n}.csv')
 for role in 'ABC':
  suffix=f'{n}{role}'
  f=next(v for v in track if v['id']=='r'+suffix and v['i']==114)
  g=next(v for v in tiles if v['id']=='u'+suffix and v['group']==7)
  assert g['bytes']==f['gBytes']==worst['bytes']==4091724
  expected=[round(value/1000,3)for value in [g['tile5'],g['groupCPU'],g['wall'],f['grass'],f['host']]]
  assert list(worst['observationsMs'][suffix].values())==expected
print(f"PASS {len(hashes)} file hashes, 9 fresh runs, 1638 callbacks, 5400 solves, 630 timing samples, 140 exact pairs, 12 pixel pairs. {verdict['decision']}")
