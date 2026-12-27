"""Reproduce the R8-96 offline entry and its read-only timing probes in a new private directory."""
import sys,hashlib,json,zipfile,os,subprocess,shutil
from pathlib import Path
if not __debug__:raise SystemExit('requires Python assertions')
os.umask(0o077)
H=Path(__file__).resolve().parent
SOURCE='df70ea270ad09bda48cb0c152b67d7cffeb610029268c16fbeee299f8c40ed7b'
WEB='c16f9b67457dad59685f276dfc8d808086eacafcf01af9d2230f3d2b188ce83a'
ZIP='9fc59fc08a39fe63417d9c412c45869ffe948cc1406ecb89de9f50862196d356'
BUILD='31bd2430111debcb6f868239d9e0744c235bad1833aa7846d18d975d6c03a23a'
BASE='dca786730f968879a06f839a26b68c697d42f74e'
def sha(x):return hashlib.sha256(x).hexdigest()
def file(p):return sha(p.read_bytes())
def put(p,b):
 p.parent.mkdir(exist_ok=True,parents=True)
 with p.open('xb') as f:f.write(b)
def save(p,o):put(p,(json.dumps(o,indent=2,ensure_ascii=False)+'\n').encode())
def inventory(p):
 d={}
 for q in p.iterdir():
  if q.name=='node_modules':continue
  assert not q.is_symlink()
  for f in ([q] if q.is_file() else q.rglob('*')):
   assert not f.is_symlink()
   if f.is_file():d[f.relative_to(p).as_posix()]=f.read_bytes()
 return dict(sorted(d.items()))
def identity(fs):
 s=hashlib.sha256()
 for k,b in sorted(fs.items()):s.update(k.encode()+b'\0'+b+b'\0')
 return s.hexdigest()
def manifest(p):
 return sha(json.dumps([dict(name=k,bytes=len(v),sha256=sha(v)) for k,v in inventory(p).items()],separators=(',',':'),ensure_ascii=False).encode())
def source(base):
 fs=inventory(base/'coach')
 assert len(fs)==853 and identity(fs)==SOURCE
 assert {k:sha(v) for k,v in fs.items()}==json.loads((base/'manifest.local.json').read_bytes())
 return fs
def verify(p,digest):
 assert manifest(p/'web')==digest
 assert manifest(p/'runtime')=='a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99'
 for f in (p/'web/assets').glob('*.js'):
  if f.name.startswith(('index-','sealed-cells-','m02-unified-yard.local-')):subprocess.run(['node','--input-type=module','--check'],input=f.read_bytes(),check=True)
 assert subprocess.check_output(['node',str(p/'play.mjs'),'--verify'],text=True).strip()=='OK 101 '+digest
def stage(base,rebuild,archive,local):
 src=source(base)
 assert file(archive)==ZIP and file(rebuild/'build.json')==BUILD
 report=json.loads((rebuild/'build.json').read_bytes())
 assert report['source']==SOURCE and report['web']['sha256']==WEB and report['flags']==36 and report['effective']==53
 assert (base/'flags.json').read_bytes()==(rebuild/'flags.json').read_bytes()
 versions={k:json.loads((base/'coach/node_modules'/k/'package.json').read_bytes())['version'] for k in ['@dimforge/rapier3d-compat','three','typescript','vite']}
 assert list(versions.values())==['0.17.3','0.180.0','5.9.3','6.4.6']
 stock=local/'stock'
 with zipfile.ZipFile(archive) as z:
  assert len(set(z.namelist()))==len(z.namelist())==123 and z.testzip() is None
  for f in z.namelist():
   root,rel=f.split('/',1)
   assert root==archive.stem and not Path(rel).is_absolute() and '..' not in Path(rel).parts
   if rel.startswith(('web/','runtime/')) or rel=='play.mjs':put(stock/rel,z.read(f))
 assert inventory(stock/'web')==inventory(rebuild/'web') and inventory(stock/'runtime')==inventory(rebuild/'runtime')
 verify(stock,WEB)
 diagnostic=local/'timed'
 assert not diagnostic.exists()
 shutil.copytree(stock,diagnostic)
 probes=json.loads((H/'positions.json').read_bytes())
 altered=[]
 for name,spec in probes.items():
  path=diagnostic/'web/assets'/name
  assert file(path)==spec['sha256']
  original=path.read_text()
  edits=sorted(spec['insertions'])
  assert len({i for i,_ in edits})==len(edits)
  temp=original
  for i,v in reversed(edits):
   assert 0<i<len(original)
   temp=temp[:i]+v+temp[i:]
  path.write_text(temp)
  reread=path.read_text()
  for i,v in edits:
   assert reread[i:i+len(v)]==v
   reread=reread[:i]+reread[i+len(v):]
  assert reread==original
  altered.append(dict(chunk=name,insertions=len(edits),original=spec['sha256'],timed=file(path),reversible=True))
 digest=manifest(diagnostic/'web')
 boot=diagnostic/'play.mjs'
 assert boot.read_text().count(WEB)==1
 boot.write_text(boot.read_text().replace(WEB,digest))
 verify(diagnostic,digest)
 assert inventory(stock/'runtime')==inventory(diagnostic/'runtime')
 assert len([k for k,v in inventory(stock/'web').items() if (diagnostic/'web'/k).read_bytes()!=v])==len(altered)
 assert source(base)==src and file(archive)==ZIP
 r=dict(baseline=BASE,source=SOURCE,files=len(src),archive=ZIP,zipEntries=123,web=WEB,stockLauncher=file(stock/'play.mjs'),timedLauncher=file(boot),productionRebuildManifest=BUILD,webFiles=101,runtimeFiles=17,fixed=70,flags=36,effective=53,versions=versions,probes=altered,timed=digest)
 save(local/'identity.json',r)
 print(json.dumps(r))
if __name__=='__main__':stage(*(Path(x).resolve() for x in sys.argv[1:]))
