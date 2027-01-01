"""Read the built PC files and exact base without loading the game again."""
from pathlib import Path
import sys,hashlib,subprocess,json,os,difflib
if not __debug__:raise SystemExit('enable assertions')
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent/'p0-876-android-guide-20270101'))
from target import CHANGED,BASE,SEED,LIB,files,sha,dig,manifest
T,D=[Path(p).resolve()for p in sys.argv[1:]]
def read(p):return json.loads(p.read_bytes())
def f(p):return sha(p.read_bytes())
original=files(T/'source/coach',True);current=files(D/'final/source/coach',True)
seed=files(D/'seed/source/coach',True)
marker=read(D/'check/target.json')
assert dig(original)==BASE and dig(seed)==SEED and dig(current)==marker['actualSource']=='b06fcf9bc53447fcaf01e2b109c134edaf46a5cea001865d553abab5fb2828e8'
assert len(set(original)-set(current))==0
assert sorted(k for k in current if current[k]!=original.get(k))==CHANGED
assert sorted(k for k in current if current[k]!=seed.get(k))==[LIB]
old=files(T/'WindStars-DryBank-Complete-Terrain-20270101');new=files(D/'WindStars-DryBank-Terrain-Guide-QA')
assert {k:sha(v)for k,v in old.items()}==read(T/'files.json')
assert {k:sha(v)for k,v in new.items()}==read(D/'files.json')
verifyOnly='node','play.mjs','--verify'
for root,table,expected in [(T/'WindStars-DryBank-Complete-Terrain-20270101',old,'0422212c037701cba183826049e1f759498144af41b561bfd7d8882b89f4dd56'),(D/'WindStars-DryBank-Terrain-Guide-QA',new,'e32b700037198003cfcbdd93078a0b149457bb42fcc4c488432261a9d7c3463a')]:
    assert len(table)==121 and manifest({k[4:]:b for k,b in table.items()if k.startswith('web/')})==expected
    assert subprocess.check_output(verifyOnly,cwd=root,text=True).strip()=='OK 101 '+expected
pins=lambda B:json.loads(B['tools/m04-69.mjs'].split(b'const proof=')[1].split(b'\nfunction attachRidge')[0])['files']
a,b=pins(original),pins(current)
assert sorted(k for k in a if a[k]!=b[k])==['src/exploration/wayfinding.ts','src/main.ts']
tool=original['tools/m04-69.mjs']
for k in a:
    if a[k]!=b[k]:tool=tool.replace(a[k].encode(),b[k].encode())
assert tool==current['tools/m04-69.mjs']
m=original['src/main.ts'].decode()
for x,y in [
 ('const signed=underground && wayfinding.hasLocalMarker(p,layer);','// Proximity does not prove readable text. Keep real directions even by a plaque.\n      const forkHint = underground ? mineHint(p) : "";'),
 ('? (signed ? "" : "✧ " + mineHint(p))','? (!forkHint && wayfinding.hasLocalMarker(p,layer) ? "" : "✧ " + forkHint)')]:
    assert m.count(x)==1
    m=m.replace(x,y)
assert m.encode()==current['src/main.ts']
sections={}
for name in ['src/animation/','src/core/','src/cartography/','src/world/','src/traversal/']:
    group={k:b for k,b in original.items() if k.startswith(name)}
    assert group and group=={k:b for k,b in current.items() if k.startswith(name)}
    sections[name]=dict(n=len(group),tree=dig(group))
singles={}
for k in ['src/game.ts','src/character.ts','src/physics.ts','src/land.ts','src/map.ts','src/controls.ts','src/style.css','src/cartography/m02-intertie-switch.ts','src/cartography/m02-unified-yard.local.ts','src/core/manage.ts','src/core/save.ts']:
    assert original[k]==current[k]
    singles[k]=sha(current[k])
for k in ('desktop-save.mjs','Play-High.cmd','web/liora.glb','web/assets/index-DEWQLl1Z.css'):
    assert old[k]==new[k]
    singles[k]=sha(new[k])
def stable(d):return {k[4:]:b for k,b in d.items()if k.startswith('web/')and not k.startswith('web/assets/')and k!='web/index.html'}
assert len(stable(old))==70 and stable(old)==stable(new)
assert manifest(stable(new))=='b2997732e85a4262860b20f54244222073d1f97d52fcbb3eb4178c9ba604e091'
assert read(D/'final/production/observed.json')['flags']==read(T/'production/observed.json')['flags']
table=(D/'check/mounts.table').read_bytes()
assert sha(table)==marker['table']=='3eb7f15b3daccda7187c7293a1b2129aa7be9e7d3fd8cf1d8bb035fe3ae763e3'
assert sha(table).encode()in current[LIB] and b'972f9c434801c386e51e83a4ccc2865b0a53284cbb7377ff296c938ff43e6153'not in current[LIB]
assert table==(D/'seal/mounts.table').read_bytes()
assert len(json.loads(table)['rows'])==6
assert f(D/'check/guide.patch')==f(D/'seal/guide.patch')==marker['patch']
print(json.dumps(dict(base=BASE,candidate=dig(current),changed=CHANGED,originalUnchanged=873,added=2,
    pinsOnly=[k for k in a if a[k]!=b[k]],otherMainLinesIdentical=True,otherSeedFilesIdentical=877,
    sameGroups=sections,sameFiles=singles,visualAssetFiles=70,visualManifest=manifest(stable(old)),
    desktopOnly=True,seal=sha(table),patch=marker['patch'],deltaBytes=(D/'check/guide.patch').stat().st_size,tableBytes=len(table),
    commonDirect=sum(v==new.get(k) for k,v in old.items()),directPerApp=len(new),oldFiles=f(T/'files.json'),newFiles=f(D/'files.json'),
    launcherVerification='both --verify, 101 entries',runtimeCount=sum(k.startswith('runtime/')for k in new),profile=read(D/'launcher.json')['profile']),
    indent=1,sort_keys=True))
