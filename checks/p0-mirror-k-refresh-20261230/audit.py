"""Use --extract on a local private run. The default mode needs only the published JSON."""
import sys,json
from collections import Counter
from pathlib import Path
assert __debug__
def read(p): return json.loads(Path(p).read_bytes())
if len(sys.argv)>1 and sys.argv[1]=='--extract':
 r=read(sys.argv[2])
 assert r['n']==60 and r['actions']==[[48,'call']]
 marks=[{k:m[k]for k in ('n','label','total','active','buffers','vehicles','lifts','oldKeys','full','call','lock','held','retired')}|
        dict(ground=m['pos'][3],phase=m['pos'][6],car=m['pos'][-1]) for m in r['marks']]
 counters=[[m[0],*m[10:13]]for m in r['measurements'] if m[0]>=47]
 print(json.dumps(dict(course=r['course'],marks=marks,hostCounters=counters,**r['trace']),separators=(',',':')))
 sys.exit()
r=read(Path(__file__).with_name('native.trace.json'))
sites,rows,tapes=r['sites'],r['rows'],r['tapes']
assert [a['n']for a in rows]==[47,48,'call',*range(49,61)]
assert len(set(sites))==len(sites)
assert all('/workspace/' not in s and '/home/' not in s and '.ts)' in s for s in sites)
assert all(m['ground'] and m['phase']=='walk' and m['buffers']==[True,True] and m['held'] and not m['retired']
 and m['vehicles']==5 and m['lifts']==2 and m['oldKeys']==8 and m['active']==106 for m in r['marks'])
first,last=r['marks']
assert first['call']==[False,''] and last['call']==[True,''] and last['car'][2]>0 and last['car'][1]>first['car'][1]
def events(a):
 return [(k,sites[i] if i>=0 else '')for k,i,n in tapes[a['tape']]for _ in range(n)]
def rawReads(a):return sum(sum(z.values())for z in a['queries'])
def names(a):
 out=[]
 for k,s in events(a):
  if k!='full':continue
  assert 'world/sealed-cells.ts' in s and 'world/local-index.ts' in s
  if 'guard (' in s and 'Physics.canStand' in s and 'waiting (' in s:out.append('stand')
  elif 'Physics.stream' in s:out.append('stream')
  elif 'm02-lift-through.ts' in s and 'tickTide (' in s:out.append('lift')
  else:raise AssertionError(s)
 return out
assert last['full']-first['full']==sum(a['full'] for a in rows[2:])
assert r['hostCounters']==[[a['n'],a['full'],rawReads(a),a['full']] for a in rows if a['n']!='call']
for a in rows:
 inside=int(a['n']!='call')
 assert a['solve']==a['steps']==a['deferred']==inside and not a['inside'] and not a['stepBuilds']
 assert len(names(a))==a['full']==a['explicit']==a['worldExplicit']+a['demand']
 assert all(v[2]==int(v[0]=='outside') for v in a['requests'])
 assert sum(v[0]=='afterSolve' for v in a['requests'])==inside
 assert sum(op=='propagate' for op,s in events(a))==a['worldExplicit']
assert all(not names(a)for a in rows[:2]) and names(rows[2])==['stand','stream','stream']
assert names(rows[3])==['lift','stream']
calls=rows[3:]
for a in calls:
 assert a['coWrites']==12 and not a['coMoves'] and not a['bodyNow']
 assert sum(op=='coSetTranslation.same' and 'm02-loaded-lift-mechanics' in s for op,s in events(a))==12
 assert a['requests'][-1]==['afterSolve',0,0,1]
 if a['n']==49:continue
 assert names(a)==['stand','lift'] and a['why']=={'intersectionsWithShape':1}
 assert a['requests'][:2]==[['outside',1,1,0],['outside',0,1,0]]
 assert sum(a['queries'][1].values())==40
 seq=events(a);u,v=[i for i,(op,s)in enumerate(seq)if op=='full']
 assert all(op not in ['coSetTranslation.changed','coSetRotation.changed','rbSetTranslation','rbSetRotation'] for op,s in seq[u+1:v])
 assert sum(op=='coSetTranslation.same' for op,s in seq[u+1:v])==12
 assert [op for op,s in seq[v-3:v]]==['scene','propagate','request.outside']
 assert all(i>v for i,(op,s) in enumerate(seq) if 'syncShell' in s)
detail=events(next(a for a in rows if a['n']==52))
idx=[i for i,(k,s) in enumerate(detail) if k=='full']
between=detail[idx[0]+1:idx[1]]
assert between[0][0]=='intersectionsWithShape' and 'Physics.canStand' in between[0][1]
assert [k for k,s in between if 'm02-loaded-lift-device.ts' in s and k.startswith(('cast','intersect'))]==['intersectionWithShape']+['castRay']*4
assert sum(k=='castShape' and 'wheels (' in s for k,s in detail[idx[1]+1:])==4
assert sum(k=='castShape' and 'query (cartography/m02-world-ride.ts)' in s for k,s in detail[idx[1]+1:])==3
def tab(data):
 return dict(buildsByCaller=dict(Counter(k for a in data for k in names(a))),
  requested=sum(len(a['requests']) for a in data),raw=sum(a['full']for a in data),
  sceneCalls=sum(a['worldExplicit'] for a in data),deferred=sum(a['deferred']for a in data),
  inside=sum(a['inside']for a in data),solves=sum(a['solve']for a in data),nativeReads=sum(map(rawReads,data)),
  colliderWrites=sum(a['coWrites']for a in data),changed=sum(a['coMoves']for a in data),
  tideNextPoseWrites=dict(Counter(k for a in data for k,s in events(a)if 'syncShell' in s)))
print(json.dumps(dict(settled=tab(rows[:2]),click=tab(rows[2:3]),post=tab(calls),
  steady=tab(calls[1:]),fullSites={i:s for i,s in enumerate(sites) if any(op=='full' and j==i for tape in tapes for op,j,n in tape)}),indent=2))
