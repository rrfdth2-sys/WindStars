"""Check the public receipts. Does not load any game, map, save or browser."""
from pathlib import Path
import hashlib,csv,json,math,statistics
assert __debug__
D=Path(__file__).resolve().parent
read=lambda k:json.loads((D/k).read_bytes())
csvrows=lambda k:list(csv.DictReader((D/k).read_text().splitlines()))
sha=lambda k:hashlib.sha256((D/k).read_bytes()).hexdigest()
def pct(v):return statistics.median(v),sorted(v)[math.ceil(len(v)*.95)-1]
if (D/'checksums.json').exists():
 for key,value in read('checksums.json').items():assert Path(key).name==key and sha(key)==value,key
s=read('summary.json');bind=read('binding.json')
assert bind['version']=='0.17.3'and s['geometry']==bind['sha']
assert len(read('reversal.json'))==4 and all(v['original']==v['reversed']for v in read('reversal.json').values())
assert s['statics']==6439 and s['members']==550 and s['protected']==1568
assert [v['round']for v in bind['timings']]==['A1','B1','B2','A2']
for v in bind['timings']:
 assert v['steps']==96 and v['full']==2 and v['checks']==0
 assert v['writes']==(106368 if v['round'][0]=='A'else 2968)
 for key in ['wall','thread']:
  a=v[key];p,q=pct(a)
  assert v[key+'Us']==dict(median=p,p95=q,sum=sum(a))
assert len(bind['tests'])==9
h={r['name']:r for r in bind['tests']}
v=h['stationary and overlapping']['marks']
assert [(t['owners'],t['asleep'])for t in v]==[(0,550),(1,0),(4,0),(4,0),(2,0),(1,0),(0,0),(0,550),(1,0),(1,0)]
assert [t['asleep']for t in h['speed and exit halo']['marks']]==[550,550,0,0,550]
for k in ('edit','unverified','invalid','unknown-solve'):
 assert h[k]['reason']and not h[k]['marks'][-1]['asleep']
assert not h['off']['state']and not h['partial']['state']
tr=csvrows('times.csv');cr=csvrows('counts.csv');ls=csvrows('legs.csv')
marks=csvrows('markers.csv');lab={m['label']:m for m in marks}
assert len(tr)==len(cr)==s['finish']['n']==s['finish']['solves']==682
assert s['wheelSamples']==4 and s['walk']['distance']>3.7 and len(s['events'])==5
assert s['order']==['B','A']and (s['excluded']is None or s['excluded']['code']==1)
for i,(v,c)in enumerate(zip(tr,cr),1):
 assert int(v['n'])==int(c['n'])==i and int(c['forge'])==106
 assert int(v['tempA'])==2*int(c['maskA'])
 assert int(v['tempB'])==2*(int(c['maskB'])-int(c['sleepB']))
 assert int(c['sleepB'])in (0,550) and (int(c['coveredB'])==0 or c['sleepB']=='0')
 if i>1:assert int(c['full'])>=int(cr[i-2]['full'])and int(c['queries'])>=int(cr[i-2]['queries'])
assert len(ls)==36 and len(lab)==len(marks)==29
for row in ls:
 label,arm=row['phase'],row['arm']
 idx=[i for i,c in enumerate(cr)if label=='all'or s['legIndex'][int(c['phase'])]==label]
 assert len(idx)==int(row['n'])
 assert sum(int(tr[i]['temp'+arm])for i in idx)==int(row['temp'])
 assert sum(int(tr[i]['cpu'+arm])for i in idx)==int(row['fixedCpuUs'])
 assert sum(int(row[k])for k in ('temp','group','tree'))==int(row['totalWrites'])
 for f in ('cpu','wall','solver'):
  p,q=pct([int(tr[i][f+arm])for i in idx])
  assert p==float(row[f+'50'])and q==float(row[f+'95'])
 assert abs(float(row['simSeconds'])-len(idx)/60)<1e-6
 assert abs(float(row['simPerWall'])-1000*len(idx)/60/float(row['loopMs']))<1e-6
 if label!='all':
  assert sum(1-int(cr[i]['ground'])for i in idx)==s['nonGround'].get(label,0)
  if arm=='B':
   assert sum(int(row[k])for k in ('group','tree'))>=0
   assert int(row['sleepEnd'])==int(cr[idx[-1]]['sleepB'])
for x,y in zip(ls[::2],ls[1::2]):
 assert x['arm']=='A'and y['arm']=='B'and all(x[k]==y[k]for k in ('phase','queries','full','n'))
assert all(m['protected']=='1568'and m['bodies']=='627'for m in marks)
assert all(m['active']=='106'and not m['fallback']and not m['stopped']for m in marks[:-1])
assert all(int(lab[k]['sleepB'])==550 for k in ['spawn','away','vacant','exit-settle','departed','again'])
assert all(lab[k]['sleepB']=='0'for k in ['enter-read','stay','grace','return-read','quiet','renewed','cached-reference','unknown'])
assert lab['stay']['ownersB']=='1'and lab['stay']['plansB']==lab['brake']['plansB']
assert int(lab['stay']['reuseB'])-int(lab['brake']['reuseB'])==94
assert cr[280]['sleepB']=='0'and cr[281]['sleepB']=='550'and cr[281]['full']==cr[280]['full']
assert lab['remote-read']['trigger']=='query'and lab['remote-read']['builds']==lab['exit-settle']['builds']
assert lab['cached-reference']['trigger']=='direct'and lab['cached-reference']['builds']==lab['departed']['builds']
assert lab['unknown']['active']=='7784'and lab['unknown']['fallback']==lab['unknown']['stopped']=='createRigidBody'
assert lab['again']['memberChecks']=='4950'and lab['again']['retirements']=='5'and lab['again']['entries']=='4'
assert lab['unknown']['queries']=='87522'and lab['unknown']['builds']=='43'
assert int(ls[-1]['group'])==int(lab['unknown']['writes'])and int(ls[-1]['tree'])==int(lab['unknown']['treeWrites'])
for r in ls[-2:]:print(r['arm'],r['totalWrites'],r['wall50'],r['wall95'],r['cpu50'],r['cpu95'],r['simPerWall'])
print('Confirmed recorded cycle, recovery, count and timing evidence. Production HOLD.')
