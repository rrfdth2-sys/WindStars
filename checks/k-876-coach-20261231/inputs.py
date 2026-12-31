"""Pin the supplied candidate, passenger controls, map and save code. No profile access."""
from pathlib import Path
import sys,hashlib,json
assert __debug__
proof,job=map(Path,sys.argv[1:])
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(proof)=="1f995c678acf77d8318f5fbb89a3a63c64c0b0e3b4b11053629c720446f7208a"
m=json.loads(proof.read_bytes())
tree=job/"brook/coach"
app=job/"CloudBrook-Private"
files={n:sha(tree/n)for n in ("src/main.ts","src/cartography/m02-cabin-camera.local.ts","src/cartography/m02-unified-yard.local.ts","src/cartography/m02-coach-service.local.ts","src/cartography/m02-docked-passenger.local.ts","src/cartography/m02-transfer-native-fixture.ts","src/cartography/m02-transfer-travel.ts","src/cartography/m02-transfer-parking.ts","src/map.ts","src/game.ts","src/world/world.ts","src/core/save.ts","src/core/u01-v2-copy.ts","src/core/m02-save-scope.ts","src/perf-travel.ts","src/exploration/wayfinding.ts","index.html","src/physics.ts")}
assert all(m["filesMatch"].get(n,h)==h for n,h in files.items())
assert sha(app/"play.mjs")==m["launcher"]
assert sha(app/"Play-High.cmd")==m["cmd"]
anchors={"src/main.ts":["rail?.yardTransferSaveTarget?.()","book.data.position = world.locate(yardSave,yaw)"],"src/cartography/m02-transfer-native-fixture.ts":["function openBoarding(","length>=.40&&length<=.88"],"src/cartography/m02-coach-service.local.ts":["return dryAnchor();","m02-coach-occupied","靠窗落座"],"src/map.ts":["ox:58,oz:-93,zoom:1.38"]}
for name,strings in anchors.items():
 assert all(t in (tree/name).read_text()for t in strings)
data={k:m[k]for k in ("source","zipBytes","zipHash","web","launcher","cmd","chromium","playFilesMatched","webFiles","staticMatched","flags")if k in m}
data.update(source=m["trees"][-1]["source"],count=m["trees"][-1]["count"],pins=m["trees"][-1]["pins"],before="e6532acb8d51e31734679932a408dfe74219b841",identityFile=sha(proof),files=files)
print(json.dumps(data,indent=2))
