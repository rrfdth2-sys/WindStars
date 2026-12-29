"""Read-only cross-check of the small published record. Python 3.10+."""
import hashlib,json,math,statistics
from pathlib import Path
assert __debug__
base=Path(__file__).resolve().parent
def digest(n):return hashlib.sha256((base/n).read_bytes()).hexdigest()
def data(n):return json.loads((base/n).read_text(encoding="utf-8"))
for row in (base/"SHA256SUMS").read_text().splitlines():
    key,name=row.split("  ")
    assert Path(name).name==name and key==digest(name),name
f,n,s=data("fixture.json"),data("native.json"),data("slot.json")
assert f["base"]==n["base"]=="63de75b59f15aaf1cebbc80daa60313360e010ab"
assert f["original"]==n["original"] and f["three"]==n["three"]=="180"
assert f["eligible"]==n["count"]==4026 and len(f["chosen"])==24 and f["originalMatches"]==25756
assert all(p["main"]==p["mirror"]==[4026,14763] and p["mainShadow"]==[0,0] for p in f["poses"])
assert len(f["poses"])==4 and n["patch"]==digest("candidate.patch")
patch=(base/"candidate.patch").read_text()
assert [line[6:] for line in patch.splitlines() if line.startswith("+++ b/")]==[
    "src/world/p0-terrain59.ts","src/world/p0-four-matrix.ts","tools/m04-69.mjs"]
assert n["module"] in patch and f["signature"] in patch and "VITE_WS_PRIVATE_P0_FOUR_MATRIX" in patch
assert n["pairs"]==265716 and len(n["recovery"])==10
assert n["direct"]==dict(initial=False,frozenMiss=True,originalHit=True,candidateHit=True)
assert len(n["frusta"])==12 and sum(i[2] for i in n["frusta"])==48312
assert [i[3] for i in n["frusta"]]==[0]*9+[3292,3238,0]
checks=dict(n["changes"])
assert len(checks)==55
for v,labels in [(0,"first ancestor inactiveMove afterDispose"),(4026,"force clean cleanAgain"),
                  (4025,"rawPosition mirrorAfterMove shadowRead worldWrite localWrite manualLocal manualWorld"),
                  (3950,"parent restoreParent addedThenRemoved")]:
    assert all(checks[label]==v for label in labels.split())
for scenario,k in [("clean",0),("moved",2)]:
    assert n[scenario]["stock"]==dict(compose=8052,multiply=8052,skipped=0)
    assert n[scenario]["trial"]==dict(compose=k,multiply=k,skipped=8052-k)
assert not s["queued"] and s["launches"]==0 and s["lock"]=="busy"
t=n["timing"];rows=t["rows"]
assert t["block"]==24 and t["twoPasses"] and t["warmBlocksOfTwo"]==12
assert [r[0] for r in rows]==[0,1,1,0]*5 and all(min(r[1:])>0 for r in rows)
for name,ix,jx,unit,wins in [("thread",1,3,1000,4),("wall",2,4,1000000,5)]:
    a,b=([r[i]/t["block"]/unit for r in rows] for i in (ix,jx))
    mid=statistics.median
    def tail(xs):return sorted(xs)[math.ceil(len(xs)*.95)-1]
    assert sum(x>y for x,y in zip(a,b))==wins and mid(a)<mid(b) and tail(a)<tail(b)
    print(f"{name} ms/two passes    median {mid(a):.3f} -> {mid(b):.3f} ({100*(mid(b)/mid(a)-1):+.2f}%)"
          f"    block P95 {tail(a):.3f} -> {tail(b):.3f}    faster {wins}/{len(rows)}")
print("Verified. HOLD/OFF. Browser and hardware NOT RUN.")
