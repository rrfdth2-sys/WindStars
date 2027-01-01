"""Verify local source references for the isolated return preview without opening any profile."""
import json,sys,hashlib
from pathlib import Path
if not __debug__:raise SystemExit('assertions required')
here=Path(__file__).resolve().parent
root=Path(sys.argv[1]).resolve()
web=root/'local-preview'
src=root/'source/coach'
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def data(path):return json.loads(path.read_bytes())
lease=data(here/'lease.json')
build=data(root/'build.json')
assert build['manifest']==lease['candidate']and build['source']==lease['source']
assert sha(root/'production/observed.json')==build['observer']=='e6670753621aba3c51896612de887f844f379f9290a32f6d16ec89e2b78a8560'
observed=data(root/'production/observed.json')
flags={k:observed['effective'][k]for k in ['VITE_WS_U01_JOINT','VITE_WS_U01_V2_COPY','VITE_WS_M02_UNIFIED','VITE_WS_M02_YARD_SAFE_RELOAD']}
assert set(flags.values())=={'1'}
files=data(root/'files.json')
assert len(files)==121 and sha(root/'files.json')==lease['game']
assert {p.relative_to(web).as_posix():sha(p)for p in web.rglob('*')if p.is_file()}==files
refs=lease['sourceReferences']|{'src/core/u01-v2-copy.ts':'163b7b22fdeb726d1fd1db0d82c355f2a896a1f6d311ec4f10c0aa0fa477977b'}
for name,h in refs.items():assert sha(src/name)==h
assert files['runtime/lib/coreBundle.js']=='5fff298dfc612b706b890b3a560dea8d6eddf01007fe61f5ff4b90d0ca13b145'
assert files['play.mjs']==lease['launcher']
lines=(src/'src/main.ts').read_text().splitlines()
for n,token in [(285,'function save()'),(316,'saveAge = 0'),(446,'world.restore'),(516,'close'),(521,'pagehide'),(523,'visibilitychange'),(524,'document.hidden'),(1183,'transported'),(1199,'(saveAge += dt) > 4'),(1325,'save()'),(1360,'0.1'),(1372,'simulate(step)')]:
 assert token in lines[n-1],n
assert 'step = 1 / 60'in (src/'src/physics.ts').read_text().splitlines()[11]
for n,token in [(39854,'Page.close'),(41300,'close-browser'),(45935,'Browser.close'),(54715,'_browser.close')]:
 assert token in (web/'runtime/lib/coreBundle.js').read_text().splitlines()[n-1],n
assert build['identicalAssets']==70 and build['entries']==101
print(json.dumps(dict(productionSource=build['source'],web=build['manifest'],runtime=len(files),entries=build['entries'],artFromBuild=build['identicalAssets'],observed=build['observer'],flags=flags,sourceFiles=refs,launcher=lease['launcher'],runner=files['runtime/lib/coreBundle.js'],dt=1/60,saveAgeStrictlyGreaterThan=4,frameClamp=.1),indent=1))
