"""Compare private physical inputs and the shipped launcher without copying the world."""
from pathlib import Path
import json,hashlib,subprocess,zipfile,sys,os
assert __debug__
base,parent,job,archive,binary=[Path(p).resolve()for p in sys.argv[1:]]
app=job/'CloudBrook-Private'
src=job/'brook/coach'
sha=lambda b:hashlib.sha256(b).hexdigest()
hashfile=lambda p:sha(p.read_bytes())
read=lambda p:json.loads(p.read_bytes())
def inv(p,omit=()):
 d={f.relative_to(p).as_posix():f for sub in p.iterdir() if sub.name not in omit for f in ([sub] if sub.is_file() else sub.rglob('*')) if f.is_file()}
 assert not any(x.is_symlink()for x in d.values())
 return d
def digest(d):
 h=hashlib.sha256()
 for k in sorted(d):h.update(k.encode()+b'\0'+d[k].read_bytes()+b'\0')
 return h.hexdigest()
def collect(p):
 d=inv(p,('node_modules',))
 b=(p/'tools/m04-69.mjs').read_text()
 a=b.split('const proof=')[1].split('\nfunction attachRidge')[0]
 obj=json.loads(a)
 files=obj.pop('files')
 assert all(file in d and hashfile(d[file])==v for file,v in files.items())
 return d,dict(source=digest(d),count=len(d),pins=len(files),builderOutsideProof=sha(b.replace(a,'').encode()),otherProof=sha(json.dumps(obj,sort_keys=True).encode()))
sets=[];checks=[]
for p in [base,parent,src]:
 d,c=collect(p);sets.append(d);checks.append(c)
assert [(c['count'],c['pins'],c['source'])for c in checks]==[
 (870,96,'3a2fafd34ad403a461a095772144d1142f2a98225306765c323f5598e2dbc024'),
 (873,99,'902e587e3fdfc8a4634d057416172047e6e58839bb5813b293103299413f971d'),
 (876,102,'9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3')]
assert len(set((q['builderOutsideProof'],q['otherProof'])for q in checks))==1
changes=[]
for a,b,name in zip(sets,sets[1:],['aerie','brook']):
 added=sorted(set(b)-set(a))
 assert added==sorted('src/preview/m04-tour/'+name+x for x in ('-art.ts','-forge.json','.ts'))
 touched=sorted(k for k in a if hashfile(a[k])!=hashfile(b[k]))
 assert touched==['src/preview/m04-tour/tea.ts','tools/m04-69.mjs']
 changes.append(dict(new=added,changed=touched,unchanged=len(a)-len(touched)))
a,b=sets[0],sets[2]
paths=['src/main.ts','src/game.ts','src/core/save.ts','src/core/m02-save-scope.ts','src/core/u01-v2-copy.ts',
 'src/world/world.ts','src/physics.ts','src/preview/m04-tour/guide.ts','src/cartography/m02-lift-through.ts',
 'src/cartography/m02-world-ride.ts','src/cartography/m02-coach-service.local.ts','src/cartography/m02-shaft-entry.ts',
 'src/cartography/m02-unified-yard.local.ts','src/cartography/rail-lift.ts','src/perf-travel.ts']
assert all(hashfile(a[k])==hashfile(b[k])for k in paths)
subtrees={}
for prefix in ('src/cartography/','src/core/','src/world/','src/physics'):
 r=[{k:f for k,f in v.items()if k.startswith(prefix)}for v in (a,b)]
 assert r[0] and digest(r[0])==digest(r[1])
 subtrees[prefix]=dict(count=len(r[0]),hash=digest(r[1]))
use={}
for k,f in b.items():
 if k.startswith('src/')and k.endswith(('.ts','.js','.mjs')):
  rows=[i for i,s in enumerate(f.read_text().splitlines(),1)if 'm02LiftRide'in s]
  if rows:use[k]=rows
assert use=={'src/cartography/m02-lift-through.ts':[97],'src/preview/m04-tour/guide.ts':[90]}
assert 'lift.rider' not in b['src/preview/m04-tour/guide.ts'].read_text()
assert archive.stat().st_size==100073354 and hashfile(archive)=='f7d3949eae1bb9028b2b41117a4ec4445441afe2aacf1a4b9f28a4b57454fae3'
tree=inv(app);assert len(tree)==120
with zipfile.ZipFile(archive)as z:
 ns=[n for n in z.namelist() if '/CloudBrook-Private/'in n and not n.endswith('/')]
 assert len(ns)==len(tree) and {n.split('/CloudBrook-Private/')[1] for n in ns}==set(tree)
 assert all(z.read(n)==tree[n.split('/CloudBrook-Private/')[1]].read_bytes()for n in ns)
web='df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e'
assert subprocess.check_output(['node','play.mjs','--verify'],text=True,cwd=app).strip()=='OK 101 '+web
assert hashfile(app/'play.mjs')=='9b253ca6be0a06f9103151fb4a3fd347fc44bd819c2a81d2ce52f1fc73577974'
assert hashfile(app/'Play-High.cmd')=='b167ded1f322e20495853313f5f96ff5bcc02f341b4d65d6847e310fa33dcc62'
assert hashfile(binary)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
effective=read(job/'brook/web1/observed.json')['effective']
assert effective==read(base.parent/'web1/observed.json')['effective'] and len(effective)==57
assert all(effective[k]=='1' for k in ['VITE_WS_M02_UNIFIED','VITE_WS_U01_V2_COPY','VITE_WS_M02_YARD_SAFE_RELOAD','VITE_WS_PRIVATE_P0_TIDE_127K'])
assert hashfile(job/'production.json')=='8b225c3fcc168ed31b1e11064efb6cbd187570d7c88d349ddb84e2a96af9c343'
prod=read(job/'production.json')
assert prod['typecheck']and prod['source']==checks[-1]['source'] and prod['manifest']==web
static={k:v for k,v in inv(app/'web').items() if not k.startswith('assets/') and k!='index.html'}
same=[k for k,v in static.items() if (base.parent/'web1/runner/web'/k).exists() and v.read_bytes()==(base.parent/'web1/runner/web'/k).read_bytes()]
assert len(same)==70
print(json.dumps({'upstream':'550da8eead73fc0ace95384998b4fa855514892f','trees':checks,'delta':changes,
 'subtrees':subtrees,'filesMatch':{k:hashfile(b[k])for k in paths},'runtimeReadsAndWrites':use,'flags':len(effective),
 'zipBytes':archive.stat().st_size,'zipHash':hashfile(archive),'playFilesMatched':len(tree),'web':web,'webFiles':101,
 'staticMatched':len(same),'launcher':hashfile(app/'play.mjs'),'cmd':hashfile(app/'Play-High.cmd'),'chromium':hashfile(binary)},indent=2))
