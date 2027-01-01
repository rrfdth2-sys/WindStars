"""Exact desktop artifacts, extracted only into a new disposable test area."""
import json,os,sys,hashlib,zipfile,subprocess,io
from pathlib import Path,PurePosixPath
if not __debug__:raise SystemExit('enable assertions')
os.umask(0o077)
old,seat,dry,overlay,binary,target=[Path(x).resolve() for x in sys.argv[1:]]
here=Path(__file__).resolve().parent
pins=here.parent/'k-876-drybank-desktop-qa-20270101'/'identity.json'
sha=lambda b:hashlib.sha256(b).hexdigest()
def h(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def manifest(data):
 m=hashlib.sha256()
 for k in sorted(data):m.update(k.encode()+b'\0'+data[k]+b'\0')
 return m.hexdigest()
assert not target.exists()
assert h(pins)=='a7ef2b4fe5c24fde59a9e3a00d6d35931f9524498a405439c5cbbe9a43d7048c'
meta=json.loads(pins.read_bytes())
assert h(overlay)==meta['delta']['sha256']
assert h(binary)=='62404d328d63a83b1c99116d53f3df17e51b9e7a2804edb9d7b99c829b63c06f'
target.mkdir()
env=dict(HOME=str(target),LANG='C.UTF-8',PATH=os.environ['PATH'],TMPDIR=str(target))
browser=subprocess.check_output([binary,'--version'],text=True,env=env).strip()
assert browser.endswith('160.0.8195.19')
out=dict(prior=h(pins),overlay=h(overlay),binary=h(binary),browser=browser,builds={})
def write(d,n,b):
 p=PurePosixPath(n)
 assert n==str(p) and not p.is_absolute() and '..' not in p.parts
 path=d/p;path.parent.mkdir(parents=True,exist_ok=True)
 with path.open('xb')as f:f.write(b)
with zipfile.ZipFile(overlay) as q:
 assert len(q.namelist())==8 and not q.testzip()
 for side,archive in [('Seat',seat),('DryBank',dry)]:
  pin=meta['launch'][side]; app=target/side
  assert h(archive)==pin['archive']
  with zipfile.ZipFile(archive) as z:
   root,={n.split('/')[0] for n in z.namelist()}
   rd=lambda n:z.read(root+'/'+n)
   if side=='Seat':
    source={f.relative_to(old).as_posix():f.read_bytes()for f in old.rglob('*') if f.is_file() and 'node_modules'not in f.parts}
   else:
    with zipfile.ZipFile(io.BytesIO(rd('Recovery/DryBank-Inputs.zip')))as k:
     source={n[16:]:k.read(n)for n in k.namelist() if n.startswith('candidate/coach/')}
   assert len(source)==(870 if side=='Seat' else 876) and manifest(source)==pin['source']
   assert sha(source['src/main.ts'])==meta['sameMain']
   for k,v in meta['sharedModules'].items():assert sha(source['src/core/'+k+'.ts'])==v
   paths=[n[len(root)+1:]for n in z.namelist() if n.startswith((root+'/web/',root+'/runtime/'))or n in [root+'/play.mjs',root+'/Play-High.cmd']]
   assert len(paths)==pin['unchangedStockFiles']==120 and sha(rd('play.mjs'))==pin['stock']
   art=[dict(name=n[4:],bytes=len(rd(n)),sha256=sha(rd(n))) for n in sorted(paths) if n.startswith('web/')and not n.startswith('web/assets/')and n!='web/index.html']
   assert len(art)==70 and sha(json.dumps(art,ensure_ascii=False,separators=(',',':')).encode())==meta['art']
   for n in paths:write(app,n,rd(n))
   assert '160.0.8195.19' in rd('runtime/browsers.json').decode()
   for n,v in pin['overlay'].items():
    b=q.read('WindStars-Desktop-Save-QA/'+side+'/'+n); assert sha(b)==v
    write(app,n,b)
   vs={}
   for name in ('play.mjs','save-qa.mjs'):
    vs[name]=subprocess.check_output(['node',name,'--verify'],cwd=app,env=env,text=True).strip()
    assert vs[name]=='OK 101 '+pin['web']
   out['builds'][side]=dict(source=pin['source'],sourceFiles=len(source),archive=h(archive),verify=vs,web=pin['web'],appFiles=len(paths),art=meta['art'],artCount=len(art),sharedModules=7,main=meta['sameMain'],launcher=h(app/'save-qa.mjs'),port=h(app/'save-port.mjs'))
   print(side,len(source),pin['web'],len(paths),len(art),flush=True)
(target/'identity.json').write_text(json.dumps(out,indent=1)+'\n')
