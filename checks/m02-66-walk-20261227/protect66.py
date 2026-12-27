"""Read-only 63 source checks and conservative separation from old water volumes."""
from verify66 import BASE,load,sha,readrun,fmt
from native66 import tree,inventory
from pathlib import Path
import hashlib,sys,math,json
assert __debug__
c,old,prev=map(Path,sys.argv[1:4]);s=c/'coach';p=load(BASE/'one/pins.json')
def gitblob(f):
 b=f.read_bytes();return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
assert gitblob(old)=='6e715497838dd4cc6eea17dabdb7d7d194f752d6' and gitblob(prev)=='89b3dbb13da101aadabeff0ce4438de725f48878'
o=load(old);q=load(prev);a=inventory(s)
assert len(a)==854 and tree(a)==p['source']==q['source']
assert len(o['selected'])==36 and all(sha(a[k])==v for k,v in o['selected'].items())
for d in [p,load(BASE/'three/pins.json')]:
 for k in ('source','runtime','digests','web','flags','effectiveFlags','uiCSS','deps'):
  assert q[k]==d[k],k
assert o['css']==p['uiCSS']
n='src/cartography/water/network.json';w=load(s/n);z=load(BASE/'audit.json')['sections']
out=dict(source=p['source'],keysChecked=36,sourceFiles=854,previousBlob65=gitblob(prev),previousBlob63=gitblob(old),
   networkSHA=sha(a[n]),bodies=len(w['bodies']),reference={},hits={})
for body in w['bodies']:
 x,y,b=zip(*body['points']);radius=body['width']*.5 if body['kind'] not in ['lake','pond']else 0.
 out['reference'][body['id']]=dict(layer=body['layer'],minX=min(x)-radius,maxX=max(x)+radius,minZ=min(b)-radius,maxZ=max(b)+radius,maxY=max(y))
for name,parts in [('one',['reverse','forward']),('three',['variant','slowOut','slowIn'])]:
 r,m=readrun(BASE/name)
 for k in parts:
  t=z[k];a=r[t['start']-1:t['end']];u=out['hits'][k]={}
  # Expand the horizontal envelope 30 cm (capsule) plus 4 cm (half of any measured horizontal step).
  assert t['maxMeasuredXZ_Mps']/120<.04
  for id,b in out['reference'].items():
   reach=[v for v in a if b['minX']-.34<=v['x']<=b['maxX']+.34 and b['minZ']-.34<=v['z']<=b['maxZ']+.34]
   if not reach:continue
   h=min(v['y']-b['maxY'] for v in reach)
   assert h>.1+t['maxStepM'][0]
   u[id]=dict(steps=len(reach),minAboveReferenceY=fmt(h))
  assert all(t['dry'] for t in a)
  print(k,u)
(BASE/'protected.json').write_text(json.dumps(out,indent=2)+'\n')
