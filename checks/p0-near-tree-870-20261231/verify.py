"""Public recheck against the previously published frozen A views and vertex witnesses."""
from pathlib import Path
from collections import Counter,defaultdict
import csv,sys,json,hashlib
assert __debug__
def validate(d,prev):
 def raw(p):return (d/p).read_bytes()
 def get(p):return json.loads(raw(p))
 def rows(p):return list(csv.DictReader((d/p).read_text().splitlines()))
 def sha(p):return hashlib.sha256(raw(p)).hexdigest()
 r=get('views.json');b=get('guards.json');q=get('rail.json');web=get('lease.json')
 witness=json.loads((prev/'batches.json').read_bytes())
 past={(x['view'],x['pass']):[int(x[k])for k in ['calls','triangles','uniqueObjects']]for x in csv.DictReader((prev/'passes.csv').read_text().splitlines())}
 assert r['rawA']=='607b6634c5f179554a6c548a302c1d6e7a774b2817ded3394ba77d054bbef272'
 assert r['rawB']=='de55a5c517c69b99b8c9b926cb0e7e21e33e9809717bd32db61696033c27837b'
 assert web['web']==r['build']['raw'] and web['source']==r['build']['source']
 assert web['attempts']==1 and not web['started']and not web['exclusive']and web['exit']==73
 assert all(sha(k)==v for k,v in web['drivers'].items())
 assert r['known']==198 and r['restored'] and b['registered']==4 and b['restored']
 assert len(b['cases'])==48 and sum(v==0 for _,v,n in b['cases'])==b['fallback']==30
 assert all(n==int(v is None or v<=0)for _,v,n in b['cases'])
 assert q['main']==q['mirror']and q['main']['calls']==812 and sum(q['main']['roots'].values())==812
 assert [v['count']for v in q['main']['largestNonInstanced']]==[144,112,104,66,42,28]
 assert q['main']['nextGroup']==16 and q['main']['instanced']==97
 events=[{k:int(v)for k,v in z.items()}for z in rows('events.csv')]
 assert len(events)==37
 for i,z in enumerate(events):
  assert z['render']==i and z['default']==0 and z['Acalls']-z['Bcalls']==z['candidates']-z['kept']==z['out']
  assert z['Atri']-z['Btri']==z['triOut']
 cuts=rows('decisions.csv')
 assert len(cuts)==259
 roll=defaultdict(Counter);flips=defaultdict(set);partial=checks=protect=0
 keys=['main','mirror','shadow','grade'];seq=[]
 for view in r['views']:
  label=view['label'];seq.append(label)
  assert view['commands']['expected']==view['commands']['actual']and view['normalizedExpected']==view['normalizedActual']
  assert view['quality']==2 and view['resolution']==1 and view['buffers']==[True,True]and view['ground']and view['nodes']==14779
  assert view['otherOrderPositions']==(41 if label.startswith(('walk','meadow'))else 0)
  old=witness[label];new=[z for z in cuts if z['view']==label]
  assert len(old)==len(new)
  byPass=defaultdict(Counter)
  subset={(z['pass'],z['key'],z['part']):int(z['decision'])>0 for z in new}
  gap=0;idx=-1
  for x,t in zip(old,new):
   p=t['pass'];y=int(t['decision']);out=y>0
   assert abs(y)==keys.index(p)+1 and x['whole']==out and not x['why']
   assert [x[k]for k in ('pass','key','part')]==[t[k]for k in ('pass','key','part')]
   assert int(t['triangles'])==x['tris']and int(t['n'])==x['n']
   assert min(x['marginMm'])==int(t['minimumSeparationMm'])and min(x['marginMm'])!=250
   assert out==(min(x['marginMm'])>250)
   assert int(t['vertexChecks'])==sum(w[2]for w in x.get('proofs',[]))
   assert idx<int(t['preIndex'])<view['channels']['all'][0][0];idx=int(t['preIndex'])
   assert t['keptIndex']==(''if out else str(idx-gap));gap+=int(out)
   checks+=int(t['vertexChecks'])
   if 0<x['rejected']<x['n']:assert not out;partial+=1
   flips[(p,x['key'],x['part'])].add(out)
   if out:
    assert len(x['proofs'])==x['n'] and min(j[1] for j in x['proofs'])>250
    v=dict(count=1,instances=x['n'],triangles=x['tris'])
    roll[p].update(v);byPass[p].update(v)
    if p=='main' and subset.get(('shadow',x['key'],x['part']))is False:protect+=1
  for p in keys:
   aa,bb=view['channels'][p]
   assert aa==past[label,p]and aa[0]-bb[0]==byPass[p]['count']and aa[1]-bb[1]==byPass[p]['triangles']
  aa,bb=view['channels']['all']
  for side in (0,1):
   assert view['channels']['all'][side][:2]==[sum(view['channels'][p][side][i]for p in keys)for i in (0,1)]
  event=events[view['n']//6]
  assert [event[k]for k in ('Acalls','Atri','Bcalls','Btri')]==aa[:2]+bb[:2]
  assert gap==event['out'] and len(new)==event['candidates']
 assert seq==list(witness) and len(seq)==9
 changed=sum(len(v)>1 for v in flips.values())
 assert (changed,checks,partial,protect)==(15,4239160,128,19)
 def total(series):return {k:sum(z[k]for z in series)for k in ['Acalls','Bcalls','Atri','Btri','candidates','kept','out','triOut']}
 summary=dict(status='HOLD / OFF',web='NOT RUN / lock busy',native='r180 CPU dispatch, no rasterization or timing',
   nine=total([events[v['n']//6]for v in r['views']]),includingBoot=total(events),driven36=total(events[1:]),perPass=roll,
   partialKept=partial,mainDroppedShadowRetained=protect,changingVerdicts=changed,windVertexChecks=checks,
   guardCases=len(b['cases']),unknownFallbacks=b['fallback'],zeroInstanceDispatches=sum(v['nativeEmpty']for v in r['views']))
 assert [summary['nine'][k]for k in ('Acalls','Bcalls','Atri','Btri')]==[28500,28416,43789742,41612562]
 return summary
if __name__=='__main__':
 d=Path(__file__).resolve().parent
 a=validate(d,d.parent/'p0-render-870-20261231')
 p=d/'summary.json'
 if sys.argv[1:]==['--publish']:
  with p.open('x')as f:f.write(json.dumps(a,indent=1)+'\n')
 else:assert not sys.argv[1:]and json.loads(p.read_bytes())==a
 print(a['status'],a['nine'],a['web'])
