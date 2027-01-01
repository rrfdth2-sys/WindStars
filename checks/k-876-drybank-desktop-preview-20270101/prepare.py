"""Verify, stage only original inputs and a private working copy. Never open a player or profile."""
import os,sys,json,hashlib,zipfile,subprocess,io,shutil
from pathlib import Path,PurePosixPath
if not __debug__:raise SystemExit("enable assertions")
os.umask(0o077)
here=Path(__file__).resolve().parent
prior=here.parent/'k-876-drybank-desktop-qa-20270101'
seat,old,dry,addon,kit,browser,w=(Path(x).resolve() for x in sys.argv[1:])
assert not w.exists() and w.parent.is_dir() and shutil.disk_usage(w.parent).free>900*1024**2
sha=lambda b:hashlib.sha256(b).hexdigest()
def h(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def dump(p,d):p.write_text(json.dumps(d,ensure_ascii=False,indent=1,sort_keys=True)+'\n')
def put(p,k,b):
 f=PurePosixPath(k)
 assert str(f)==k and not f.is_absolute() and not {'..','Profile','Default','.git','.ssh'}.intersection(f.parts)
 q=p/f;q.parent.mkdir(mode=0o700,parents=True,exist_ok=True)
 with q.open('xb')as a:a.write(b)
pins=prior/'identity.json'
assert h(pins)=='a7ef2b4fe5c24fde59a9e3a00d6d35931f9524498a405439c5cbbe9a43d7048c'
p=json.loads(pins.read_bytes())
assert h(addon)==p['delta']['sha256']
assert h(kit/'bundle.json')=='9f52f0d2337e5ae5964b4e8d75533c1f8a7f1e8c351f82379d77c3d1c1132d9a'
locked=json.loads((kit/'bundle.json').read_bytes())['files']
deps={k:v for k,v in locked.items() if k.startswith('node_modules/')}
assert len(deps)==3234 and all(h(seat/k)==v for k,v in deps.items())
assert {f.relative_to(seat).as_posix() for f in (seat/'node_modules').rglob('*') if f.is_file()}==set(deps)
assert h(browser)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
assert all(h(kit/k)==v for k,v in locked.items() if k.startswith(('Four/','inputs/','ref/','tools/','webA/runner/')))
def digest(d):return sha(b''.join(k.encode()+b'\0'+v+b'\0'for k,v in sorted(d.items())))
w.mkdir(mode=0o700)
env=dict(PATH=os.environ['PATH'],HOME=str(w),TMPDIR=str(w),LANG='C.UTF-8')
ver=subprocess.check_output([browser,'--version'],env=env,text=True).strip()
assert ver=='Chromium 158.0.8127.0'
out=dict(launcherBase=h(pins),overlay=h(addon),buildLock=h(kit/'bundle.json'),browser=ver,binary=h(browser),dependencyFiles=len(deps),art=p['art'],players={})
with zipfile.ZipFile(addon) as addonZip:
 for side,archive in [('Seat',old),('DryBank',dry)]:
  app=w/side
  profile=p['launch'][side]
  assert h(archive)==profile['archive']
  with zipfile.ZipFile(archive)as z:
   root,={k.split('/')[0]for k in z.namelist()}
   read=lambda k:z.read(root+'/'+k)
   if side=='Seat':
    code={f.relative_to(seat).as_posix():f.read_bytes()for f in seat.rglob('*') if f.is_file() and 'node_modules' not in f.parts}
    assert len(code)==870
   else:
    with zipfile.ZipFile(io.BytesIO(read('Recovery/DryBank-Inputs.zip')))as k:
     code={n[16:]:k.read(n) for n in k.namelist()if n.startswith('candidate/coach/')}
     assert len(code)==876
     for n in ['candidate/flags.json','expected/observed.json','expected/manifest.json']:put(w,n,k.read(n))
   assert digest(code)==profile['source']
   selected=[k[len(root)+1:] for k in z.namelist() if k.startswith((root+'/web/',root+'/runtime/')) or k in (root+'/play.mjs',root+'/Play-High.cmd')]
   assert len(selected)==120
   for k in selected:put(app,k,read(k))
   art=[dict(name=n[4:],bytes=len(read(n)),sha256=sha(read(n)))for n in sorted(selected)if n.startswith('web/')and not n.startswith('web/assets/')and n!='web/index.html']
   assert len(art)==70 and sha(json.dumps(art,ensure_ascii=False,separators=(',',':')).encode())==p['art']
   assert h(app/'play.mjs')==profile['stock']
   for n,v in profile['overlay'].items():
    b=addonZip.read('WindStars-Desktop-Save-QA/'+side+'/'+n)
    assert sha(b)==v
    put(app,n,b)
   for n,v in p['sharedModules'].items():
    k='src/core/'+n+'.ts'
    assert sha(code[k])==v
    put(app,k,code[k])
   for cmd in ['play.mjs','save-qa.mjs']:
    assert subprocess.check_output(['node',cmd,'--verify'],cwd=app,text=True,env=env).strip()=='OK 101 '+profile['web']
   out['players'][side]=dict(source=digest(code),files=len(code),archive=h(archive),stockFiles=len(selected),web=profile['web'],assets=len(art),launcherAndQA=True)
   if side=='DryBank':
    for n,b in code.items():put(w/'candidate/coach',n,b)
dir=w/'candidate/coach/node_modules'
dir.mkdir()
# Private writable cache directory. Existing dependencies are reused read-only.
for dep in (seat/'node_modules').iterdir():
 if not dep.name.startswith('.vite'): (dir/dep.name).symlink_to(dep.resolve(strict=True))
shutil.copytree(kit/'webA/runner',w/'reference')
assert h(here.parent/'k-876-drybank-desktop-qa-20270101'/'channel.mjs')==h(w/'DryBank/save-port.mjs')
dump(w/'inputs.json',out)
print('Prepared 870/876 verified modules, both launchers, 3234 dependencies, 70 assets,',ver)
