"""Compare the earlier native walking trajectory to the new Web measurement.
The inferred native sweep uses post-step differences, not actual native guard snapshots.
"""
from pathlib import Path
from collections import Counter
from math import dist,hypot
import json,sys,hashlib
if not __debug__:raise RuntimeError('requires assertions')
root,run=map(Path,sys.argv[1:3])
parts=sorted(root.glob('steps-*.local.jsonl'))
S=[json.loads(s)for p in parts for s in p.read_text().splitlines()]
assert len(parts)==112 and [v['n'] for v in S]==list(range(1,5064))
assert json.loads((root/'summary.json').read_bytes())['pins']['source']=='df70ea270ad09bda48cb0c152b67d7cffeb610029268c16fbeee299f8c40ed7b'
registry=json.loads((run/'registry.json').read_bytes());halos=registry['halos']
dt=0.01666666753590107
def inspect(rows):
 peak=peakY=drop=0;minY=[1000.]*2;count=0;intersections=[]
 for tick,p,q,v in rows:
  count+=1;mag=hypot(*v)
  peak=max(peak,mag);peakY=max(peakY,abs(v[1]));drop=max(drop,-dt*v[1])
  radius=.86+12+mag*(3+dt)+1+max(abs(i-j) for i,j in zip(p,q))/2
  centre=[(i+j)/2 for i,j in zip(p,q)]
  for i,b in enumerate(halos):
   minY[i]=min(minY[i],centre[1]-radius-b['max'][1])
   if all(b['min'][j]<=a+radius and b['max'][j]>=a-radius for j,a in enumerate(centre)):intersections.append([tick,i])
 return dict(steps=count,peakMps=peak,peakAbsY=peakY,largestDropM=drop,clearanceY=minY,intersections=intersections)
def native():
 for idx in range(4536,4981):
  b,a,x=S[idx-2:idx+1]
  assert x['ground'] and x['computed'] and x['enabled'] and x['active']==106 and not x['wall'] and not x['climb']
  assert x['legacyCount']==8 and x['coach']['phase']=='docked' and x['coach']['seat']=='walk'
  centre=lambda s:[s['p'][0],s['p'][1]+.86,s['p'][2]]
  yield x['n'],centre(a),centre(x),[(i-j)/dt for i,j in zip(a['p'],b['p'])]
W=[x for p in (run/'segments.jsonl').read_text().splitlines()for x in json.loads(p)['steps']]
n=inspect(native());w=inspect((x['n'],x['p'],x['q'],x['v'])for x in W)
assert n['steps']==445 and not n['intersections'] and min(n['clearanceY'])>0
assert len(w['intersections'])==1 and w['intersections'][0][1]==0 and min(w['clearanceY'])<0
print(json.dumps(dict(status='PASS_TRAJECTORY_CONTROL',scope='Native B1 inferred from post-step positions, 4537–4981. Web from the save replay, actual Rapier velocity. Same two registered buffer halos from Web. Includes 1 m replan margin on all steps.',
 nativeRawSHA=hashlib.sha256(b''.join(f.read_bytes()for f in parts)).hexdigest(),nativeLabels=Counter(x['label']for x in S[4536:4981]),native=n,web=w),indent=2,ensure_ascii=False))
