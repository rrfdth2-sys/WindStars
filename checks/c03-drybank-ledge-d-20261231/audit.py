"""Rebuild and compare the actual registered D solid and the original scenery in metres.
Usage: python3 -B audit.py DRYBANK PREVIOUS_EVIDENCE EVIDENCE [web]"""
from pathlib import Path
import sys,runpy,hashlib,json,math,struct,gzip,base64,collections
assert __debug__
web=len(sys.argv)==5
if web:assert sys.argv.pop()=='web'
dry,prior,out=map(lambda p:Path(p).resolve(),sys.argv[1:])
def sha(b):return hashlib.sha256(b).hexdigest()
def read(n):return json.loads((out/n).read_bytes())
def pack(n):return gzip.decompress(base64.b64decode((out/(n+'.jsonl.gz.b64')).read_bytes().strip(),validate=True))
assert sha((out/'bake.py').read_bytes())=='518ba90e92384a187569821e255070721b56e84f773d25ca319ac52c95d9a937'
m=runpy.run_path(str(out/'bake.py'))
old=m['geom']
assert read('bake.json')==m['proof']and (out/'ledge.patch').read_bytes()==m['patch']
assert old['digest'](old['s']|{m['name']:m['dst'].encode()})==read('build.json')['source']
# Rapier deduplicates and renumbers positions by first triangle use.
# Check the actual array hash, including triangle winding, in both independent sessions.
order={};pos=[];indices=[]
for face in m['cells']:
 for i in face:
  if i not in order:
   order[i]=len(pos)
   pos.append(m['points'][i])
  indices.append(order[i])
positions=b''.join(struct.pack('<fff',*p)for p in pos)
registered=positions+struct.pack('<%dI'%len(indices),*indices)
sig=sha(registered)
assert sig=='c21abadb2f9c044cf58a83a9051a8ec6b9dd976390c318410dcc7abb95294e41'
assert len(pos)==len(m['points'])==132 and len(indices)==780
new={}
exec(m['g'].split(b'report=dict(')[0],new)
points=[tuple(x+y for x,y in zip(p,m['origin']))for p in struct.iter_unpack('<fff',positions)]
tri=[tuple(points[j]for j in indices[i:i+3])for i in range(0,len(indices),3)]
new['triangles']=tri
new['withbox']=[(new['bounds'](t),t)for t in tri]
def rounded(x):return round(x,6)
def compare(points):
 def one(body):
  values={k:body['gap'](p)for k,p in points.items()}
  worst=min(values,key=values.get)
  return dict(minimum=rounded(values[worst]),step=worst,within3cm=sum(abs(v)<.03 for v in values.values()),
   inside3cm=sum(v<-.03 for v in values.values()),
   samples=[[i,rounded(v)]for i,v in values.items()if i in [27,30,42,43,44,45,48,106,127,132,162,192,218,228,229,230,264,300,330,396]])
 return dict(rows=len(points),original=one(old),registered=one(new))
if web:
 rows=[r for r in map(json.loads,(out/'web.jsonl').read_bytes().splitlines())if r['kind']=='frame']
 print(json.dumps(compare({r['step']:r['p']for r in rows}),indent=1))
 sys.exit(0)
baseline=json.loads((prior/'contact.json').read_bytes())
assert sha((prior/'contact.json').read_bytes())=='9ee919ed09d9e2cc0268c53f0f4222137c524ac9d5e7f9379f5c1cc588ca62e7'
proof=dict(registeredSignature=sig,original=old['sha'](old['w']['scenery.glb']),minClippedAbove=.10,arms={})
# Controller clearance is compared to the visual surface separately. The positive part
# is truncated at 10 cm by the original distance routine. Negative distances are retained.
for arm in ('early','normal'):
 raw=pack(arm)
 rows=list(map(json.loads,raw.splitlines()))
 meta=read('native.json')[arm]
 assert sha(raw)==meta['hash']
 measured,=[r[1]for r in rows if r[0]=='support']
 assert measured['geometry']['signature']==sig
 assert measured['geometry']['rotation']==dict(x=0,y=0,z=0,w=1)
 fs={r[1]:r[8:11]for r in rows if r[0]=='frame'}
 armProof=compare(fs)
 assert armProof['registered']['minimum']>0
 views=[]
 for v in rows:
  if v[0]=='view':
   eye=v[3][:];eye[1]+=1.46
   views.append([v[1],old['sight'](v[2],eye),new['sight'](v[2],eye),not(v[5]&2),math.dist(v[2],eye),math.degrees(math.atan2(v[6][0],-v[6][2]))])
 armProof['views']=dict(n=len(views),interceptActual=[v[0]for v in views if v[1]],interceptProxy=[v[0]for v in views if v[2]],
  actorHidden=[v[0]for v in views if v[3]],range=[rounded(fn(v[4]for v in views))for fn in (min,max)],
  yaw=[rounded(views[0][5]),rounded(views[-1][5])])
 _,pre,post,rays,floors=next(v for v in rows if v[0]=='terminal')
 sides=[];seats=[]
 for i,a,d,r,b in rays:
  ov=old['hits'](a,d)[0];nv=new['hits'](a,d)[0]
  sides.append([i,r,b,rounded(ov),rounded(nv),rounded(r-nv)])
 for i,(x,z,y,floor,norm) in enumerate(floors):
  a=(x,21,z);d=(0,-1,0)
  ov,nv=[body['hits'](a,d)for body in (old,new)]
  prev=baseline['arms']['C']['vertical'][i]
  assert [x,z]==prev[:2]
  seats.append([x,z,y,floor,norm[1],rounded(21-ov[0])if ov else None,rounded(21-nv[0])if nv else None,prev[3],prev[4]])
 armProof['sides']=sides;armProof['seats']=seats
 proof['arms'][arm]=armProof
assert proof['arms']['normal']['sides']==proof['arms']['early']['sides']and proof['arms']['early']['seats']==proof['arms']['normal']['seats']
print(json.dumps(proof,indent=1))
