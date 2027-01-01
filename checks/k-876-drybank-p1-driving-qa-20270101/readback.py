"""Verify an exact returned private ZIP in another directory. No browser or game profile required."""
import sys,os,subprocess,json,zipfile,hashlib
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
os.umask(0o077)
here=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def read(n):return json.loads((here/n).read_bytes())
original,returned,baseline,known,recheck=map(lambda n:Path(n).resolve(),sys.argv[1:6])
summary=read('zip.json')
info=read('build.json')
root=summary['name'].removesuffix('.zip')
assert original.parent!=returned.parent and not original.samefile(returned)
assert original.name==returned.name==summary['name']
assert original.read_bytes()==returned.read_bytes()
assert sha(returned.read_bytes())==summary['sha256'] and returned.stat().st_size==summary['bytes']
assert not recheck.exists()
recheck.mkdir(parents=True)
dest=recheck/'独立回读 + P1'
dest.mkdir()
def files(p):
 return {n.relative_to(p).as_posix():sha(n.read_bytes())for n in p.rglob('*')if n.is_file()and not n.is_symlink()}
orig=files(baseline)
assert len(orig)==124
for name in orig:
 x=dest/name;x.parent.mkdir(parents=True,exist_ok=True)
 os.link(baseline/name,x)
extra='P1-Driving-QA'
with zipfile.ZipFile(returned)as z:
 assert z.testzip()is None
 allow={extra+'/'+n:m for n,m in info['added'].items()}
 assert z.namelist()==sorted(root+'/'+n for n in [*allow,*summary['docs']])
 for name,record in {**allow,**summary['docs']}.items():
  b=z.read(root+'/'+name)
  assert len(b)==record['bytes']and sha(b)==record['sha256']
  if name in allow:
   x=dest/name;x.parent.mkdir(exist_ok=True)
   with x.open('xb')as f:f.write(b)
 for row in z.read(root+'/SHA256SUMS').decode().splitlines():
  h,path=row.split('  ')
  assert h==sha(z.read(root+'/'+path))
env=dict(HOME=str(recheck/'profile-check'),PATH=os.environ['PATH'],TMPDIR=str(recheck),LANG='C.UTF-8',NODE_ENV='production')
def node(cwd,*args):
 return subprocess.check_output(['node',*args],cwd=cwd,text=True,env=env,timeout=30)
verify=node(dest/extra,'driving.mjs','--verify').strip()
assert verify=='OK 101 '+info['web']
assert node(dest,'desktop.mjs','--verify').strip()=='OK 101 '+info['p1']
assert node(dest,'play.mjs','--verify').strip()=='OK 101 '+info['stockWeb']
assert node(dest,here/'compare.mjs',dest,known)==(here/'match.json').read_text()
assert files(dest)=={**orig,**{n:v['sha256']for n,v in allow.items()}}
assert files(baseline)==orig and not Path(env['HOME']).exists()
assert os.getxattr(returned,'user.library-file-id')==os.getxattr(original,'user.library-file-id')
print(json.dumps(dict(packageBytes=summary['bytes'],sha256=summary['sha256'],sameContents=True,independentCopy=True,privateIdentityVerified=True,entryFiles=3,documentationFiles=2,untouchedOriginalFiles=len(orig),effectiveFilesVerified=101,command=verify,createdProfile=False),indent=1))
