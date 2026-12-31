"""Check neutral boot points against the original static GLB, independently of Rapier."""
import sys,math,io,contextlib,runpy,json,hashlib
from pathlib import Path
assert __debug__
base=Path(sys.argv[2]);g=Path(__file__).with_name('geometry.py')
assert hashlib.sha256(g.read_bytes()).hexdigest()=='ff0395159580594ae7dc6f8ba49c4b43e71842f60ee5c9f85822f9796dc8fad4'
buf=io.StringIO()
with contextlib.redirect_stdout(buf):env=runpy.run_path(str(g))
assert buf.getvalue().encode()==(base/'contact.json').read_bytes()
def rows(b):return list(map(json.loads,b.splitlines()))
b=env['pack'](base/'neutral.jsonl.gz.b64')
r=rows(b)
probe,=[k[1]for k in r if k[0]=='probe']
assert probe['rockVerified']and probe['terrainType']==7
fs={k[1]:k for k in r if k[0]=='frame'}
boots={k[1]:k[2]for k in r if k[0]=='feet'}
gaps={t:env['gap'](k[8:11])for t,k in fs.items()}
s=[]
for v in probe['metrics']:
 t=v['tick'];sole=boots[t]
 side=v['contacts'][0]
 near=env['groundNormal'](fs[t][8:11]);distances=[]
 for (_,p),test in zip(sole,v['boots'],strict=True):
  x,y,z=p;ys=env['hits']((x,23,z),(0,-1,0))
  separation=env['signed'](p)
  # A vertex minimum over the whole boot must be <= a single sample.
  assert abs(separation)+.0001>=test['rockDist']
  dv=y-(23-ys[0])if ys else None
  if dv is not None:assert dv+.001>test['underBoot']
  distances.append(dict(lowestPointSigned=separation,verticalClearanceAtLowest=round(dv,5)if ys else None))
 s.append(dict(step=t,position=fs[t][8:11],closestFacet=near,normalDeg=round(math.degrees(math.acos(side[3][1])),3),boots=distances))
occ=[]
for v in r:
 if v[0]!='view':continue
 eye=v[3][:];eye[1]+=1.46
 if env['sight'](v[2],eye):occ.append(v[1])
print(json.dumps(dict(neutral=env['sha'](b),count=len(fs),capsuleMinimum=round(min(gaps.values()),6),eyeOccluded=occ,
 sampled=s,remark='First upward surface beneath x,z from y=23. Negative values are below the local surface. Minimum vertex distance differs from lowest vertex distance.'),indent=1))
