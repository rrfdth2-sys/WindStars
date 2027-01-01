"""Read-only identity and two-file difference check for the independent return preview."""
import sys,hashlib,subprocess,json,struct
from pathlib import Path
if not __debug__:raise SystemExit("assertions required")
old,player,produced,prior=map(lambda a:Path(a).resolve(),sys.argv[1:])
root=Path(__file__).resolve().parent
h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
j=lambda p:json.loads(p.read_bytes())
def files(path,src=False):
 out={}
 for k in path.iterdir():
  if src and k.name=='node_modules':continue
  for p in [k]if k.is_file()else k.rglob('*'):
   if p.is_file():
    assert not p.is_symlink() and p.resolve().is_relative_to(path)
    out[p.relative_to(path).as_posix()]=h(p)
 return {k:out[k]for k in sorted(out)}
def source(path):
 f=files(path,True)
 assert len(f)==878
 g=hashlib.sha256()
 for k in f:g.update(k.encode()+b'\0'+(path/k).read_bytes()+b'\0')
 return f,g.hexdigest()
new=produced/'source/coach'
a,sa=source(old);b,sb=source(new)
before=j(prior/'identity.json')
assert h(prior/'identity.json')=='fe6eac953131d786a04dc883528e18cd2e43f20a0053b69deaffcfbed4e9ab6e'
assert sa==before['source']=='60324d9f6141d3f3eec49150504e12092735899e57c7536342d22e2b51e68041'
assert sb=='5cb5bdcd19431db0ccfe3d9c0e7ce5f7bf16382f828192f9c4afca26a22bb219'
proof=j(produced/'source.json');build=j(produced/'build.json')
assert h(produced/'source.json')==h(prior/'back-source.json')=='8858d87c43a5809940ddcf784d34d9f17ed612441308af9e91f05a885bf2f164'
assert h(produced/'build.json')==h(prior/'back-build.json')=='ecc03de16b9224f793e69c9482395f5d501f286897fa79625af27aa181268ac2'
assert h(prior/'return.patch')==proof['patch']=='f9a8d1f8ea089c2dcdf8add7ba11c618519494d81bc1dcbe00c7ca68312c6f04'
assert proof['source']==sb==build['source']and proof['oldSource']==sa==proof['reverted']
assert a.keys()==b.keys()
diff={k:[a[k],b[k]]for k in a if a[k]!=b[k]}
assert diff==proof['changed']and set(diff)=={'src/preview/m04-tour/guide.ts','tools/m04-69.mjs'}
for path,rev in [(old,[]),(new,['--reverse'])]:
 subprocess.run(['git','apply','--check',*rev,str(prior/'return.patch')],cwd=path,check=True)
web='781bdc8e9b83e1d8d3b1b0cc7d8eeadac86451729c1a91cbcfea27db0089ac62'
assert build['manifest']==web and build['typecheck']and not build['flagsAdded']
assert h(produced/'files.json')=='78086dd9d88a842eef246a715835821ae2eaf5af1429c847b31d16a8941e67fe'
game=produced/'local-preview'
x,y=files(player),files(game)
assert len(x)==123 and len(y)==121 and y==j(produced/'files.json')
assert x['SHA256SUMS']==before['inventory']
subprocess.run(['sha256sum','--strict','--check','--quiet','SHA256SUMS'],cwd=player,check=True)
for path,d in [(game,web),(player,before['verifiedWeb'])]:
 assert subprocess.check_output(['node','play.mjs','--verify'],cwd=path,text=True).strip()=='OK 101 '+d
assets=files((new/'node_modules').resolve().parent/'public')
assert len(assets)==70 and all(x['web/'+k]==y['web/'+k]==v for k,v in assets.items())
assert all(y[k]==x[k]for k in y if k.startswith('runtime/') or k in ['Play-High.cmd','desktop-save.mjs','web/'+build['css']])
assert sum(k.startswith('runtime/')for k in y)==17
assert y['web/'+build['index']]==build['indexSHA']
assert sum(k.startswith('web/')for k in y)==101
hero=game/'web/liora.glb'
assert h(hero)==before['actor']
with hero.open('rb')as fh:
 mg,n,size,length,kind=struct.unpack('<4sIII4s',fh.read(20))
 assert (mg,n,kind)==(b'glTF',2,b'JSON')
 actor=json.loads(fh.read(length))
assert [len(s['joints'])for s in actor['skins']]==[65] and len(actor['animations'])==28
assert all(v['channels']and v['samplers']for v in actor['animations'])
assert set(k for k in y if k.startswith('web/'))=={'web/'+v['name'] for v in j(produced/'production/manifest.json')}
controls=['src/main.ts','src/game.ts','src/character.ts','src/map.ts','src/land.ts','src/physics.ts','src/world/rail-footing.ts','src/world/world.ts','src/cartography/world.json','src/cartography/m02-world-ride.ts','src/cartography/m02-dual-entry.ts','src/cartography/m02-coach-service.local.ts','src/perf-travel.ts','src/style.css']
controls.extend(k for k in b if k.startswith('src/core/'))
assert all(a[k]==b[k]for k in controls)
assert h(root/'trip.mjs')=='9ddf0a04d507144a56c2e47e14c964d523a3748910e4ad9ed3210eacdfa2cd3e'
assert h(root/'route.txt')=='70afda7a494a9c8d12e150c8349453c2861cd70b332b6a7ff10a28837b75c617'
assert h(root/'run.py')=='6d28116da8bceece132637c56825eb151c8b7f5b5742149f3852c66d37e0980b'
print(json.dumps(dict(baseCommit='cb32616128d7f04a5487b9e6bba22a204f0bdd73',before=sa,source=sb,files=len(b),same=len(b)-len(diff),changes=diff,checkForward=True,checkReverse=True,delta=proof['patch'],web=web,inventory=h(produced/'files.json'),index=build['index'],indexSHA=build['indexSHA'],runtimeFiles=len(y),webFiles=101,sameArt=len(assets),artBytes=sum((game/'web'/k).stat().st_size for k in assets),unchanged={k:a[k]for k in controls},unchangedAssets={k:y[k]for k in ['web/liora.glb','desktop-save.mjs','Play-High.cmd','web/'+build['css']]},launcher=y['play.mjs'],joints=65,clips=28,pins=build['pins'],typecheck=build['typecheck'],deps=proof['dependencies'],addedFlags=build['flagsAdded'],driver=h(root/'trip.mjs'),route=h(root/'route.txt'),runner=h(root/'run.py')),indent=1))
