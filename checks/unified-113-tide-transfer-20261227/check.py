"""Offline numeric audit of the three disjoint 113 trials. Needs Python 3.10+ and no game assets."""
from pathlib import Path
import hashlib,json,math,sys
if not __debug__:raise SystemExit('do not disable assertions')
root=Path(__file__).resolve().parent
data=root/'evidence'
def sha(b):return hashlib.sha256(b).hexdigest()
def load(f):return json.loads(f.read_bytes())
def close(a,b,tol=.000003):
 assert abs(a-b)<=tol,(a,b)
def digest():
 paths=[]
 for line in (root/'SHA256SUMS').read_text().splitlines():
  h,p=line.split('  ')
  assert p not in paths and (root/p).resolve().is_relative_to(root)
  assert h==sha((root/p).read_bytes()),p
  paths.append(p)
 expected={str(p.relative_to(root))for d in ['checks','evidence']for p in (root/d).iterdir()if p.is_file()}
 expected|={'check.py','README.zh-CN.md','REPLAY.zh-CN.md','identity.json'}
 assert set(paths)==expected,set(paths)^expected
 print('files',len(paths))
def decode(q):
 x=[0]*9;rows=[None]
 for i,(p,h) in enumerate(q['table'].items(),1):
  assert p==q['case']+'-%02d.txt'%i
  b=(data/p).read_bytes();assert sha(b)==h
  for line in b.splitlines():
   *fields,mask,active=line.split()
   assert len(fields)==9 and int(active)==106
   x=[v+(int(f)if f!=b'.'else 0)for v,f in zip(x,fields)]
   rows.append([v/1e6 for v in x]+[int(mask,16),int(active)])
 return rows
def bit(row,i):return bool(row[9]>>i&1)
def trip(q,rows):
 name=q['case'];end=len(rows)-1
 assert end==q['steps']==q['solves']==q['oldCheckRounds']
 assert q['vehicles']==5 and q['lifts']==q['buffers']==2 and q['controlled']==7784 and q['activeCounts']==[106]
 assert q['oldKeys']==8 and q['oldWrites']==q['guardFailures']==q['fallbackSteps']==q['afterRestoreWarpCalls']==0
 assert q['quality']==2 and q['bones']==65 and q['clips']==28 and q['tide']=='m02.ridge-tide.loaded'
 assert q['identity']==load(root/'identity.json')['build']
 assert q['inputLogHash']==sha((data/(name+'.commands.jsonl')).read_bytes())
 assert q['level']['noPublicRouting'] and q['level']['closedPort']=='m02.ridge-link.run.end'
 assert q['tideStops'][0][0]=='m02.tide-ledge.b' and q['tideStops'][1][0]=='m02.silver-ridge.a'
 close(q['tideStops'][0][1],1.8);close(q['tideStops'][1][1],131.1003458)
 close(q['level']['high']['platform']['center'][1]-q['level']['low']['platform']['center'][1],54.6428)
 close(q['level']['strokeM'],58.435194823)
 prev=q['level']['restored']+[1.8,0,0,0,0,0,0,106];gaps=[];walk=0;vertical=0;tide=0;peak=0
 for n,r in enumerate(rows[1:],1):
  ds=math.dist(prev[:3],r[:3]);assert ds<.115,(n,ds)
  peak=max(peak,ds);walk+=ds
  dx=abs(r[3]-prev[3]);assert dx<.021 and abs(r[4])<=1.150001
  tide+=dx
  assert 0<=r[5]-prev[5]<=.041 and not bit(r,3) and not bit(r,4)
  if bit(r,9):
   assert bit(r,8) and not bit(r,1) and not bit(r,10) and bit(r,11)
  if bit(r,7):assert not bit(r,1)
  if bit(r,6):assert bit(r,5) and bit(r,1) and bit(r,0)
  if bit(r,1) and not bit(r,0):
   if not gaps or gaps[-1][1]!=n-1:gaps.append([n,n])
   else:gaps[-1][1]=n
  if bit(r,15):
   assert not any(bit(r,j)for j in (1,19,20,21,22))
   assert all(bit(r,j)for j in (7,16,17,18,25)) and r[4]==0
   close(r[3],36.083307586)
  if bit(r,16) and bit(prev,16) and r[6]!=prev[6]:
   assert bit(r,15) or bit(prev,15)
   assert abs(r[6]-prev[6])<=.020001
   vertical+=abs(r[6]-prev[6])
   close(r[1]-prev[1],r[6]-prev[6],.00001)
  prev=r
 assert gaps==q['airIntervals']
 close(walk,q['summary']['meters'],.004);close(peak,q['summary']['maxStep'])
 close(tide,q['outerRailMeters'],.0002);close(vertical,q['onboardYTravel'],.00005)
 close(math.dist(q['endPosition'],prev[:3]),0)
 events={e['name']:e for e in q['events']}
 for e in q['events']:
  r=rows[e['n']];close(math.dist(e['p'],r[:3]),0)
  close(e['train'][1],r[3]);close(e['train'][2],r[4])
  assert e['ground']==bit(r,0) and e['capsule']==bit(r,1) and e['board']==bit(r,6)
 for k,w in q['windows'].items():
  a=w['after'];b=w['through'];group=rows[a+1:b+1]
  assert b-a==w['steps'] and len(group)==w['enabled']
  assert all(bit(r,1) and bit(r,24) for r in group)
  assert sum(bit(r,0)for r in group)==w['grounded']
  close(sum(math.dist(rows[i-1][:3],rows[i][:3])for i in range(a+1,b+1)),w['meters'],.002)
  close(sum(math.dist(rows[i-1][0:3:2],rows[i][0:3:2])for i in range(a+1,b+1)),w['horizontal'],.002)
 if q['coach']:
  marks={e['s']:e for e in q['markers']}
  assert marks['coach-only']['coach']=='m02.ridge-tide.exchange.car.passenger'
  assert marks['coach-only']['originalMine']=='m02.ridge-tide.exchange.car.mine'
  assert marks['east-end']['noExit'] and marks['plate-clear']['closed']
  assert marks['inside-refused']['refused']==marks['plate-refused']['refused']==1
  for e in q['markers']:close(math.dist(e['position'],rows[e['tick']][:3]),0)
  a,b,c=(rows[marks[k]['tick']][5]for k in ['seated','east-end','back-same-train'])
  for x in (a,b-a,c-b):close(x,18.7392898493)
  close(c-a,q['coach']['occupiedM']);assert q['coach']['same'] and q['coach']['unchangedMine']
  assert sum(bit(r,9)for r in rows[1:])==sum(bit(r,11)for r in rows[1:])==2194
 if name=='one':
  assert end==657 and len(q['errors'])==1 and events['west-lock']['sig']['denied']==1
  assert not bit(rows[207],18) and not bit(rows[208],18) and bit(rows[209],18)
  assert all(r[3]==2.55 and not bit(r,12) for r in rows[207:])
 if name=='two':
  assert not q['errors'] and end==7600 and events['High']['n']==7552
  assert all(r[3]==1.8 and r[4]==0 and not bit(r,5) and not bit(r,6)for r in rows[1:])
  assert gaps==[[6587,6729],[6734,6735]]
  assert all(bit(r,0) and bit(r,1) and r[8]==1 for r in rows[7552:])
  probe=q['probes'][-1];f=probe['feet']
  assert probe['gap']<.1 and probe['rays']==[None]*5 and not probe['block']
  assert f['canStand'] and f['dry'] and f['support']['enabled'] and not f['support']['sensor']
  assert not f['capObstruction'] and f['headroomM']==5 and f['normal']['y']==1
  close(f['floorY'],29.0568);close(f['gap'],.012096)
 if name=='three':
  assert q['movingWindow']==[2192,5210] and q['movingDeckSteps']==3019
  assert q['liftPhase'][:5]==['dock','securing','transfer','landing','dock']
  # The landing phase is published in the final moving step.
  assert all(bit(rows[n],15) for n in range(2191,5210)) and not bit(rows[5210],15)
  for n in range(2192,5211):
   assert rows[n][6]>rows[n-1][6] and rows[n][4]==0
   assert all(bit(rows[n],j)for j in (7,16,17,18,25)) and not any(bit(rows[n],j)for j in (1,19,20,21,22))
  assert events['west-lock']['sig']['denied']==0 and bit(rows[269],12)
  assert bit(rows[219],18) and bit(rows[2143],13)
  if 'lift-high' in events:
   e=events['lift-high'];r=rows[e['n']];close(vertical,58.435194823)
   assert bit(r,14) and bit(r,20) and bit(r,22) and e['lift']['side']=='high'
  if 'seatTravel' in q:
   travel=q['seatTravel'];t=travel['from']
   assert travel['tideStationary'] and travel['to']==end and bit(rows[t],8)
   close(rows[end][5]-rows[t][5],travel['coachM'])
   assert sum(bit(r,9) for r in rows[t+1:])==travel['lockSteps']
  if 'high-exit' in events:
   e=events['high-exit'];assert e['ground'] and e['capsule'] and e['layer']=='L0'
   close(e['train'][1],131.100345801,.04)
   h=e['n'];assert q['highExitReport']['sameTideAfterExit'] and q['postExitStationaryTideSteps']==end-h
   assert all(r[3]==rows[h][3] and r[4]==0 for r in rows[h:])
   if q['coach']:
    assert q['postExitMountedCoachSteps']==2194 and h<marks['at-coach-berth']['tick']<marks['coach-only']['tick']
    assert q['windows']['walkToCoach']['through']==marks['at-coach-berth']['tick']
    assert all(not bit(r,7) for r in rows[h:])
    if 'High' in events:
     assert marks['safe']['tick']<events['High']['n'] and events['High']['board']

 return end
def rejects(q,rows,i,j,k):
 old=rows[i][j];rows[i][j]=k
 try:trip(q,rows)
 except AssertionError:return
 finally:rows[i][j]=old
 raise AssertionError('mutation accepted')
if __name__=='__main__':
 if '--tables' not in sys.argv:digest()
 parent=root.parent/'unified-113-web-20261227'/'identity.json'
 if parent.exists():
  old=load(parent)['versions']['113'];new=load(root/'identity.json')['build']
  assert [old[k]for k in ('source','web','all120')]==[new[k]for k in ('source','web','runtimeTree')]
 rec=load(data/'stage1-readback.json')
 assert rec['branchStatus']=='identical' and rec['diffOk'] and rec['deletions']==0 and rec['files']==len(rec['readback'])==26
 assert rec['base']==load(root/'identity.json')['parent'] and all(v['exact'] for v in rec['readback'])
 for name in load(root/'identity.json')['cases']:
  q=load(data/(name+'.json'));rows=decode(q);assert q['case']==name
  n=trip(q,rows);rejects(q,rows,25,0,rows[25][0]+2)
  if name=='two':
   rejects(q,rows,1800,9,rows[1800][9]|(1<<10))
   rejects(q,rows,7599,9,rows[7599][9]|(1<<6))
  if name=='three':rejects(q,rows,3100,9,rows[3100][9]|(1<<19))
  print(name,n,'steps checked, mutation tests passed')
