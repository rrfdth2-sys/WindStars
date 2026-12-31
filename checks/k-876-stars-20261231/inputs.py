"""Pin the supplied candidate, independent game route and save key code. No profile access."""
from pathlib import Path
import sys,hashlib,json
assert __debug__
proof,job=map(Path,sys.argv[1:])
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(proof)=="1f995c678acf77d8318f5fbb89a3a63c64c0b0e3b4b11053629c720446f7208a"
m=json.loads(proof.read_bytes())
tree=job/"brook/coach"
app=job/"CloudBrook-Private"
files={n:sha(tree/n)for n in ("src/main.ts","src/land.ts","src/map.ts","src/game.ts","src/world/world.ts","src/core/save.ts","src/core/u01-v2-copy.ts","src/core/m02-save-scope.ts","src/perf-travel.ts","src/exploration/wayfinding.ts","index.html","src/physics.ts")}
assert all(m["filesMatch"].get(n,h)==h for n,h in files.items())
assert sha(app/"play.mjs")==m["launcher"]
assert sha(app/"Play-High.cmd")==m["cmd"]
anchors={"src/land.ts":["0.55 * (z - 115) + 3 * sin((z - 115) * 0.15)"],"src/main.ts":["[trail(106), 106]","hypot(p.x - m.position.x, p.z - m.position.z) < 1.8","found.push(i);",'el("count").textContent = String(found.length);'],"src/core/save.ts":["windstars.base.star.","JSON.stringify(legacyView(this.data))"],"src/map.ts":["-96:-170,zoom:3.65"]}
for name,strings in anchors.items():
 assert all(t in (tree/name).read_text()for t in strings)
data={k:m[k]for k in ("source","zipBytes","zipHash","web","launcher","cmd","chromium","playFilesMatched","webFiles","staticMatched","flags")if k in m}
data.update(source=m["trees"][-1]["source"],count=m["trees"][-1]["count"],pins=m["trees"][-1]["pins"],before="a44824af5922b7b737269cb9758d0ba8bda5cef6",identityFile=sha(proof),files=files)
print(json.dumps(data,indent=2))
