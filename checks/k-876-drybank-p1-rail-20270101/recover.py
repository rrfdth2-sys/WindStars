"""Verify dry-bank player with its four original P1 desktop additions. No game build."""
import json,os,sys,hashlib,zipfile,subprocess,io
from pathlib import Path,PurePosixPath
if not __debug__:raise SystemExit('enable assertions')
os.umask(0o077)
cold,proof,dry,delta,binary,target=[Path(x).resolve()for x in sys.argv[1:]]
def sha(b):return hashlib.sha256(b).hexdigest()
def h(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def inventory(data):
 m=hashlib.sha256()
 for k in sorted(data):m.update(k.encode()+b'\0'+data[k]+b'\0')
 return m.hexdigest()
assert not target.exists() and h(cold/'identity.json')=='e248998c8aa6d8b6562ad5974fc39c498343ff3fde51450527fcb3dc04aad0b5'
p=json.loads((cold/'identity.json').read_bytes()); b=p['builds']['DryBank']
assert h(proof/'build.json')==p['build'] and h(proof/'overlay.json')==p['payload']
prod=json.loads((proof/'build.json').read_bytes())
assert b['web']==prod['manifest'] and b['pinnedSource']==prod['source']
assert prod['sourceChanges']==['src/core/manage.ts']and h(proof/'preview.patch')==prod['patch']
assert h(binary)==p['binary'] and h(dry)==b['archive'] and h(delta)==p['p1']
target.mkdir()
env=dict(HOME=str(target),LANG='C.UTF-8',PATH=os.environ['PATH'],TMPDIR=str(target))
assert subprocess.check_output([binary,'--version'],text=True,env=env).strip()==p['browser']
app=target/'DryBank'
def put(n,data):
 path=PurePosixPath(n)
 assert n==str(path) and not path.is_absolute() and '..'not in path.parts
 f=app/n;f.parent.mkdir(parents=True,exist_ok=True)
 with f.open('xb')as g:g.write(data)
with zipfile.ZipFile(dry)as z,zipfile.ZipFile(delta)as patch:
 root,={k.split('/')[0]for k in z.namelist()}
 rd=lambda k:z.read(root+'/'+k)
 with zipfile.ZipFile(io.BytesIO(rd('Recovery/DryBank-Inputs.zip')))as s:
  current={n[16:]:s.read(n)for n in s.namelist()if n.startswith('candidate/coach/')}
 # Recover the comparison tree in memory only. No change to the active candidate.
 patchBytes=rd('Recovery/dive.patch')
 assert sha(patchBytes)=='41b5ed3fdbdfb728cf74521b93c86d1e8396696051616298a7e10aef006de873'
 files=dict(current)
 n='src/perf-travel.ts';data=files[n]
 import re
 for hunk in re.split(rb"^@@ [^\n]*@@[^\n]*\n",patchBytes,flags=re.M)[1:]:
  rows=hunk.splitlines(keepends=True)
  after=b''.join(v[1:]for v in rows if v[:1] in (b' ',b'+'))
  before=b''.join(v[1:]for v in rows if v[:1] in (b' ',b'-'))
  assert after and data.count(after)==1
  data=data.replace(after,before)
 files[n]=data
 assert inventory(files)=='9040000a2119be6af4e44487781c897398890d60aab8d9d20800bdeac1a523b3'
 assert len(current)==876 and inventory(current)==prod['before'] and current.keys()==files.keys()
 diff=[n for n in files if files[n]!=current[n]]
 print('source changes',diff,flush=True)
 assert diff==['src/perf-travel.ts'] and sha(current['src/core/manage.ts'])==prod['oldManage']
 names=[k[len(root)+1:]for k in z.namelist()if k.startswith((root+'/web/',root+'/runtime/'))or k in(root+'/play.mjs',root+'/Play-High.cmd')]
 assert len(names)==120
 art=[dict(name=n[4:],bytes=len(rd(n)),sha256=sha(rd(n)))for n in sorted(names)if n.startswith('web/')and not n.startswith('web/assets/')and n!='web/index.html']
 assert len(art)==70 and sha(json.dumps(art,ensure_ascii=False,separators=(',',':')).encode())==b['art']
 for n in names:put(n,rd(n))
 for n,v in b['add'].items():
  d=patch.read('WindStars-DryBank-Desktop-P1-Delta-20270101/Add/'+n)
  assert sha(d)==v
  put(n,d)
 assert len(b['add'])==4 and 'node desktop.mjs --high' in (app/'Play-Desktop.cmd').read_text()
 for n,want in b['verify'].items():
  assert subprocess.check_output(['node',n,'--verify'],cwd=app,env=env,text=True).strip()==want
 assert all(h(app/n)==sha(rd(n))for n in names)
checked=['main.ts','cartography/m02-world-ride.ts','cartography/m02-lift-through.ts','cartography/m02-dual-entry.ts','preview/m04-tour/cascade.ts','preview/m04-tour/cascade-forge.json','physics.ts','game.ts','core/save.ts']
out=dict(reference=h(cold/'identity.json'),stock=prod['before'],desktop=b['pinnedSource'],p1=p['p1'],old876=inventory(files),
 stockChanges=diff,p1Changes=prod['sourceChanges'],sameModules={n:sha(current['src/'+n])for n in checked},
 app=b,entry=prod['index'],superseded=prod['oldIndex'],binary=p['binary'],browser=p['browser'])
(target/'identity.json').write_text(json.dumps(out,indent=1)+'\n')
assert h(target/'identity.json')=='7403ad156a19094808ae580b6be4873b33cfd878275cc71f3c423366711a7eb9'
print('sealed',b['web'],flush=True)
