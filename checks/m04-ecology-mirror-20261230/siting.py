"""Check siting and compare packaged inventories without exporting assets."""
from pathlib import Path
import hashlib,sys,json,math,re
if not __debug__:raise RuntimeError("Assertions required")
src,entry,assets,out=map(lambda p:Path(p).resolve(),sys.argv[1:])
loc=out/'coach'
sha=lambda b:hashlib.sha256(b).hexdigest()
def inventory(base):
 return {f.relative_to(base).as_posix():sha(f.read_bytes()) for f in base.rglob('*') if f.is_file() and 'node_modules' not in f.parts}
def web(base):
 files=inventory(base/'web')
 return files,sha(json.dumps([dict(name=k,bytes=(base/'web'/k).stat().st_size,sha256=files[k]) for k in sorted(files)],ensure_ascii=False,separators=(',',':')).encode())
audit=json.loads((out/'audit.json').read_bytes())
base,after=inventory(src),inventory(loc)
changed=sorted({name for name in base if after[name]!=base[name]})
added=sorted(set(after)-set(base))
assert changed==audit['changed'] and added==audit['added']
assert all(k.startswith('src/preview/m04-tour/') or k=='tools/m04-69.mjs' for k in changed+added)
before,old=web(entry);now,new=web(out/'runner')
assert old==audit['baseWeb'] and new==audit['manifest']
shared=before.items()&now.items()
assert len(shared)==78 and len(before)==len(now)==101
fixed=inventory(assets)
assert len(fixed)==70 and fixed.items()<=shared
runtime=inventory(out/'runner'/'runtime')
assert len(runtime)==17 and runtime==inventory(entry/'runtime')
def core(root):
 file,=(root/'web/assets').glob('three-????????.js')
 body,exports=file.read_bytes().rsplit(b'export{',1)
 return body,dict(pair.split(b' as ') for pair in exports.split(b'}')[0].split(b','))
one,x=core(entry);two,y=core(out/'runner')
assert one==two and set(x)<set(y) and len(y)-len(x)==1
extra,=set(y)-set(x)
assert b"Sphere:"+extra+b",SphereGeometry:" in one
# Original plot centres only. Not collision or clearance tests.
plots=json.loads((src/'src/world/plots.json').read_bytes())
survey={}
for key in ('plants','stones'):
 rows=plots[key]
 inside=[(a,b) for a,b,*_ in rows if -8<=a<=8 and 95<=b<=115]
 assert not inside
 dist,a,b=min((math.hypot(a,b-min(115,max(107,b))),a,b) for a,b,*_ in rows)
 survey[key]=dict(total=len(rows),inside=len(inside),nearestXZ=[a,b],metresToCenterline=round(dist,6))
valley=(src/'src/valley.ts').read_text()
assert all(fragment in valley for fragment in ['let bird = i < 15','i < 38; i++','105 + 8 * cos(a)','i < 6; i++','let rabbit = group(scene)'])
result=dict(scope='Static site coordinates and byte inventory. Not a physical clearance test.',
 unchangedSourceFiles=len(base)-len(changed),plotsSHA256=base['src/world/plots.json'],valleySHA256=base['src/valley.ts'],
 originalFauna=dict(aerialBirds=15,smallWingPairs=23,rabbits=6),boxXZ=[[-8,95],[8,115]],centerlineXZ=[[0,115],[0,107]],survey=survey,
 runtimeIdentical=len(runtime),assetsIdentical=len(fixed),unchangedWebPathsAndBytes=len(shared),webEntries=len(now),
 threeBytesBeforeExports=len(one),threeImplementationSHA256=sha(one),addedThreeExports=["Sphere"])
print(json.dumps(result,ensure_ascii=False,indent=2))
