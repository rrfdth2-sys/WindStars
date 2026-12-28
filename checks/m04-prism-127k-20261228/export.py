"""Extract only simulated XYZ, input, game UI, scene geometry and guard telemetry."""
import json,csv,gzip,io,math,sys,hashlib
from pathlib import Path
assert __debug__
w=Path(sys.argv[1]).resolve()
dest=Path(sys.argv[2]).resolve()
r=lambda p:json.loads(p.read_text())
q=r(w/'w1/complete.local.json');s=r(w/'s2/complete.local.json')
assert q['state']=='PRISM' and s['state']=='SURVEY'
assert s['stock']==q['stock'] and s['trip']['inventory']==q['trip']['inventory']
p=q['prism'];p['source']=q['source'];p['reference']=s['source']
p.update(pilot=s['site'],inventory=q['trip']['inventory'],quality=q['probe']['quality'])
def lines(name):return list(map(json.loads,(w/'w1'/name).read_text().splitlines()))
t=lines('path.local.jsonl')
def csvfile(name,fields,values):
 buf=io.StringIO();writer=csv.writer(buf,lineterminator='\n')
 writer.writerow(fields);writer.writerows(values)
 data=buf.getvalue().encode()
 if name.endswith('.gz'):data=gzip.compress(data,mtime=0)
 (dest/name).write_bytes(data)
fields="n x y z layer i hint hp ground wall water cap overlap ds total ray ny steps restored bypass active stars".split()
assert all(z['hp']==z['health']==100 for z in t)
csvfile('walk.csv.gz',fields,[[z[k] for k in fields] for z in t])
csvfile('stops.csv',fields,[[z[k] for k in fields] for i,z in enumerate(t) if i+1 in [24,188,236,386] or (i and z['i']!=t[i-1]['i'])])
p['sticks']=lines('stick.local.jsonl')
lo,hi=p['bounds'];dist=lambda u:math.hypot(*(max(a-v,0,v-b) for a,b,v in zip(lo,hi,u)))
pts=[[z['x'],z['y']+.9,z['z']] for z in t]
p['minPathClearance']=min(map(dist,pts))
p['minHorizontal']=min(dist([x,lo[1],z]) for x,y,z in pts)
p['minBoxGap']=min(math.hypot(*(max(a-v-w,0,v-b-w) for a,b,v,w in zip(lo,hi,u,[.55,.9,.55]))) for u in pts)
assert p['minBoxGap']>=1
p['shelfSamples']=[a for a in r(w/'w1/shelf.local.json')['grid'] if abs(a[1]+84.2)<.05 and -108.95<a[0]<-107.5]
assert all(abs(v[2]+7.095508)<.01 for v in p['shelfSamples'])
(dest/'evidence.json').write_text(json.dumps(p,ensure_ascii=False,indent=1)+'\n')
print(p['minPathClearance'],p['minHorizontal'],p['minBoxGap'],p['shelfSamples'][:2])
