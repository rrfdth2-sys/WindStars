"""Read the two private surveys, export counts and commitments only."""
from pathlib import Path
import sys,json,hashlib,math,collections,re
assert __debug__
base,work=map(Path,sys.argv[1:])
def load(p):return json.loads(p.read_bytes())
def sha(b):return hashlib.sha256(b).hexdigest()
def digest(x):return sha(json.dumps(x,sort_keys=True,separators=(',',':')).encode())
def classify(p,filename):
 return collections.Counter(x['role'] for x in load(base/'coach/studio/examples/m02'/filename)[p] if 'role' in x)
def read(root):
 spec=load(root/'web-coach.json')
 sources=load(root/'source.manifest.json')
 h=hashlib.sha256()
 for k in sorted(sources):
  data=(root/'coach'/k).read_bytes()
  assert sha(data)==sources[k]
  h.update(k.encode()+b'\0'+data+b'\0')
 assert h.hexdigest()==spec['source'] and len(sources)==849
 assert sha((root/'web.manifest.json').read_bytes())==spec['manifest']['sha256']
 files=load(root/'web.manifest.json')
 assert all(sha((root/'web-coach'/e['name']).read_bytes())==e['sha256'] for e in files) and len(files)==100
 fixed={e['name']:e['sha256'] for e in files if (not e['name'].startswith('assets/') and e['name']!='index.html') or e['name'].endswith('.css')}
 return spec,sources,fixed,files
a,sa,fa,wa=read(base)
b,sb,fb,wb=read(work/'on')
off,so,fo,wo=read(work/'off')
assert sa==so and wa==wo and a['manifest']==off['manifest']
assert fa==fb==fo and len(fa)==71
assert b['allowList']==dict(a['allowList'],VITE_WS_PRIVATE_P0_TIE_78='1')
delta=[k for k in sorted(sa) if sa[k]!=sb[k]]
assert delta==['src/cartography/m02-transfer-native-fixture.ts']
aa,bb=[load(work/('scan'+arm)/'private.json') for arm in 'AB']
assert aa['source']==a['source'] and bb['source']==b['source']
assert aa['visual78']==bb['visual78'] and aa['probes78']==bb['probes78']
def named(c,s):return len(c['owner'])>1 and c['owner'][1].startswith('cartography/'+s+'.ts:') and c['body']=='standalone'
def yard(r):return [c for c in r['geometry'] if named(c,'m02-transfer-native-fixture')]
def dims(c):return tuple(round(v*2000,4) for v in c['h'])
def sig(c):return digest({k:v for k,v in c.items() if k!='owner'})
u,v=yard(aa),yard(bb)
assert (len(u),len(v))==(2549,2121)
inserts=set()
margins=[]
pairs=0
for i,p in enumerate(u):
 if dims(p)!=(170,28,220):continue
 pairs+=1
 # Pair by generator order. The nearest plate can be on the other branch.
 for child in u[i+1:i+3]:
  assert dims(child)==(36,26,36) and child['q']==p['q']
  assert p['enabled'] and child['enabled'] and not (p['forge'] or child['forge'] or p['sensor'] or child['sensor'])
  assert p['indexed'] and child['indexed'] and p['flags']==child['flags']==[0,0,0,15,4294967295,4294967295,.5,0]
  inserts.add(id(child))
  x,y,z,w=(n/math.hypot(*p['q']) for n in p['q'])
  l,m,n=(e-f for e,f in zip(child['p'],p['p']))
  local=[(1-2*(y*y+z*z))*l+2*(x*y+w*z)*m+2*(x*z-w*y)*n,
         2*(x*y-w*z)*l+(1-2*(x*x+z*z))*m+2*(y*z+w*x)*n,
         2*(x*z+w*y)*l+2*(y*z-w*x)*m+(1-2*(x*x+y*y))*n]
  # With identical rotations, these are the minima over all eight corners.
  margins.append([ph-abs(d)-ch for ph,d,ch in zip(p['h'],local,child['h'])])
assert pairs==214 and len(inserts)==len(margins)==428 and min(map(min,margins))>.0005
retained=sorted(sig(c) for c in aa['geometry'] if id(c) not in inserts)
assert retained==sorted(sig(c) for c in bb['geometry'])
assert len(retained)==21364 and len(aa['geometry'])==21792
loaded=[c for c in aa['geometry'] if named(c,'m02-loaded-field-preview')]
lines=collections.Counter(int(c['owner'][1].split(':')[1]) for c in loaded)
assert lines=={77:198,115:540,117:344,195:7,214:136,310:1}
g=base/'coach/studio/examples/m02'
civil=classify('parts','meadow-jade-lift.geometry.json')
jade=collections.Counter(x['role'] for x in load(g/'jade-west-return.geometry.json')['construction']['parts'])
assert sum(civil.values())==198 and sum(jade.values())==136
track=[c for c in u if any('rail-fixed-track.ts' in k for k in c['owner'])]
pieces=collections.Counter()
for c in track:
 h=tuple(round(v*2000) for v in c['h'])
 kind={(26,36):'insert',(28,220):'plate',(102,1720):'sleeper',(24,105):'railFoot',(62,38):'railWeb',(32,77):'railHead',(310,1830):'bedTop',(180,2100):'bedBase'}.get(h[1:],'support')
 pieces[kind]+=1
assert pieces=={'insert':428,'plate':214,'sleeper':107,'railFoot':366,'railWeb':366,'railHead':366,'bedTop':183,'bedBase':183,'support':100}
civilYard=[x for x in u if ':68:33' in x['owner'][1]]
assert len(civilYard)==233 and len(u)==len(civilYard)+len(track)+3
def stats(r):
 g=r['geometry'];q=r['solver']
 return dict(total=len(g),forge=sum(c['forge'] for c in g),nonForge=sum(not c['forge'] for c in g),
   yardStatic=len(yard(r)),indexed=q['indexed'],shallow=q['shallow'],masked=q['masked'],active=r['bootstrap']['active'],
   bodies=r['guards']['guard']['bodies'],vehicles=r['guards']['guard']['vehicles'],lifts=r['guards']['guard']['lifts'],
   staticBoxes=sum(c['kind']=='Cuboid' and c['body']=='standalone' and not c['forge'] for c in g))
print(json.dumps(dict(A=stats(aa),B=stats(bb),changed=delta,matchingSource=848,identicalFixedAndCSS=71,
 fixedAndCSSDigest=digest(fa),retainedDescriptorDigest=digest(retained),visual=aa['visual78'],support=aa['probes78'],
 platePairs=pairs,inserts=len(inserts),minMarginMM=[round(1000*min(v),7) for v in zip(*margins)],clearanceCommitment=digest(margins),
 yard=dict(track=pieces,civil=233,closedBuffer=3),loaded=dict(approachHeads=540,jadeHeads=344,civil=civil,jade=jade,stop=1,otherMesh=7)),indent=1))

