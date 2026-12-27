"""Recheck the original, candidate and reversed private inventories. Prints only digests."""
from build import *
import build,integrate
old,new,back=map(Path,sys.argv[1:4]);files=Path(__file__).resolve().parent
o=j(old/'result.json');c=j(new/'result.json');rev=j(back/'result.json')
a=inventory(old/'coach');b=inventory(new/'coach')
assert tree(a)==o['source']==c['baseSource']==rev['source'] and a==inventory(back/'coach')
assert tree(b)==c['source'] and summary(a,b)==c['sourceDiff']
assert len(a)==len(b)==854 and len(changed(a,b))==9
assert tree(runtime(new))==c['current120'] and runtime(old)==runtime(back)
assert tree(runtime(old))==rev['current120']==o['current120'] and len(runtime(old))==120
assert webhash(inventory(new/'runner/web'))==c['web'] and webhash(inventory(old/'runner/web'))==o['web']
for k in (old,new,back):assert len(inventory(k/'runner/web'))==101 and len(inventory(k/'runner/runtime'))==17
assert inventory(old/'runner/runtime')==inventory(new/'runner/runtime')
assert all(j(q/'flags.json')==o['observed']['flags'] for q in (old,new,back))
assert j(old/'flags.json')==j(new/'flags.json')==j(back/'flags.json')
pins={k:sha(v)for k,v in a.items() if (k.startswith('src/world/p0-') or k.startswith('src/exploration/') or
 k in ('src/physics.ts','src/main.ts','src/game.ts','src/core/save.ts','src/core/u01-v2-copy.ts','src/controls.ts') or
 k.startswith('src/cartography/') and k.split('/')[-1].split('.')[0] in ('m02-shaft-register','m02-shaft-turnout','m02-shaft-host','m02-loaded-lift-mechanics','m02-s43-scoped-route','m02-s43-carrier','rail-cart','rail-fixed-track','rail-volume','m02-coach-service','m02-speed-choice','m02-transfer-ground'))}
assert len(pins)>15 and all(a[k]==b[k] for k in pins)
print(json.dumps(dict(sourceFiles=len(a),changed=len(changed(a,b)),unchanged=len(a)-len(changed(a,b)),selected=pins,
 runtimeFiles=len(runtime(new)),reversedRuntime=tree(runtime(back)),loader=h(new/'runner/play.mjs'),deps={'build.py':h(Path(build.__file__)),'integrate.py':h(Path(integrate.__file__))},
 fixedTreeDigest=tree({k:v for k,v in a.items()if a[k]==b[k]}),css=c['uiCSS'],noRailAssetChanges=not any(k.startswith('studio/') for k in changed(a,b))),indent=2))
