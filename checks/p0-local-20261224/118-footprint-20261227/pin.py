"""Check the untouched authorized R8-96 tree and installed offline entry."""
import sys,json,hashlib
from pathlib import Path
assert __debug__
p,src,pkg=map(lambda a:Path(a).resolve(),sys.argv[1:])
assert hashlib.sha256((p/'prepare.py').read_bytes()).hexdigest()=='065de75d636dfc0be793040043fe6ae3df9d57a919022687d6f0b611edbf19bb'
sys.path.insert(0,str(p))
from prepare import source,manifest,verify,BASE,WEB,SOURCE,sha,file,inventory
fs=source(src)
verify(pkg,WEB)
assert file(pkg/'play.mjs')=='09930fff680975cba6780c086d761d1e64b0193fe6a87fdc250abeb40d4f237d'
deps={k:json.loads((src/'coach/node_modules'/k/'package.json').read_text())['version'] for k in ['three','typescript','vite','@dimforge/rapier3d-compat']}
assert list(deps.values())==['0.180.0','5.9.3','6.4.6','0.17.3']
paths=['src/main.ts','src/sky.ts','src/water/tributary.ts','src/render.ts','src/world/p0-terrain59.ts','src/world/p0-return59.ts','src/world/p0-warm59.ts','tools/m04-69.mjs']
print(json.dumps(dict(commit=BASE,source=SOURCE,files=len(fs),web=WEB,webCount=len(inventory(pkg/'web')),launcher=file(pkg/'play.mjs'),runtime=manifest(pkg/'runtime'),runtimeCount=len(inventory(pkg/'runtime')),versions=deps,pins={k:sha(fs[k]) for k in paths}),indent=2))
