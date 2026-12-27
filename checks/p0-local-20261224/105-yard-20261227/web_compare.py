"""Compare isolated high-quality game entries, including decoded pixels. No image output."""
from stats import *
from collections import Counter
def compare(L,A,B):
 from PIL import Image, ImageChops
 left,right=L/A,L/B
 x,y=[read(d/'record.json') for d in (left,right)]
 a,b=[web(d) for d in (left,right)]
 for k in ('browser','quality','fixed','solves','oldHash','old','entryStep','inputs','trajectory','interlockTrace','matrices','active','cells'):
  assert a[k]==b[k],k
 assert x['plan']==y['plan'] and x['viewport']==y['viewport']
 assert a['routeQueries']==304*216 and b['routeQueries']<a['routeQueries']
 proofs=[u['yard']['proof'] for u in y['steps']]
 assert all(r['yard']['tests']==(1 if reused else 305) for r,reused in zip(y['steps'],proofs))
 different={}
 for group,keys in [('frames',['lights','counts','fish','flag']),('rows',['pose','anim','quality','ground','scale','readbackPose','readbackStatus']),('frame',['draw','tri','colliders','programs','active','steps','fixed','pins','fullIndexes','ownerSteps','epoch','fallback','retired','woken'])]:
  extract=lambda z: [e['frame'] for e in z['rows']] if group=='frame' else z[group]
  for k in keys:different[group+'.'+k]=sum(u[k]!=v[k] for u,v in zip(extract(x),extract(y)))
 assert all(r['frame']['pins'] and not r['frame']['fallback'] for o in (x,y) for r in o['rows'])
 pixels={}
 for k in a['images']:
  m,n=[Image.open(d/(k+'.png')).convert('RGBA') for d in (left,right)]
  assert m.size==n.size
  diff=ImageChops.difference(m,n)
  data=diff.get_flattened_data() if hasattr(diff,"get_flattened_data") else diff.getdata()
  count=sum(any(p) for p in data)
  pixels[k]=dict(size=m.size,changed=count,maximum=max(x[1] for x in diff.getextrema()),meanAbsolute=round(sum(sum(p) for p in data)/4/m.width/m.height,5))
 return dict(pair=[a,b],reuse=sum(proofs),rechecked=[r['yard']['tick'] for r in y['steps'] if not r['yard']['proof']],differentFrames=different,pixels=pixels)
def station(d):
 r=read(d/'station.json');z=r['steps'];i=r['init']
 assert not r['errors'] and r['old']==i['legacy']==8 and r['last']-r['first']==len(z)==r['realSolverDelta']
 assert i['quality']==2 and i['ground'] and i['clickable'] and not i['hidden']
 assert [t[:2] for t in r['trust']]==[['pointerdown',True],['click',True]]
 assert r['counts'][0]==r['counts'][2]==r['counts'][1]-1
 assert r['moving']>0 and r['rest']==0 and r['blocked'] and r['unblocked']
 assert r['firstStop']['kind']=='brake-both' and r['firstStop']['reason']=='route-blocked-or-storage-full'
 assert all(not w.get('proof') and w['in'][-1]==1/60 for w in z)
 assert all(t[1]==t[2] and t[8]==8 for t in r['frames'])
 assert any(t[5] for t in r['frames']) and any(not t[5] for t in r['frames'])
 commands=Counter(w.get('status','pending') for w in z)
 assert commands['request-point'] and commands['run']
 return dict(raw=file(d/'station.json'),**{k:r[k] for k in ('init','old','trust','events','first','last','moving','rest','counts','start','remove','firstStop','blocked','unblocked','realSolverDelta','browser','web','keys','errors')},
   commands=dict(commands),queries=sum(w.get('tests',0) for w in z),distribution=dict(Counter(w.get('tests',0) for w in z)),
   reuse=0,inputs=digest([w['in'] for w in z]),trajectory=digest([w['out'] for w in z]),trace=digest(z),
   observedFrames=len(r['frames']),step=stats([w['total'] for w in z]),safety=stats([w['ms']['safety'] for w in z]))
if __name__=='__main__':
 l=Path(sys.argv[1])
 print(json.dumps(station(l/sys.argv[2]) if len(sys.argv)==3 else compare(l,*sys.argv[2:4]),indent=2))
