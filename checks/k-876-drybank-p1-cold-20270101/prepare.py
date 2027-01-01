"""Exact desktop artifacts, extracted only into a new disposable test area."""
import json,os,sys,hashlib,zipfile,subprocess,io
from pathlib import Path,PurePosixPath
if not __debug__:raise SystemExit('enable assertions')
os.umask(0o077)
pins,proof,seat,dry,overlay,delta,binary,target=[Path(x).resolve() for x in sys.argv[1:]]
here=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
def h(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
assert not target.exists()
assert h(proof/'build.json')=='08a9754d65e5e4d167ed15e273c0b7f7c4ce1e23099d64b71a6dd77b9a46d14a'
assert h(proof/'overlay.json')=='48f0a9ac8e651f0d4a6aff2ef13f622bb97b8d7cee3685c6a078449b24d13001'
assert h(delta)=='64a998b097fcea18b7340221f4352bee14a9c948b0d2e07b6f16200e2754b475'
prod=json.loads((proof/'build.json').read_bytes())
patch=json.loads((proof/'overlay.json').read_bytes())
assert h(pins)=='a7ef2b4fe5c24fde59a9e3a00d6d35931f9524498a405439c5cbbe9a43d7048c'
meta=json.loads(pins.read_bytes())
assert h(overlay)==meta['delta']['sha256']
assert h(binary)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
target.mkdir()
env=dict(HOME=str(target),LANG='C.UTF-8',PATH=os.environ['PATH'],TMPDIR=str(target))
browser=subprocess.check_output([binary,'--version'],text=True,env=env).strip()
assert browser.endswith('158.0.8127.0')
out=dict(p1=h(delta),p1Bytes=delta.stat().st_size,build=h(proof/'build.json'),payload=h(proof/'overlay.json'),prior=h(pins),overlay=h(overlay),binary=h(binary),browser=browser,builds={})
def write(d,n,b):
 p=PurePosixPath(n)
 assert n==str(p) and not p.is_absolute() and '..' not in p.parts
 path=d/p;path.parent.mkdir(parents=True,exist_ok=True)
 with path.open('xb')as f:f.write(b)
with zipfile.ZipFile(overlay) as q,zipfile.ZipFile(delta)as p1:
 assert not p1.testzip()
 assert len(q.namelist())==8 and not q.testzip()
 for side,archive in [('Seat',seat),('DryBank',dry)]:
  pin=meta['launch'][side]; app=target/side
  assert h(archive)==pin['archive']
  with zipfile.ZipFile(archive) as z:
   root,={n.split('/')[0] for n in z.namelist()}
   rd=lambda n:z.read(root+'/'+n)
   paths=[n[len(root)+1:]for n in z.namelist() if n.startswith((root+'/web/',root+'/runtime/'))or n in [root+'/play.mjs',root+'/Play-High.cmd']]
   assert len(paths)==pin['unchangedStockFiles']==120 and sha(rd('play.mjs'))==pin['stock']
   art=[dict(name=n[4:],bytes=len(rd(n)),sha256=sha(rd(n))) for n in sorted(paths) if n.startswith('web/')and not n.startswith('web/assets/')and n!='web/index.html']
   assert len(art)==70 and sha(json.dumps(art,ensure_ascii=False,separators=(',',':')).encode())==meta['art']
   for n in paths:write(app,n,rd(n))
   assert '160.0.8195.19' in rd('runtime/browsers.json').decode()
   legacy=side=='Seat'
   if not legacy:assert pin['source']==prod['before'] and pin['web']==prod['priorWeb']
   prefix='WindStars-Desktop-Save-QA/Seat/'if legacy else'WindStars-DryBank-Desktop-P1-Delta-20270101/Add/'
   add=pin['overlay']if legacy else patch['added']
   for n,v in add.items():
    b=(q if legacy else p1).read(prefix+n); assert sha(b)==v
    write(app,n,b)
   launcher='save-qa.mjs' if legacy else 'desktop.mjs'
   cmd='Play-SaveQA.cmd'if legacy else'Play-Desktop.cmd'
   assert 'node '+launcher+' --high' in (app/cmd).read_text()
   assert not (app/('desktop.mjs'if legacy else'save-qa.mjs')).exists()
   web=pin['web']if legacy else prod['manifest']
   vs={}
   for name in ('play.mjs',launcher):
    vs[name]=subprocess.check_output(['node',name,'--verify'],cwd=app,env=env,text=True).strip()
    assert vs[name]=='OK 101 '+(pin['web']if name=='play.mjs'else web)
   assert all((app/n).read_bytes()==rd(n)for n in paths)
   out['builds'][side]=dict(pinnedSource=pin['source']if legacy else prod['source'],archive=h(archive),verify=vs,web=web,appFiles=len(paths),art=meta['art'],artCount=len(art),launcher=h(app/launcher),add=add)
   print(side,web,len(paths),len(art),flush=True)
(target/'identity.json').write_text(json.dumps(out,indent=1)+'\n')
