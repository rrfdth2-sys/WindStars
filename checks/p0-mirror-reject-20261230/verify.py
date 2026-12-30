"""Public-only arithmetic and evidence checks. No imported game code, network or rendering."""
import csv,json,sys,hashlib,io,math
from pathlib import Path
root=Path(__file__).resolve().parent
assert __debug__
arms=['A1','B','A2']
def load(k):return json.loads((root/(k+'.json')).read_bytes())
def hashit(k):return hashlib.sha256((root/k).read_bytes()).hexdigest()
def tag(o):return hashlib.sha256(json.dumps(o,separators=(',',':')).encode()).hexdigest()[:16]
def read(k):
 strings={'arm','point','group','phase','keysTag','camTag','cellsTag','actorTag','gdigest','gvisible','udigest','uvisible'}
 with (root/(k+'.csv')).open(newline='')as f:
  return [{k:(v if k in strings else int(v))for k,v in r.items()}for r in csv.DictReader(f)]
def select(rows,name):return [r for r in rows if r['arm']==name]
def pct(x,p):return sorted(x)[math.ceil(len(x)*p/100)-1]
def counts():
 c=load('census');v=c['rows'];co=c['cohorts']
 assert len(v)==139 and c['originalOrder'] and not c['candidate']and c['unmaskedUpperBound']
 assert hashlib.sha256(''.join(x['data']for x in v).encode()).hexdigest()==c['digest']
 for r in v:
  assert r['path']==r['height']==1560
  assert r['skipHeight']==sum(r[k]for k in ['reserved','cliff','circleOne','circleTwo'])
  assert r['skipPath']==r['skipHeight']+r['tooLow']
  assert r['skipPath']+r['road']+r['accepted']==r['height']
  assert r['bytes']%28==0 and r['random']>=3120
 for item in co.values():
  for i in item['ids']:assert 0<=i<len(v)
  for k in v[0]:
   if k!='data':assert item[k]==sum(v[i][k]for i in item['ids'])
 ids=lambda label:co[label]['ids']
 assert ids('hot')==ids('swing')+ids('walk')
 assert ids('swing')==sum([ids('swing'+str(i))for i in range(4,15,2)],[])
 assert ids('walk')==sum([ids('walk'+str(i))for i in [58,114,123,167]],[])
 assert ids('swing6')==ids('swing10')==ids('swing14')
 assert ids('swing4')==ids('swing8')==ids('swing12')
 a=set(ids('catalog'));b=set(ids('cold')+ids('settle')+ids('hot'));d=set(ids('arrival'))
 assert len(a)==70 and len(b)==72 and len(a&b)==52 and not (a|b)&d and len(d)==49
 assert a|b|d==set(range(139))
 return c
def decision():
 c=counts();g=load('guard');q=load('types');pix=load('pixels');s=load('evidence')
 assert s['original']=='437291b92faa19561ae6b32c5e95fe442f11acd1' and s['programFiles']==861 and s['assetsVerified']==101
 assert s['pins']['src/nature.ts']==c['original']==q['original']
 assert s['patch']==hashit('candidate.patch')=='4b149583a81768d8052955a9b512f19f36310e61b1b101b2b77a2dd441507f8d'
 assert s['candidate']==q['candidate'] and q['strict'] and q['noEmit'] and not q['diagnostics']
 assert not any(s[k]for k in ('sourceChanged','enabledInDelivery','device','browser','apk','trackAddedM','fullRouteRepeated'))
 assert g['ordinary']==g['off']==g['masked']==g['keys']+g['extra']==149
 assert g['released']==5*g['ordinary']and g['comparedPoints']==1560*298
 assert g['randomWords']==5758408 and g['byteTotal']==114245544 and g['changed']==143
 assert sum(g['hits'].values())==149*1560 and min(g['hits'].values())>0
 assert all(g[k] for k in ('candidateOrderChecked','maskedOrderExact','offOrderExact','liveCut','overlapAndRelease','throwingPredicateRollback','qualitySwitch','bitFlipDetected'))
 assert len(pix['rows'])==12 and all(r['left']==r['right'] and r['differentPixels']==0 and r['covered']>0 for r in pix['rows'])
 assert hashit('pixels.json')=='8ad0bb84362cdae0dc9a08b809a9446b546102c76fc7e31a5886f1221cfc7b9a'
 world,cam,mem,clocks=[read(k)for k in ['world','camera','memory','timers']]
 assert [len(x)for x in (world,cam,mem,clocks)]==[54,42,192,771]
 assert list(s['arms'])==arms
 metrics=[];per={};allHot=[]
 def add(name,cohort,what,values,unit):
  metrics.append(dict(arm=name,cohort=cohort,metric=what,unit=unit,n=len(values),p50=pct(values,50),p95=pct(values,95),maximum=max(values),total=sum(values) if unit=='ns' else ''))
 def keycheck(r):
  k=r['group'];ref=c['cohorts'].get(k,dict(ids=[],bytes=0,skipHeight=0,skipPath=0))
  assert r['keysTag']==tag(ref['ids']) and r['new']==len(ref['ids']) and r['bytes']==ref['bytes']
  assert r['masked']==0 and r['early']==(r['new']if r['arm']=='B' else 0)
  assert r['skipH']==(ref['skipHeight']if r['arm']=='B'else 0) and r['skipP']==(ref['skipPath']if r['arm']=='B'else 0)
 for name in arms:
  a=s['arms'][name]
  assert a['quality']==2 and not a['adaptive'] and a['step']==1/60 and a['paused']==9
  assert all(a[k]for k in ('origin','dest','layer','grounded','capsule','stableLandingMeshes'))
  assert not a['saved']and not a['mount']and a['total']==7784
  assert a['cfg']['mode']=='A' and a['cfg']['flagCount']==57 and a['cfg']['source']==s['program']
  w,v,m,t=[select(r,name)for r in [world,cam,mem,clocks]]
  assert [r['i']for r in w]==list(range(18))
  assert [r['i']for r in v]==[0,1,4,6,8,10,12,14,49,58,114,123,132,167]
  assert [r['i']for r in t]==list(range(257))
  assert [(r['phase'],r['i'],r['point'])for r in m]==[(phase,x['i'],z)for phase,rows in [('world',w),('camera',v)]for x in rows for z in ['mem0','mem1']]
  assert all(m[j]['maxRSS']>=m[j-1]['maxRSS']for j in range(1,len(m)))
  conf=a['confirmUs'];assert conf['steps']==1 and conf['queries']==32
  previous=0
  for r in w:
   i=r['i'];keycheck(r)
   assert r['group']=={0:'cold',1:'settle',16:'arrival'}.get(i,'same')
   if i==16:
    assert conf['startStep']==previous and conf['finishStep']==r['step0']==previous+1
    assert abs(conf['fromAnchorUs']+conf['wall']+conf['afterToStampUs']-r['gapUs'])<=1
   else:assert previous==r['step0']
   previous=r['step1']
   assert r['step1']-r['step0']==r['fixed']==r['solves']
   assert abs(r['dtUs']-min(100000,r['gapUs']))<=1
   assert r['registered']==(19630 if i==0 else 19636 if i<16 else 19662) and r['pins'] and not r['fallback']
   for z in ['WallNs','ThreadNs']:
    assert r['outside'+z]==sum(r[k+z]for k in ('simBegin','simEnd','rest','eco','grass'))
    assert sum(r[k+z]for k in ('setup','begin','outside','sim','submitBegin','end'))<=r['outer'+z]+2
  assert w[17]['fixed']==6 and w[17]['queries']==785 and w[17]['active']==132
  assert a['traceTail']==[dict(fixed=6,solves=6,queries=785,owner=w[17]['step1'])]
  assert w[16]['grounded'] and w[17]['grounded'] and w[16]['cellsTag']==w[17]['cellsTag']
  for r in v:
   keycheck(r)
   assert r['oldSame']and 0<=r['ginside']<=49 and 0<=r['uinside']<=25
  hot=[r for r in v if r['i']>=4 and r['new']]
  assert len(hot)==10 and sum(r['new']for r in hot)==70 and sum(r['bytes']for r in hot)==33360516
  allHot.append(hot)
  for z in ['Wall','Thread']:
   for k in ('outer','outside','sim','eco','grass'):add(name,'world',k+z,[r[k+z+'Ns']for r in w],'ns')
   add(name,'257 controls',z,[r[z.lower()+'Ns']for r in t],'ns')
  for co,members in [('hot',hot),('swing',hot[:6]),('walk',hot[6:]),
      ('both avoided',[r for r in hot if c['cohorts'][r['group']]['skipHeight']]),
      ('path only',[r for r in hot if c['cohorts'][r['group']]['skipPath'] and not c['cohorts'][r['group']]['skipHeight']]),
      ('none avoided',[r for r in hot if not c['cohorts'][r['group']]['skipPath']]),
      ('under only',[r for r in v if not r['new']])]:
   for z in ('Wall','Thread'):
    for k,fields in [('eco',['eco']),('grass',['grass']),('both',['eco','grass'])]:
     add(name,co,k+z,[sum(r[f+z+'Ns']for f in fields)for r in members],'ns')
  for phase in ('world','camera','all'):
   for k in s['frameMemory']:add(name,phase,k,[r[k]for r in m if phase=='all'or r['phase']==phase],'bytes')
  per[name]=dict(landingFixed=w[16]['fixed'],landingQueries=w[16]['queries'],landingActive=w[16]['active'],
   landingGrassWallNs=w[16]['grassWallNs'],landingGrassThreadNs=w[16]['grassThreadNs'],
   landingHostWallNs=w[16]['outerWallNs'],landingHostThreadNs=w[16]['outerThreadNs'],
   skipHeight=sum(r['skipH']for r in hot),skipPath=sum(r['skipP']for r in hot),
   maxGrassAt=max(hot,key=lambda r:r['grassWallNs'])['i'],maxGrassThreadAt=max(hot,key=lambda r:r['grassThreadNs'])['i'],
   grassWallSumNs=sum(r['grassWallNs']for r in hot),grassThreadSumNs=sum(r['grassThreadNs']for r in hot),
   bothWallSumNs=sum(r['grassWallNs']+r['ecoWallNs']for r in hot),bothThreadSumNs=sum(r['grassThreadNs']+r['ecoThreadNs']for r in hot))
 for group in (world,cam):
  for triple in zip(*(select(group,n)for n in arms)):
   common=['keysTag','new','bytes','group']
   if group is cam:common+=['gdigest','gvisible','udigest','uvisible','gbytes','ubytes','gtriangles','utriangles','ginside','uinside','gvisibleTri','uvisibleTri']
   else:common+=['cellsTag']
   assert all(len(set(r[k]for r in triple))==1 for k in common)
 landed=s['landingPerArmAndNext']
 assert landed['g']['bytes']==c['cohorts']['arrival']['bytes']==28036680 and landed['g']['seen']==49
 assert landed['u']['bytes']==6543436 and landed['u']['seen']==25
 assert len({x['driver']for x in s['arms'].values()})==1
 assert [v['landingFixed']for v in per.values()]==[5,6,5]and [v['landingActive']for v in per.values()]==[106,132,106]
 assert [v['landingQueries']for v in per.values()]==[648,770,648]
 assert not s['landingComparison']['16']['sameSteps']and s['landingComparison']['17']['sameSteps']
 assert all(v['maxGrassAt']==v['maxGrassThreadAt']==6 for v in per.values())
 assert per['B']['skipHeight']==11467 and per['B']['skipPath']==11896
 assert not c['cohorts']['swing6']['skipPath']
 for key in ('grassWallSumNs','grassThreadSumNs','bothWallSumNs','bothThreadSumNs'):
  assert per['A1'][key]<per['B'][key]<per['A2'][key]
 wins={k:[b['i']for a,b,z in zip(*allHot) if b[k]<min(a[k],z[k])]for k in ('grassWallNs','grassThreadNs')}
 out=dict(decision='OFF / HOLD',reasons=['Different natural fixed-step and active-owner counts on arrival',
   'Hot grass and combined totals fall between the two original runs, on both clocks',
   'All three worst grass samples are at the same zero-savings crossing'],samples=per,hotFasterThanBothOriginals=wins,
   nearestRank=True,noTimingDiscarded=True,repeatArms=0,realDevice=False,fullWeb=False)
 f=io.StringIO()
 writer=csv.DictWriter(f,list(metrics[0]),lineterminator='\n');writer.writeheader();writer.writerows(metrics)
 return {'metrics.csv':f.getvalue(),'decision.json':json.dumps(out,indent=2,allow_nan=False)+'\n'}
if __name__=='__main__':
 products=decision()
 if len(sys.argv)==2 and sys.argv[1]=='--emit':
  for name,text in products.items():
   with (root/name).open('x')as f:f.write(text)
 else:
  assert len(sys.argv)==1
  for name,text in products.items():assert (root/name).read_text()==text
  seen=set()
  for line in (root/'SHA256SUMS').read_text().splitlines():
   h,k=line.split('  ');assert Path(k).name==k and k not in seen and hashit(k)==h;seen.add(k)
  assert seen==set('PROTOCOL.zh-CN.md README.zh-CN.md REPLAY.zh-CN.md assemble.py camera.csv candidate.patch census.json count.mjs decision.json evidence.json guard.json guard.mjs memory.csv metrics.csv observers.mjs patch.py pixels.json reduce.py render.py run.sh scope.py timers.csv types.json verify.py visual.mjs world.csv'.split())
 print('OFF / HOLD. Verified 139 keys, 298 paired tiles, 54 callbacks, 42 camera changes, 192 memory samples and 771 timer controls.')
