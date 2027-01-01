"""Attest only the original 877 source and its already constructed Web directory."""
from pathlib import Path
import hashlib,json,subprocess,sys
if not __debug__:raise SystemExit('enable assertions')
root=Path(sys.argv[1]).resolve()
src=root/'source'/'coach'
app=root/'WindStars-South-Coach-20270101'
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
assert len(F)==877 and h.hexdigest()=='94a55e144e25a955e7b8ee03349955dfe90514923c164a205b6e9fb9b6b83735'
build=json.loads((root/'build.json').read_bytes())
launch=json.loads((root/'launcher.json').read_bytes())
assert build['source']==launch['source']==h.hexdigest() and build['identicalAssets']==launch['art']==70
assert sha((app/'play.mjs').read_bytes())==launch['launcher']=='00e2975f20da9546fadcd73e10e8842a335da103daaadfb94feda76f39991383'
data={k:sha(v.read_bytes()) for k,v in inventory(app).items()}
assert len(data)==123
assert data.pop('SHA256SUMS')=='e5b5ddf24fb970ca2a46c770800c24aa3a2624bdc3f9468ba995364f15e2fa7e'
assert data=={l[66:]:l[:64]for l in (app/'SHA256SUMS').read_text().splitlines()}
assert data.pop('README.zh-CN.txt')=='5e1979421f0c0856fb2186f3104336feee29bc97a8a7c7e2af21974d4c24e276'
assert len(data)==launch['directFiles']==121
assert sha((root/'files.json').read_bytes())=='d1558e38fa5d4cbf63fdfea21e92c8d1743d63ab68d027fa731b62d2a2afa458'
assert json.loads((root/'files.json').read_bytes())==data
assert sha(F['src/physics.ts'].read_bytes())=='7beee52c5558f34252a57da25db0ddc16fcb5590850c75c1696ec313ec8fb89c'
result=subprocess.check_output(['node',str(app/'play.mjs'),'--verify']).decode().strip()
assert result=='OK 101 '+build['manifest'] and build['manifest']==launch['web']=='aa1a9a9b84ff0e7544be667bb69db53a90ce922565bc8abbad2a937077ad07da'
paths=('src/main.ts','src/game.ts','src/physics.ts','src/world/world.ts','src/world/timber.ts','src/world/sealed-cells.ts','src/world/local-index.ts','src/cartography/m02-coach-service.local.ts','src/cartography/m02-transfer-native-fixture.ts','src/cartography/m02-s43-carrier.ts','src/cartography/m02-s43-install.ts','src/cartography/m02-unified-yard.local.ts','src/cartography/m02-docked-passenger.local.ts','src/perf-travel.ts','src/water/reef.ts','tools/m04-69.mjs')
print(json.dumps({'source':h.hexdigest(),'files':len(F),'build':build,'launcher':launch,'verification':result,'sourceScope':{k:sha(F[k].read_bytes())for k in paths}},indent=1))
