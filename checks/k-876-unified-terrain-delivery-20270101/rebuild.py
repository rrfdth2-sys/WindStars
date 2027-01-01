"""From the private, self-contained archive, rebuild all 123 player files in a new directory."""
from pathlib import Path
import sys,subprocess,hashlib,json,os
if not __debug__:raise SystemExit('assertions must be enabled')
os.umask(0o077)
root=Path(__file__).resolve().parent
if len(sys.argv)!=2:raise SystemExit('python3 -B rebuild.py ../new-build')
out=Path(sys.argv[1]).absolute()
assert not out.is_symlink() and not out.exists() and not out.resolve().is_relative_to(root)
def h(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def check(folder,count):
 lines=(folder/'SHA256SUMS').read_text('utf-8').splitlines()
 assert len(lines)==count-1
 seen=set()
 for line in lines:
  digest,key=line.split('  ',1)
  p=folder/key
  assert p.resolve().is_relative_to(folder.resolve()) and not p.is_symlink()
  assert key not in seen and h(p)==digest,key
  seen.add(key)
 return seen|{'SHA256SUMS'}
check(root,16)
base=root/'base/WindStars-DryBank-Integrated-Offline-20270101.zip'
assert h(base)=='7392383b14f97f596851025e10989291d3e9bab9e5b5e704ae6e58f4f658f04b'
subprocess.run([sys.executable,'-B',root/'build-land.py',base,out],check=True)
for name in ['source.json','build.json','launcher.json','files.json']:
 assert (out/name).read_bytes()==(root/name).read_bytes(),name
assert h(out/'production/manifest.json')==h(root/'manifest.json')
app=out/'WindStars-DryBank-Complete-Terrain-20270101'
for a,b in [('START.zh-CN.txt','README.zh-CN.txt'),('PLAYER-SHA256SUMS','SHA256SUMS')]:
 with (app/b).open('xb')as f:f.write((root/a).read_bytes())
assert h(app/'SHA256SUMS')==json.loads((root/'player.json').read_bytes())['manifestSHA']
assert check(app,123)=={p.relative_to(app).as_posix() for p in app.rglob('*') if p.is_file()}
result=subprocess.check_output(['node','play.mjs','--verify'],cwd=app,text=True).strip()
assert result=='OK 101 0422212c037701cba183826049e1f759498144af41b561bfd7d8882b89f4dd56'
print(result)
print('Verified all 123 player files, including 121 runtime files. No game or profile opened.')
