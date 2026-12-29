"""Reconcile the offline records. Never load a profile, game source or save."""
from pathlib import Path
import json,hashlib,math,statistics,sys,re
if not __debug__:raise RuntimeError("Assertions required")
here=Path(__file__).resolve().parent
read=lambda name:(here/name).read_bytes()
get=lambda name:json.loads(read(name))
pin=lambda b:hashlib.sha256(b).hexdigest()
audit,geo,unit=map(get,("audit.json","geometry.json","contracts.json"))
assert audit["base"]=="bcba724f03f2086ca8ba4e57c21dbc6bdd364c98"
assert audit["patchSHA256"]==pin(read("bower.patch"))
assert audit["verify"]==["OK 101 "+audit[k] for k in ("baseWeb","manifest")]
assert (audit["files"],audit["guards"],audit["fixedAssets"])==([860,863],[87,90],70)
assert audit["storageTests"]==30 and audit["rejectedBeforeRead"]==6
assert all(audit[k] for k in ["reverseExact","duplicateRejected","reapplyExact","isolatedProfile"])
assert audit["tsc"]==0 and audit["reachable"]==29 and len(audit["mounts"])==7
assert all(v==1 for v in audit["mounts"].values())
assert unit["count"]==len(set(unit["cases"]))==27
assert geo["triangles"]==sum(row["triangles"] for row in geo["objects"])==5564
assert geo["visibility"]==dict(near=3,underground=0,mediumLow=0,mediumHigh=3,far=0)
assert geo["idleWrites"]==0 and geo["boundsChecks"]==101 and geo["sharedFernPreserved"]
assert geo["addedBufferBytes"]==495260 and geo["movingBufferBytesPerPose"]==27792
assert geo["staticPlantMinAbsX"]>.75
assert geo["source"]=="b5de759d07ade14caf8d92b6ad65337afbaf355716fd659b2b14836ff75a6ed7"
delta=b"\n".join(line[1:] for line in read("bower.patch").splitlines() if line.startswith(b"+") and not line.startswith(b"+++"))
for denied in [b"PointLight",b"createRigidBody",b"ColliderDesc",b"createCollider",b"localStorage",b"sessionStorage",b"requestAnimationFrame",b"setTimeout",b"eval(",b"setInterval",b".warp("]:
 assert denied not in delta
timeouts=get("timeouts.json")
assert [e["record"]["failure"]["phase"] for e in timeouts]==["fixed-daylight","slope"]
for item in timeouts:
 t=item["record"]
 assert t["status"]=="HOLD" and t["closed"] and t["failure"]["name"]=="TimeoutError"
 assert t["manifest"]==audit["baseWeb"] and not t["errors"]
# Original run.json numbers were saved with JavaScript exponents.
import subprocess
subprocess.run(["node","-e",'''const fs=require("fs"),crypto=require("crypto"),assert=require("assert/strict")
for(const row of JSON.parse(fs.readFileSync(process.argv[1]))){
 assert.equal(crypto.createHash("sha256").update(JSON.stringify(row.record,null,1)+"\\n").digest("hex"),row.rawHash)
}''',str(here/"timeouts.json")],check=True)
base42=timeouts[0]["record"]["states"][0]
new42=get("meadow.json")["states"][0]
assert base42["frame"]==42
assert {k for k in base42 if base42[k]!=new42[k]}=={"time","renderer"}
assert [new42["renderer"][k]-base42["renderer"][k] for k in ("calls","triangles")]==[3,5564]
site=get("site.json")
assert (site["assetsIdentical"],site["runtimeIdentical"],site["unchangedSourceFiles"])==(70,17,858)
assert site["addedThreeExports"]==["Sphere"]
assert all(v["inside"]==0 for v in site["survey"].values())
print("Natural spawn, step 42, paired render delta +3 draws / +5564 triangles.")
phase=get("phase.json")
assert phase["distanceChecks"]==[18,21] and phase["visibleByRange"]==[0,3]
assert len(phase["samples"])==24
assert all(row["order"]==("AB" if i%2==0 else "BA") for i,row in enumerate(phase["samples"]))
for k in ("before","after","pose"):
 samples=[r[k] for r in phase["samples"]]
 assert min(samples)>0 and statistics.median(samples)/(phase["poses"] if k=="pose" else phase["repeats"])==phase["medians"][k]
assert statistics.median([r["after"]-r["before"] for r in phase["samples"]])/phase["repeats"]==phase["medians"]["pairedDelta"]
phase=get("phase-full.json")
assert phase["distanceChecks"]==[31,34] and phase["visibleByRange"]==[1,4]
assert len(phase["samples"])==24
assert all(row["order"]==("AB" if i%2==0 else "BA") for i,row in enumerate(phase["samples"]))
for k in ("before","after","pose"):
 samples=[r[k] for r in phase["samples"]]
 assert min(samples)>0 and statistics.median(samples)/(phase["poses"] if k=="pose" else phase["repeats"])==phase["medians"][k]
assert statistics.median([r["after"]-r["before"] for r in phase["samples"]])/phase["repeats"]==phase["medians"]["pairedDelta"]

early=get("meadow.json")
assert early["driver"]==pin(read("walk.mjs")) and early["manifest"]==audit["manifest"]
assert early["mode"]=="after" and not early["errors"] and early["fresh"]
assert early["states"][-1]["label"]=="slope"
assert early["states"][-1]["hour"]=="12:00"
assert any(e["trusted"] and e["type"]=="click" and e.get("id")=="wayNavigate" for e in early["events"])
assert all(s["quality"]==2 and s["canvas"]==[992,600] and s["offline"] for s in early["states"])
assert all(s["bodies"]==627 and s["colliders"]==19636 and s["locked"] and s["buffers"]==[1,1] for s in early["states"])
assert all(s["restored"]==s["frame"] and not(s["fallback"] or s["bypass"]) for s in early["states"])
assert "沿花坡寻蓝蝶" in early["menus"][0]
img=read("after-slope.jpg")
assert early["images"]["slope"]==dict(bytes=len(img),sha256=pin(img))
parts=[x for x in early["census"]["local"] if "bower-" in x["name"]]
assert sum(x["draws"] for x in parts)==3 and sum(x["triangles"] for x in parts)==5564
assert sorted([x["triangles"] for x in parts])==[386,1440,3738]
print("OK. Candidate image, map offer, original asset inventory, native owner counts, CPU samples and rollback record.")
