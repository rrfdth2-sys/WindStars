"""Compare the K and K + optional seat window builds under the same observer.
Account for every additional collider on both sides of the chunk seam."""
import sys,json,collections,math
from pathlib import Path
import parts
import web_export as web
from verify import j,digest,sha
assert __debug__
RIDER='b54413b1e9f2ee45b99bfb1e276cf67b432bdf850c2b1f201a580e62b4de97a2'
web.NUMBERS[RIDER]=web.NUMBERS[web.KONLY]
def run(dest,groups,a,b,terrain):
 h,l,x=web.verify(a,web.KONLY);v,r,y=web.verify(b,RIDER)
 assert l['mode']==r['mode']=='full' and (l['end']<=r['start']or r['end']<=l['start'])
 for k in ['checkpoint','touches','fixed','seen','env','browser','observer','cpu']:assert l[k]==r[k],k
 assert r['boot']=='7675b91158b48ef219b5bceeb0ed4898dc8ad3acba82b7c3d933e06886610b65'
 assert list(l['shots'])==list(r['shots'])
 native=j(terrain)['runs']
 assert native[0]['dwell']['terrainChunks']==9 and native[1]['dwell']['terrainChunks']==12
 diff=native[1]['dwell']['world']-native[0]['dwell']['world']
 assert diff>0
 added=[];different=collections.Counter()
 for p,q in zip(x,y,strict=True):
  step=p['n'];phase=p['phase']
  if step<=10560:
   assert all(p[k]==q[k]for k in ['local','body','queries','full','masked'])
  assert p['queries']==q['queries']and p['shape']==q['shape']
  delta=q['body'][0]-p['body'][0]
  if delta:
   assert delta==diff and phase in ('ride','exit')and q['busy']and not q['capsule']
   assert [math.floor(q['tide']['position'][k]/32)for k in ('x','z')]==[-4,-7]
   assert [math.floor(q['xyz'][i]/32)for i in (0,2)]==[-3,-7]
   added.append([step,phase,delta])
  if phase=='ride':assert delta==diff
  for k in set(p)|set(q):
   if k not in p or k not in q or p[k]!=q[k]:different[k]+=1
 print('Differences',different,added[:1],added[-1:])
 assert not set(different)-set(web.COST)and h['state']==v['state']
 assert y[-1]['body']==x[-1]['body']
 photos=web.compare_shots((l,a),(r,b))
 print('pixel changes',[(k,m['webGL']['changed'],m['screen']['changed'])for k,m in photos.items()])
 assert all(not q['webGL']['changed']for q in photos.values())
 report={k:l[k]for k in ['mode','browser','env','touches','checkpoint']}
 report.update(units='ms, nearest-rank P50 P95 mean. CDP ThreadTime includes the observer. No device FPS estimate. All frames advance 6 solver steps. Base K. Candidate KR. Delta counts = full, scene, train.',
   fixedCount=len(l['fixed']),fixedDigest=digest(l['fixed']),differentRows=different,base=h,candidate=v,shots=photos,
   extra=dict(confirmed=sha(terrain.read_bytes()),first=added[0][0],last=added[-1][0],straight=all(t[0]==added[0][0]+i*6 for i,t in enumerate(added)),phases=collections.Counter(e[1]for e in added),world=diff))
 dest.write_text(json.dumps(report,indent=1,ensure_ascii=False)+'\n')
 parts.export(groups,dest,a,b)
if __name__=='__main__':run(*map(Path,sys.argv[1:]))
