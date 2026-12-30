"""Recompute deltas against both archived native traces. Only print aggregate receipts."""
from pathlib import Path
import json,sys,math,hashlib
if not __debug__: raise ValueError('assertions required')
P,U=map(lambda t:Path(t).resolve(),sys.argv[1:])
D=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
read=lambda p:json.loads(p.read_bytes())
pins={name:sha((d/'native.json').read_bytes()) for name,d in [('parent',P),('shelf',U),('four',D)]}
assert pins['parent']=='3d632469669b3e013fec18f1bf041090e398d0093ec22bd6343fb8a1db14176b'
assert pins['shelf']=='6e04753eadfddcbdee5824e5a2624de4952f0f34babb21a05ce99bbb1896b00f'
j,u,n=[read(d/'native.json') for d in (P,U,D)]
assert all(z['final'] and not z.get('failure') for z in [j,u,n])
assert j['resources']==n['resources'] and j['lod']==n['lod']
assert u['gates']==n['gates'] and u['assets']==n['assets'] and u['shell']==n['shell']
assert u['contact']==n['contact'] and u['follow']==n['follow']
assert j['beforeTour']==j['afterTour']==u['beforeTour']==u['afterTour']==n['beforeTour']==n['afterTour']
assert j['mounted']==u['mounted']==n['mounted']
def segment(k):
 start=k['trip']['begin']
 end=next(v['steps'] for v in k['events'] if v['id']=='returned')
 return [r for r in k['trace'] if start<=r[0]<=end]
a,b=segment(u),segment(n)
offset=b[0][0]-a[0][0]
assert len(a)==len(b)==433 and offset==12
assert all(x[0]+offset==y[0] and x[1:]==y[1:] for x,y in zip(a,b))
assert all(x[0]+offset==y[0] and x[1:]==y[1:] for x,y in zip(u['pearl'],n['pearl'],strict=True))
def clean(seq):
 return sha(json.dumps([r[1:] for r in seq],separators=(',',':'),ensure_ascii=False).encode())
assert clean(a)==clean(b)
near=n['view'];single=u['view']
for name in ['eye','target','aspect','foot','angle','counts','bead','localParts']:assert near[name]==single[name]
assert near['step']==single['step']+offset and abs(near['FOV']-single['FOV'])<1e-10
M=lambda rec:{e['id']:e for e in rec['events']}
J,N=M(j),M(n)
entrances={k:math.dist(J[k]['p'],N[k]['p']) for k in ['spawn','arrive-roost','arrive-windward','arrive-lake','arrive-prism']}
assert max(entrances.values())<.01
assert all(J[k]['gated']==N[k]['surface'] for k in entrances)
r={'nativeSHA256':pins,'legRows':len(a),'shelfSteps':[a[0][0],a[-1][0]],'fourSteps':[b[0][0],b[-1][0]],
 'offset':offset,'identicalExceptStep':True,'legSHA256IgnoringStep':clean(b),'pearlRows':len(n['pearl']),
 'identicalDropIgnoringStep':True,'viewMatches':['eye','target','aspect','foot','angle','counts','bead','localParts'],
 'fovDegreesDelta':abs(near['FOV']-single['FOV']),'meshHashes':{k:r['sha256'] for k,r in near['counts'].items()},
 'entranceDeltaMetres':entrances,'entranceGateMatches':True,'surfaceMeshes':len(n['resources']),
 'surfaceLodMatches':sum(len(a) for a in n['lod'].values()),'shelfLodMatches':len(n['gates']),
 'surfaceBytes':sum(o['bytes'] for o in n['resources']),'shelfBytes':sum(o['bytes'] for o in n['assets']),
 'scope':'Compare separately archived raw runs to one fresh native four-site session. No chaining progress, imported world, Web or handset assertion.'}
print(json.dumps(r,indent=1))
