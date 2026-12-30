"""Select local ground/stream samples only. No save data or blueprint exports."""
from pathlib import Path
import json,sys,math,hashlib
work=Path(sys.argv[1]);out=Path(__file__).resolve().parent
raw=json.loads((work/'bank.private.json').read_bytes())
d=json.loads((work/'final/candidate/passage.json').read_bytes())
plan=json.loads((work/'final/new/brook-forge.json').read_bytes())
a=raw['records']
watch=plan['watch'];home=plan['home']
def within(p,xz,r):return math.hypot(p[0]-xz[0],p[2]-xz[2])<r
dry=[p for p in a if within(p,watch,1.22)]
assert len(dry)==73 and all(p[3] is None and p[-1] for p in dry)
ways=[]
for w in raw['ways']:
 first,last=w['points'][0],w['points'][-1]
 nearest=min(w['points'],key=lambda p:math.hypot(p[0]-home[0],p[2]-home[2]))
 ways.append(dict(id=w['id'],title=w['title'],width=w['width'],first=first,last=last,nearestToLanding=nearest))
samples=[p for p in a if p in dry or (p[0]in [341.5,343,344,344.25,345]and p[2]in[73,73.25,73.75,74,77,79,81,83,84.75,85])]
points={k:plan[k]for k in ['home','watch','shoulder','glint']}
report=dict(scope='L0 Creekwind private field. 25 cm survey, checks within 1.22 m horizontal radius only. Actual route in native.json. No train or collision changes.',
 body=raw['id'],name=raw['title'],ways=ways,total=len(a),bounds=[333,64,352,88],pitch=.25,drySamples=len(dry),columns=['X','groundY','Z','waterY','depth','reserved','withinWorld'],points=points,samples=samples)
(out/'survey.json').write_text(json.dumps(report,ensure_ascii=False,indent=1)+'\n')
for f,path in [('native.json','final/candidate/passage.json'),('stock.json','stock/passage.json'),('checked.json','final/checked.json'),('audit.json','final/audit.json')]:
 b=(work/path).read_bytes()
 assert not any(k in b for k in [b'/workspace/',b'/home/',b'file://',b'password',b'token=',b'@'])
 (out/f).write_bytes(b)
print('Survey and CPU results',len(a),len(samples),len(dry),ways)
