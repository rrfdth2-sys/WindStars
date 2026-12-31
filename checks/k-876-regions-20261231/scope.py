"""Read-only comparison of two authorized build directories with no copies of private payloads."""
from audit import sha,root,read,existing
import sys,json,re,hashlib
from pathlib import Path
assert __debug__
old,new=[Path(k).resolve()for k in sys.argv[1:3]]
assert new!=old and not new.is_relative_to(old)
def tree(d):
 return {f.relative_to(d).as_posix():f.read_bytes()for k in d.iterdir()if k.name!='node_modules'for f in ([k]if k.is_file()else k.rglob('*'))if f.is_file()}
def digest(xs):
 h=hashlib.sha256()
 for k,v in sorted(xs.items()):h.update(k.encode()+b'\0'+v+b'\0')
 return h.hexdigest()
def manifest(xs):
 return sha(json.dumps([dict(name=k,bytes=len(v),sha256=sha(v))for k,v in sorted(xs.items())],ensure_ascii=False,separators=(',',':')).encode())
base=read(root/'inputs.json')
app=read(root/'candidate/build.json')
proof=read(root/'candidate/identity.json')
s,t=tree(old/'brook/coach'),tree(new/'coach')
assert len(s)==len(t)==876 and s.keys()==t.keys()
assert digest(s)==base['source']==proof['base'] and digest(t)==app['source']==proof['source']
assert [k for k,v in s.items() if t[k]!=v]==[proof['change']]==['src/perf-travel.ts']
assert sha(s[proof['change']])==proof['preFile'] and sha(t[proof['change']])==proof['postFile']
for k,h in base['files'].items():
 assert sha(s[k])==h
 if k!=proof['change']:assert t[k]==s[k]
water='src/cartography/water/'
w=json.loads(s[water+'network.json'])
layers={x['id']:x['layer'] for x in w['bodies']}
dive={'windstars.base.water.'+v['id']:layers[v['body']] for v in w['landmarks']}
assert {b['id']:l for l,r in read(root/'cpu/catalog.json').items() for b in r['buttons'] if b['id'].startswith('windstars.base.water.')}==dive
under=[k for k,l in dive.items() if l in ('L-2','L-1')]
assert under==['windstars.base.water.night-recess','windstars.base.water.east-channel']
assert {x['id']for x in read(root/'cpu.json')['byPoint'] if x['status']=='HOLD_LANDING'}==set(under)
assert len(dive)==7
p,q=[v/'CloudBrook-Private'for v in [old,new]]
a,b=tree(p/'web'),tree(q/'web')
assert manifest(a)==base['web'] and manifest(b)==app['manifest']
assert len(a)==len(b)==101
public=tree(old/'public')
assert len(public)==70 and public.items()<=a.items() and public.items()<=b.items()
assert tree(p/'runtime')==tree(q/'runtime') and len(tree(q/'runtime'))==17
assert sha((p/'Play-High.cmd').read_bytes())==base['cmd']==sha((q/'Play-High.cmd').read_bytes())
assert sha((p/'play.mjs').read_bytes())==base['launcher'] and sha((q/'play.mjs').read_bytes())==app['isolatedLauncher']
assert len(tree(p))==len(tree(q))==120
x,y=sorted(a.keys()-b.keys()),sorted(b.keys()-a.keys())
assert len(x)==len(y)==14 and [k for k in a.keys()&b.keys()if a[k]!=b[k]]==['index.html']
pairs=dict(zip(x,y))
assert all(m!=n and re.match(r'^assets/.*-[a-zA-Z0-9_-]{8}\.js$',m) and m[:-11]==n[:-11]for m,n in pairs.items())
norm={}
for k,data in a.items():
 if k.endswith(('.js','.html')):
  for m,n in pairs.items():data=data.replace(Path(m).name.encode(),Path(n).name.encode())
 norm[pairs.get(k,k)]=data
changed=[k for k,v in norm.items()if b[k]!=v]
assert len(changed)==1 and changed[0].startswith('assets/index-') and len(norm)==len(b)
i=changed[0]
summary=dict(original=base['source'],isolated=app['source'],sourceFiles=876,onlySourceDiff=proof['change'],unchangedSources=875,
 waterFiles={name:sha(s[water+name])for name in ['network.json','catalog.ts','discovery.ts']},waterButtons=dive,
 undergroundWaterButtons=under,baseManifest=manifest(a),testManifest=manifest(b),web=101,launcherTreeSize=120,
 samePublic=70,sameRuntime=17,sameCmd=True,originalWebBytesIdenticalAtSamePath=sum(a[k]==b.get(k)for k in a),
 renamedJs=len(x),sameWhenOnlyMappingChunkFileNames=sum(norm[k]==b[k]for k in b),
 remainingDiff=dict(chunk=i,normalizedOriginalBytes=len(norm[i]),candidateBytes=len(b[i]),normalizedOriginalHash=sha(norm[i]),candidateHash=sha(b[i])),
 scope='Static ID and byte comparison. No extra gameplay coverage. Hash-name normalization for comparison only.')
existing('scope.json',summary)
print(json.dumps(summary))
