"""Independent public replay of timing arithmetic, control checks and scope. No game, binary or network."""
import csv,hashlib,json,math,re,sys
from pathlib import Path
assert __debug__
p=Path(__file__).resolve().parent
def get(k):return json.loads((p/k).read_bytes())
def checked(b):return hashlib.sha256(b).hexdigest()
def matches(x):return bool(re.fullmatch('[0-9a-f]{64}',x))
def eq(a,b):assert abs(float(a)-float(b))<=.000003,(a,b)
def rows(name):
 with (p/(name+'.csv')).open(newline='')as h:return list(csv.DictReader(h))
def sub(v,a):return [r for r in v if r['arm']==a]
sums=(p/'SHA256SUMS').read_text().splitlines()
names=set()
for line in sums:
 h,f=line.split('  ');assert f not in names and Path(f).name==f and matches(h)
 assert (p/f).is_file()and not (p/f).is_symlink()and checked((p/f).read_bytes())==h,f
 names.add(f)
assert {f.name for f in p.iterdir()if f.is_file()}==names|{'SHA256SUMS'}
assert all(Path(f).suffix in ('.csv','.json','.ts','.py','.mjs','.md','.sh')and (p/f).stat().st_size<40000 for f in names)
a=get('observed.json');g=get('guards.json');n=get('negatives.json')
b=get('budget.json');w=get('window.json');t=get('types.json')
assert b['diskAvailable']>128*2**20 and b['memAvailable']>b['priorMaxRSS']+512*2**20
assert b['maxInflightCells']==2 and b['activeWindows']==1 and w['indexBytes']==4194
assert len(w['cells'])==49 and sum(r['bytes']for r in w['cells'])==w['bytes']==b['oneRaw']==30391784
assert sum(r['geometry']for r in w['cells'])==28036680
for i,c in enumerate(w['cells']):
 assert c['id']==i and c['bytes']==160+32*c['groups']+c['geometry']
 assert c['groups']<=1560 and c['geometry']%84==0 and 3120<=c['random']<=23400
 assert all(matches(c[k]) for k in ('packet','data','roots','randomDigest'))
source=(p/'archive.ts').read_text()
assert t['pin']==w['pin'] and w['pin']in source and t['epoch']==w['epoch']and w['epoch']in source
assert 'VITE_WS_PRIVATE_K_BAKE_WINDOW==="1"'in source and 'VITE_WS_PRIVATE_K_BAKE_EPOCH===epoch13'in source
assert 'XMLHttpRequest'not in source and 'await fetch('in source and 'Promise.all([lane(),lane()])'in source
assert 'await episode13.done'not in (p/'patch.py').read_text()
assert t['strict']and t['noEmit']and t['diagnostics']==0 and t['reversible']and t['duplicateRejected']
assert g['overlay']==t['candidate']and g['material']==w['material']and g['reference']==w['cells'][0]['data']
assert all(g[k]for k in ['hidden','duplicate','closeCancelled','selectedKept','qualityFallback','earlyAbort','maskExact','rollback','release'])
assert g['noRetryCalls']==1 and g['retained']==0
assert g['mask']['kept']+g['mask']['removed']==w['cells'][0]['groups']and g['mask']['after']<g['mask']['before']
assert len(g['attempts'])==8
for r in g['attempts']:
 assert r['hits']==int(r['mode']=='normal') and r['fallback']==1-r['hits']
 assert r['broken']==int(r['mode']not in ['normal','stall'])
assert a['source']=='437291b92faa19561ae6b32c5e95fe442f11acd1'and a['runs']==1 and not a['enabled']
assert a['geometryEqual']and all(a[k]=='NOT RUN'for k in ['web','android','apkEntry','physicalColdRead'])
f=rows('frames');m=rows('marks');d=rows('intervals');geo=rows('geometry');ready=rows('ready')
assert len(f)==66 and len(geo)==18 and len(d)==3 and len(m)==185
assert [r['arm']for r in d]==list(a['arms'])==['A1','B','A2']
for j,agg in enumerate(d):
 arm=agg['arm'];o=a['arms'][arm];h=o['host'];ep=o['loader'];io=o['adapter']
 x=sub(f,arm);marks=sub(m,arm);z={r['tag']:r for r in marks}
 assert len(z)==len(marks)and len(x)==22
 assert h['quality']==2 and not h['adaptive']and not h['mount']and not h['saved']and h['capsule']and h['grounded']
 assert h['step']==1/60 and h['total']==7784 and h['paused']==9 and h['ordinary']=='interrupted'and h['interruptedRows']==3
 assert h['origin']and h['dest']and h['layer']and h['confirm']['steps']==1 and h['confirm']['queries']==32
 assert o['cameraTurnedAndReturned']and o['sameActor']and o['clockUs']['calls']==257
 assert all(o[k]['buffers']==[True,True]for k in ['readyState','finalState'])
 assert o['finalState']['steps']-o['readyState']['steps']==24
 assert all(v['pages']==7447 and v['files']==50 and v['resident']<=v['pages']for v in o['memoryPages'])
 for i,r in enumerate(x):
  assert int(r['i'])==i and int(r['step1'])-int(r['step0'])==int(r['count'])==int(r['solves'])
  assert r['pins']=='1'and r['fallback']=='0'and int(r['gtotal'])==49 and int(r['utotal'])==25
  assert int(r['genter'])==int(r['original'])+int(r['restore'])
  assert int(r['restore'])==0 or (arm=='B'and i==16)
  if i>0:
   assert int(r['step0'])-int(x[i-1]['step1'])==int(i==16)
   if i!=16:eq(float(r['stampMs'])-float(x[i-1]['stampMs']),r['gapMs'])
  if i>=16:
   assert int(r['genter'])==int(r['gleave'])==[49,0,7,0,7,0][i-16]
   assert int(r['uenter'])==int(r['uleave'])==[25,0,5,0,5,0][i-16]
   assert r['grounded']=='1' and int(r['count'])==6 and int(r['queries'])==(770 if i==16 else 785)
   assert int(r['active'])==132 and int(r['registered'])==19662
   if i>16:
    tail=h['traceTail'][i-17]
    assert tail['fixed']==tail['solves']==6 and tail['queries']==785 and tail['owner']==int(r['step1'])
  for k in ['wall','thread']:
   suffix='Ms'if k=='wall'else'CpuMs'
   assert sum(float(r[q+suffix])for q in ['sim','other','eco','grass'])<=float(r[k+'Ms'])+.005
 for key,u,v in [('tabToClick','tab','click'),('tabToStable','tab','end17'),('mapToStable','map','end17'),
    ('clickToGrounded','click','end16'),('confirmEndToGrounded','confirmed','end16'),('clickToStable','click','end17'),
    ('tabToReturn','tab','end21'),('tabToDrained','tab','drained')]:
  for label,clock in [('Ms','ms'),('CpuMs','threadMs'),('ProcMs','processMs')]:
   eq(agg[key+label],float(z[v][clock])-float(z[u][clock]))
 for k,v in [('firstMs','wallMs'),('firstCpuMs','threadMs'),('firstGrassMs','grassMs'),('firstGrassCpuMs','grassCpuMs'),
   ('hits','restore'),('original','original'),('entered','genter')]:eq(agg[k],x[16][v])
 eq(agg['confirmMs'],h['confirm']['wall']/1e3);eq(agg['confirmCpuMs'],h['confirm']['thread']/1e3)
 eq(agg['firstIntervalMs'],x[17]['gapMs'])
 eq(agg['turnMaxIntervalMs'],max(float(r['gapMs'])for r in x[18:]))
 eq(agg['turnMaxCallbackMs'],max(float(r['wallMs'])for r in x[18:]))
 for label,tag in [('Before','tab'),('Stable','end17'),('End','drained')]:eq(agg['peak'+label],z[tag]['hwm'])
 for k in ['rss','buffers']:eq(agg[k+'PreDelta'],int(z['click'][k])-int(z['tab'][k]))
 assert int(agg['peakEnd'])==max(int(r['hwm'])for r in marks)
 assert all(int(r['hwm'])>=int(r['rss'])for r in marks)
 for i,row in enumerate(sub(geo,arm)):
  assert row=={**geo[i],'arm':arm}and int(row['i'])==16+i
  assert int(row['gseen'])==49 and int(row['useen'])==25
  assert int(row['matched'])==int(row['overlap'])==(42 if i in (2,3)else 49)
  assert row['ginside']==('3' if i in (2,3)else'7')
  if i not in(2,3):assert row['sorted']==geo[0]['sorted']and row['gvisible']==geo[0]['gvisible']
 if arm!='B':
  assert ep is None and not io['requests']and agg['requestToStableMs']==''
  continue
 assert ep['hits']==ep['nSelect']==ep['nFirst']==len(ready)==17
 assert ep['misses']==32 and ep['errors']==ep['broken']==0 and not ep['indexFailed']
 assert ep['held']==ep['inflight']==io['open']==io['readsLive']==0
 assert io['peakOpen']==io['peakRead']==2 and io['opened']==io['finished']==io['requests']==1+ep['started']
 assert io['fsBytes']>=ep['read'] and io['fsBytes']<=w['bytes']+4194
 assert ep['start']<=io['firstRequest']<=io['firstBytes']<=ep['index']<ep['select']<ep['stop']<=ep['settle']
 eq(agg['prepToStableMs'],float(z['end17']['ms'])-ep['start'])
 eq(agg['requestToStableMs'],float(z['end17']['ms'])-io['firstRequest'])
 assert sorted(int(v['id'])for v in ready)==list(range(17))
 for v in ready:
  assert int(v['bytes'])==w['cells'][int(v['id'])]['bytes']
  assert ep['index']<=float(v['start'])<=float(v['received'])<=float(v['verified'])<=ep['select']
 assert sum(int(v['bytes'])for v in ready)==int(z['click']['held'])
 assert ep['peak']==int(z['click']['held'])+int(z['click']['inflight'])
 assert all(int(z[k]['held'])==0 for k in ('end16','end17','end21','drained'))
 assert int(z['end21']['inflight'])>0 and int(z['drained']['inflight'])==0
assert geo[0]['gdigest']=='323f57b9028f5d968f0a822b6649c3a9b83973ca91124200606d9ef601e673ea'
assert n['fieldOnly']and n['arrivalSpy']and n['negativeRuns']==2
c=n['cancel'];fast=n['fast']
assert c['ready']==1 and c['hits']==c['fallback']==c['held']==c['landings']==c['warps']==0
assert c['opened']and c['unchanged']and c['clickMs']+c['reopenMs']<c['drainedMs']
assert fast['ready']==fast['atTake']==fast['hits']==fast['restore']==4
assert fast['fallback']==fast['original']==45 and fast['equal']==49 and fast['landings']==fast['warps']==1
assert fast['held']==fast['inflight']==fast['broken']==fast['open']==0
for k in ['tabToStableMs','tabToStableCpuMs','firstGrassMs','clickToGroundedMs','turnMaxIntervalMs','peakEnd','tabToStableProcMs']:
 vals=[float(r[k])for r in d]
 print(k,' / '.join('%.3f'%(v/(2**20 if k=='peakEnd'else 1))for v in vals),
       'B vs A1, A2','%.2f%% %.2f%%'%tuple(100*(vals[1]/vals[j]-1)for j in (0,2)))
assert float(d[1]['tabToStableMs'])<min(float(d[j]['tabToStableMs'])for j in (0,2))
assert float(d[1]['peakEnd'])>max(float(d[j]['peakEnd'])for j in (0,2))
assert all(float(d[1][k])>float(d[2][k])for k in ['turnMaxIntervalMs','tabToStableProcMs'])
print('PASS | 66 native callbacks, 18 windows, 17/49 normal, 4/49 quick. OFF / HOLD. Android and Web NOT RUN.')
