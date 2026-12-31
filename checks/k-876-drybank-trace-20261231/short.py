"""Short native CPU route from two original menu entries. No saved user data."""
from rebase import *
def deps(w,dry):
 assert h(dry)==DRY
 with zipfile.ZipFile(dry)as z,zipfile.ZipFile(io.BytesIO(z.read(DNAME+'Recovery/Offline-Inputs.zip')))as x:
  pins=json.loads(x.read('base/bundle.json'))['files']
  assert len(pins)==5984
  deps={k:v for k,v in pins.items()if k.startswith('node_modules/')}
  assert len(deps)==3234
  for k,v in deps.items():
   b=x.read('base/'+k);assert sha(b)==v
   put(w/safe(k),b)
  return w/'node_modules'
if __name__=='__main__':
 dry,stage,out=[Path(i).resolve()for i in sys.argv[1:]]
 assert not out.exists()
 for n in ('source','build','native','assets'):
  assert read(stage/(n+'.json'))==read(here/(n+'.json')),n
 assert manifest(by(stage/'diagnostic/native/web'))==read(here/'native.json')['observed']
 with tempfile.TemporaryDirectory(prefix='trace-dry-cpu-')as tmp:
  w=Path(tmp)
  assert shutil.disk_usage(w).free>512*1024**2 and not os.statvfs(w).f_flag&os.ST_NOEXEC
  node=deps(w,dry)
  subprocess.run(['node','--check',here/'landings.mjs'],cwd=w,env=env(w),check=True)
  out.mkdir(mode=0o700)
  subprocess.run(['node','--v8-pool-size=1','--max-old-space-size=3100',here/'landings.mjs',stage,out,w],cwd=w,
    env=env(w)|dict(NODE_PATH=str(node)),timeout=165,check=True)
  assert h(dry)==DRY and manifest(by(stage/'diagnostic/native/web'))==read(here/'native.json')['observed']
  assert manifest(by(stage/'diagnostic/build/web'))==read(here/'build.json')['observed']
