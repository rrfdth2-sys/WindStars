"""Optional isolated QA-only Vite overlay. No source edits, no install. Explicit opt-in required."""
import os,sys,hashlib,json,shutil,subprocess
from pathlib import Path
assert __debug__
os.umask(0o077)
assert sys.argv[1]=='--empty-only'
a,kit,d=map(lambda s:Path(s).resolve(),sys.argv[2:])
here=Path(__file__).resolve().parent
h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
expect={'build.py':'8ef55b00863a93aa72e468e08d6b4c5cd972468270fe78d7411b069a956b131e',
 'overlay.mjs':'99938ca04e0907f23103cdede68d8c7bad8ec2b7267b322bd7cb06051134ba8a',
 'frame-core.mjs':'1715a10778689614e30214e69f8d456f91acd61306549d6fc0ae6e198444a79a'}
for k,v in expect.items():assert h(a/k)==v
assert h(a/'stock/trace-build.json')=='d3a2552b81f988b3af7aa51c5d3482ea279f980d8b1fd7e61f8b73419d51f033'
assert h(kit/'bundle.json')=='9f52f0d2337e5ae5964b4e8d75533c1f8a7f1e8c351f82379d77c3d1c1132d9a'
assert not d.exists()and shutil.disk_usage(d.parent).free>100*1024*1024
d.mkdir()
for filename in ('build.py','frame-core.mjs'):shutil.copyfile(a/filename,d/filename)
shutil.copyfile(a/'overlay.mjs',d/'stock-observer.mjs')
shutil.copyfile(here/'empty.mjs',d/'empty.mjs')
(d/'overlay.mjs').write_text("import * as stock from './stock-observer.mjs'\nimport {installEmptyGuard} from './empty.mjs'\nexport const {probe,verify}=installEmptyGuard(stock,true)\n")
source=d/'source';source.mkdir()
for f in (a/'source').iterdir():
 if f.name=='node_modules':continue
 for x in [f]if f.is_file()else f.rglob('*'):
  if not x.is_file():continue
  assert not x.is_symlink()
  dest=source/x.relative_to(a/'source')
  dest.parent.mkdir(parents=True,exist_ok=True)
  os.link(x,dest)
deps=source/'node_modules';deps.mkdir()
for p in (a/'mount/node_modules').iterdir():
 if not p.name.startswith('.vite'):(deps/p.name).symlink_to(p.resolve(),target_is_directory=p.is_dir())
subprocess.run([sys.executable,'-B',d/'build.py',kit,a/'mount',d,'stock'],check=True)
stamp=json.loads((d/'stock/trace-build.json').read_bytes())
before=json.loads((a/'stock/trace-build.json').read_bytes())
assert [k for k in before if before[k]!=stamp[k]]==['observed']
from validation import validate
validate(a,d)
(d/'candidate.json').write_text(json.dumps({'observerInput':expect,'overlay':h(here/'empty.mjs'),'default':False,'enabledOnlyForThisCPUFixture':True,'original':before,'candidate':stamp},indent=1)+'\n')
