"""Attest only the original 877 source and its already constructed Web directory."""
from pathlib import Path
import hashlib,json,subprocess,sys
if not __debug__:raise SystemExit('enable assertions')
root=Path(sys.argv[1]).resolve()
src=root/'source'/'coach'
app=root/'WindStars-Journal-Straight-20270101'
def sha(b):return hashlib.sha256(b).hexdigest()
def inventory(path):
 files={}
 for top in path.iterdir():
  if top.name=='node_modules': continue
  assert not top.is_symlink()
  for f in ([top] if top.is_file() else top.rglob('*')):
   assert not f.is_symlink()
   if f.is_file():files[f.relative_to(path).as_posix()]=f
 return dict(sorted(files.items()))
F=inventory(src)
h=hashlib.sha256()
for k,f in F.items():h.update(k.encode()+b'\0'+f.read_bytes()+b'\0')
assert len(F)==877 and h.hexdigest()=='c0fb5bfd4628709bbc3461ce0abe12157bc0927561c21bfab7c96801d4a0831d'
build=json.loads((root/'build.json').read_bytes())
launch=json.loads((root/'launcher.json').read_bytes())
assert build['source']==launch['source']==h.hexdigest() and build['identicalAssets']==launch['art']==70
assert sha((app/'play.mjs').read_bytes())==launch['launcher']=='0ce94d9a3292a4461c4d0aa87f6fe78048ee1d908eccd902c5ad526481645a5c'
assert len(inventory(app))==launch['directFiles']==121
result=subprocess.check_output(['node',str(app/'play.mjs'),'--verify']).decode().strip()
assert result=='OK 101 '+build['manifest'] and build['manifest']==launch['web']=='b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1'
paths=('src/main.ts','src/game.ts','src/physics.ts','src/world/world.ts','src/world/timber.ts','src/world/sealed-cells.ts','src/world/local-index.ts','src/cartography/m02-coach-service.local.ts','src/cartography/m02-transfer-native-fixture.ts','src/cartography/m02-s43-carrier.ts','src/cartography/m02-s43-install.ts','src/cartography/m02-unified-yard.local.ts','src/cartography/m02-docked-passenger.local.ts','src/perf-travel.ts','src/water/reef.ts','tools/m04-69.mjs')
print(json.dumps({'source':h.hexdigest(),'files':len(F),'build':build,'launcher':launch,'verification':result,'sourceScope':{k:sha(F[k].read_bytes())for k in paths}},indent=1))
