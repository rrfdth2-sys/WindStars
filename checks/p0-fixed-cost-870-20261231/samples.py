"""Attribute V8 sample counts to preexisting microsecond markers. No CPU-time inference."""
import hashlib
import sys,json,collections,bisect,pathlib
D=json.load(open(sys.argv[1]))
P=D['profile']
F={n['id']:n['callFrame'] for n in P['nodes']}
up={v:n['id'] for n in P['nodes'] for v in n.get('children',[])}
counts=collections.defaultdict(collections.Counter)
incl=collections.defaultdict(collections.Counter)
tot=collections.Counter()
def frame(j):
 c=F[j]
 return (c['functionName'],c['url'],c['lineNumber'],c['columnNumber'])
def label(k):return '%s@%s:%s:%s'%k
t=P['startTime']
for delta,leaf in zip(P['timeDeltas'],P['samples']):
 t+=delta
 i=bisect.bisect_right(D['tsWall'],t)-1
 if i>=0 and i<len(D['tsWall']) and i%22<21:
  step=i//22
  phase=D['phase'][i//132]
  seg=D['seg'][i%22]
  cat=phase if phase in ('warm','landing') else 'idle' if phase in ('still','stop','below','brake') else 'move'
  path=[frame(leaf)]
  while leaf in up:
   leaf=up[leaf];path.append(frame(leaf))
  for key in ((cat,seg),('all',seg),('regular',seg) if cat in ('move','idle') else ('transition',seg)):
   counts[key][path[0]]+=1
   incl[key].update(set(path))
   tot[key]+=1

assert all(a<=b for a,b in zip(D['tsWall'],D['tsWall'][1:]))
assert len(D['tsWall'])==22*222 and len(P['samples'])==len(P['timeDeltas'])
assert P['startTime']<D['tsWall'][0]<D['tsWall'][-1]<P['endTime']
assert abs(D['lo']-P['startTime'])<5000 and abs(D['close']-P['endTime'])<5000
def one(k):
 n,u,l,c=k
 return [u,l,c,n]
def top(seg,cat):
 x=incl[cat,seg]
 return [dict(frame=one(k),inclusive=x[k],self=counts[cat,seg][k],idle=incl['idle',seg][k],movement=incl['move',seg][k]) for k in sorted(x,key=lambda k:(-x[k],k)) if x[k]>=50 and k[1].startswith(('m02-unified','sealed-cells','rapier-wasm','p0-','0067'))][:30]
result=dict(source=D['m'],rawSha256=hashlib.sha256(pathlib.Path(sys.argv[1]).read_bytes()).hexdigest(),
 intervalRequestedUs=D['interval'],samples=len(P['samples']),offsetUs=[P['startTime']-D['lo'],P['endTime']-D['close']],
 fixedAttributed=sum(tot['all',s]for s in D['seg']),segments={s:[tot[k,s]for k in ['all','warm','landing','idle','move','regular']] for s in D['seg']},
 columns=['all','warm','landing','no W including release','W','regular'],regularTotal=sum(tot['regular',s]for s in D['seg']),
 selectedInclusive={s:top(s,'regular') for s in ['rail','solve','plan','sweeps']})
p=pathlib.Path(__file__).resolve().parent/'samples.json'
b=(json.dumps(result,ensure_ascii=False,indent=1)+'\n').encode()
if p.exists():assert p.read_bytes()==b
else:p.open('xb').write(b)
print(result['regularTotal'],hashlib.sha256(b).hexdigest())
