"""Read-only comparison against the handed-off desktop tree and A04 mobile control."""
from build import *
work,desktop,prior=map(Path,sys.argv[1:])
ref=desktop/'source/coach'
head=load(work/'android.json')
host=tree(work/'AndroidProject')
assert head['source']==SOURCE and head['androidWeb']==manifest(tree(work/'AndroidProject'/ASSETS))
assert digest(host)==head['projectTree'] and {k:sha(b) for k,b in host.items()}==load(work/'project-files.json')
assert digest(tree(prior/'handoff/AndroidProject'))=='e337dae25c95cc54b71539eef14d8b13ed6b2cd1b685007945087dadb2bc8e39'
assert (prior/'mobile/observer/android-port.mjs').read_bytes()==(work/'android-kit/observer/android-port.mjs').read_bytes()
game=work/'inputs/coach'
fresh=tree(game)
assert len(fresh)==877 and digest(fresh)==load(desktop/'source.json')['source']==SOURCE
reference={p.relative_to(ref).as_posix():p for p in ref.rglob('*')if p.relative_to(ref).parts[0]!='node_modules'and p.is_file()}
assert fresh.keys()==reference.keys() and all(not f.is_symlink() and not (game/k).samefile(f) and f.read_bytes()==fresh[k] for k,f in reference.items())
assert h(work/'inputs/flags.json')==h(desktop/'source/flags.json')
assert h(work/'compilation/build/observed.json')==h(desktop/'production/observed.json')==OBS
old=tree(prior/'handoff/AndroidProject'/ASSETS)
pc=tree(desktop/'WindStars-Journal-Straight-20270101/web')
new=tree(work/'AndroidProject'/ASSETS)
assert len(pc)==len(old)==len(new)==101 and manifest(pc)==WEB
assert manifest(old)=='1fe823081b4d77516aa1a5b94b652e95e8299b7648f2e0c71e7b2ce1f9b23b9c'
public=tree(work/'inputs/public')
assert len(public)==70 and all(pc[k]==old[k]==new[k]==v for k,v in public.items())
assert manifest(public)==ART
assert len(set(pc.items())&set(new.items()))==85 and len(set(old.items())&set(new.items()))==86
tag='assets/index-DEWQLl1Z.css'
assert old[tag]==pc[tag]==new[tag]
priorJava=tree(prior/'handoff/AndroidProject')
oldVer=b'876.DryBank.P1.Trace.4'
assert host[JAVA+'Game.java']==priorJava[JAVA+'Game.java'].replace(oldVer,VER.encode())
assert host[JAVA+'FrameTransfer.java']==priorJava[JAVA+'FrameTransfer.java'].replace(b'D876-A04',REC.encode()).replace(b'DryBank-876-P1-Terrain',LABEL.encode()).replace(LAND.encode(),SOURCE.encode())
def stable(key):
 return sha(fresh[key])
assert h(game/'src/cartography/m02-transfer-native-fixture.ts')==load(desktop/'source.json')['straight']['src/cartography/m02-transfer-native-fixture.ts']['new']
files=['src/preview/m04-tour/notes.ts','src/cartography/m02-transfer-native-fixture.ts','src/core/save.ts','src/core/manage.ts','src/core/files.ts','src/core/u01-v2-copy.ts','src/core/m02-save-scope.ts','src/main.ts','src/land.ts','src/physics.ts','src/game.ts','src/map.ts','src/perf-travel.ts','src/character.ts','src/style.css','src/exploration/wayfinding.ts','src/world/sealed-cells.ts']
assert all(re.search(b"\\b"+s+b"\\b",fresh['src/preview/m04-tour/notes.ts'])for s in (b'windward',b'cascade',b'roost',b'aerie',b'brook'))
print(json.dumps(dict(game=SOURCE,desktopWeb=WEB,traceWeb=manifest(new),sameFilesAndBytes=877,sourceInodesIndependent=True,
 originalAssets=70,originalAssetsDigest=ART,comparedA04=manifest(old),sameBytesVsA04=86,sameBytesVsPC=85,
 driverStyle=sha(pc[tag]),observer=OBS,activeControls={k:stable(k) for k in files},hostUnchangedExceptVersion=True,
 frameTransferUnchangedExceptIdentity=True,gameplayOverlayInDesktop=False,device='NOT RUN'),indent=1,sort_keys=True))
