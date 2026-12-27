"""Audit real tracks, closed limits, old records and actual foot paths. No game commands."""
from pathlib import Path
import json,math,sys,hashlib,csv
import numpy as np
from scipy.spatial import cKDTree
from verify66 import BASE,readrun,record,load,sha,fmt,dxz
assert __debug__
def xyz(t):return [float(v)for v in t]
def dump(k,x): (BASE/k).write_text(json.dumps(x,indent=2,ensure_ascii=False,allow_nan=False)+'\n')
def old_records(root):
 # Consume only complete previously frozen records, never an old world or save.
 baseline={'commit':'7137dd797cf1818c2bdb02b0e7a22c3ffc806d60','steps':{}}
 for tag,first,last,key,h in [
    ('two',4138,7552,'forward','6f4c9f7788fa04b240d501a5d79a40ea73ba626daff0ee8ff31460e5fefb2391'),
    ('three',10451,13407,'reverse','5b3e03ae8102b8f222fe676119dd276d5bd82470a3ff3e4ce43fce986198eef6')]:
  meta=load(root/'evidence'/(tag+'.json'))
  raw=b''.join(f.read_bytes()for f in sorted((root/'private'/tag).glob('steps-*local.jsonl')))
  assert sha(raw)==h==meta['rawSha256'] and len(raw.splitlines())==meta['steps']
  r=[json.loads(t)for t in raw.splitlines()[first-1:last]]
  assert all(t['n']==n for n,t in enumerate(r,first))
  dates=[t for t in r[1:]if not t['ground']]
  target=next(t for t in dates if t['n']==(6642 if tag=='two'else 10922))
  a=target['transfer']['originClear'];p=target['p']
  gap=target['p'][1]-a[0]
  intervals=[z for z in meta['airIntervals']if z[0]>first and z[1]<=last]
  assert sum(b-a+1 for a,b in intervals)==len(dates)==(145 if tag=='two'else 1)
  baseline['steps'][key]={'from':first,'to':last,'oldRawSha256':h,'start':r[0]['p'],'end':r[-1]['p'],
   'distanceM':sum(math.dist(t['p'],v['p'])for t,v in zip(r,r[1:])),
   'intervals':intervals,'air':len(dates),'minGameVy':min(t['vel'][1]for t in dates),'allGrounded':False,
   'example':{'n':target['n'],'p':p,'centerGapM':gap,'ny':a[1],'floorY':a[0],'gameVy':target['vel'][1],'stepM':target['delta']},
   'localTrack':[[t['n'],*map(lambda v:round(v,6),t['p'])]for t in r if -86.55<t['p'][0]<-84.25 and -184.95<t['p'][2]<-183.45 and (t['n']%4==0 or t['n']==6642)]}
 return baseline
def geom(geo):
 d=load(geo);out={'inputDigest':sha(geo.read_bytes()),'runs':{},'sampleSpacingM':.02,'reference':{k:d[k] for k in ['bar','port','station','deck']}}
 # Display only sparse station / existing line witnesses. Distances use full .02 m inputs.
 def slim(a):return [[round(v,5)for v in p]for p in a]
 def trim(a,step):return a[:-1:step]+[a[-1]]
 out['overview']={k:slim(trim(a['v'],25))for k,a in d['paths'].items() if k not in ('closed','lead')}
 # Do not draw any connector in the closed / disallowed zone.
 for k in ['apr','platform']:out['overview'][k]=slim([v[0] for v in d[k]]+[v[1] for v in reversed(d[k])])
 sources={k:a['v'] for k,a in d['paths'].items()}|{'receiverCrossbar':[d['bar']],'externalPort':[d['port']]}
 data=load(BASE/'audit.json')['sections']
 table=[]
 for tag,parts in [('one',['reverse','forward']),('three',['variant','slowOut','slowIn'])]:
  r,m=readrun(BASE/tag)
  for name in parts:
   s=data[name];first,last=s['start'],s['end'];rows=r[first-1:last];p=np.array([t['p']for t in rows])
   delta=np.diff(p,axis=0);radius=float(np.linalg.norm(delta[:,[0,2]],axis=1).max()/2)
   stats={}
   for k,rail in sources.items():
    q=np.array(rail)
    dist,j=cKDTree(q[:,[0,2]]).query(p[:,[0,2]])
    i=int(np.argmin(dist));u=int(j[i]);a=d['paths'].get(k)
    where=a['lo']+u*(a['hi']-a['lo'])/(len(q)-1) if a else None
    stats[k]=dict(step=first+i,footXYZ=xyz(p[i]),referenceXYZ=xyz(q[u]),referenceS=where,minXZ=float(dist[i]),
       sampledBoundXZ=float(dist[i]-radius-(.011 if a else 0)))
    assert stats[k]['sampledBoundXZ']>.3+.53
   assert stats['closed']['sampledBoundXZ']>10 and stats['receiverCrossbar']['sampledBoundXZ']>10 and stats['externalPort']['sampledBoundXZ']>50
   out['runs'][name]=dict(halfMaxXZStepM=radius,clearance=stats)
   print(name,'min projected',min((v['minXZ'],k)for k,v in stats.items()),'closed/bar/port',*[round(stats[k]['minXZ'],4)for k in ('closed','receiverCrossbar','externalPort')])
   acc=0.;horizontal=0.;marks={t['n']:t['id']for t in m['tape'] if first<=t['n']<=last and t['id']!='finish'}
   for i,t in enumerate(rows):
    if i:
     acc+=math.dist(rows[i-1]['p'],t['p']);horizontal+=dxz(rows[i-1]['p'],t['p'])
    if t['n'] in marks or t['air']:
     table.append([name,tag,t['n'],marks.get(t['n'],'seam-air'),*t['p'],round(acc,6),round(horizontal,6),int(t['grounded']),t['floorY'],t['normalY'],t['castDownM'],int(t['coachCall']),int(t['tideCall'])])
 with (BASE/'waypoints.csv').open('w',newline='')as f:
  w=csv.writer(f,lineterminator='\n');w.writerow('section session tick mark x y z cumulative3D_M cumulativeXZ_M grounded groundY normalY castDownM coachCall tideCall'.split());w.writerows(table)
 return out
if __name__=='__main__':
 a=old_records(Path(sys.argv[2]));dump('baseline62.json',a)
 for tag,z in a['steps'].items():print('M02-62',tag,z['distanceM'],z['air'],z['minGameVy'])
 dump('clearance.json',geom(Path(sys.argv[1])))

