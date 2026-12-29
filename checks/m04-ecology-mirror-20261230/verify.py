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
live=get("after.json")
assert live["driver"]==pin(read("walk.mjs")) and live["manifest"]==audit["manifest"]
assert live["mode"]=="after" and live["fresh"] and not live["errors"]
assert live["states"][:6]==early["states"]
assert live["census"]==early["census"] and live["events"][:len(early["events"])]==early["events"]
assert live["launcher"]==audit["launcher"] and float(live["chosenTime"])==12
assert live["entry"]=="https://appassets.androidplatform.net/index.html" and live["viewport"]==dict(width=992,height=600)
states=live["states"]
for s in states:
 assert s["frame"]==s["restored"] and not s["bypass"] and not s["fallback"] and not s["busy"]
 assert s["buffers"]==[1,1] and s["locked"] and not s["lost"] and s["offline"]
 assert s["quality"]==2 and s["weather"]==0 and s["stars"]=="0"
 assert s["colliders"] in (19630,19636) and s["bodies"]==627
 if s["label"]!="spawn":assert not s["flow"] and not s["auto"] and s["canvas"]==[992,600]
if "measurement" in live:
 m=live["measurement"]
 assert m["status"]=="complete" and m["resolution"]==[992,600] and m["dpr"]==m["renderScale"]==1
 assert m["schema"]=="windstars.full-world-perf.v1" and len(m["frames"])>0
 print("native frames",len(m["frames"]))
for key,info in live["images"].items():
 assert key in ["slope","choose","flight","landed","journal"]
 jpg=read("after-"+key+".jpg")
 assert info=={"sha256":pin(jpg),"bytes":len(jpg)}
 assert jpg.startswith(b"\xff\xd8") and jpg.endswith(b"\xff\xd9")
assert {"slope","choose","flight","landed"}<=set(live["images"])
controls=[e for e in live["events"] if e["trusted"]]
assert all(any(e.get("id")==x and e["type"]=="change" for e in controls) for x in ("flow","adaptive","sun"))
assert all(any(e.get("id")=="world" and e["type"]==t for e in controls) for t in ("pointerdown","pointerup"))
keys=[e["key"] for e in controls if e["type"]=="keydown"]
assert {"KeyM","KeyW","KeyS"}<=set(keys)<={"Escape","KeyM","KeyW","KeyS","ControlLeft"}
assert any(e["type"]=="click" and "沿花坡寻蓝蝶" in e.get("label","") for e in controls)
def mark(name):return next(s for s in states if s["label"]==name)
start,air,rest,back=map(mark,("depart-edge","hint-蓝蝶起飞","landed","depart-home"))
assert start["frame"]<air["frame"]<rest["frame"]<=back["frame"]
assert air["grounded"] and rest["grounded"]
assert math.hypot(rest["p"][0],rest["p"][2]-107)<1.12 and abs(rest["p"][1]-14.12)<.86
assert "蓝蝶起飞" in air["route"] and "蓝蝶落在金盏" in rest["route"]
p=live["path"]
assert not any(x[5] for x in p) and all(0<y[0]-x[0]<=6 for x,y in zip(p,p[1:]))
def length(first,last):
 seg=[x[1:4] for x in p if first["frame"]<x[0]<last["frame"]]
 seg=[first["p"]]+seg+[last["p"]]
 gaps=[math.dist(x,y) for x,y in zip(seg,seg[1:])]
 assert max(gaps)<.85
 print(first["label"],last["label"],len(seg),"samples. Largest interval (m)",round(max(gaps),4))
 return sum(gaps)
outbound=length(start,air)
print("outbound distance, m",round(outbound,3))
framing=get("framing.json")
assert framing["foot"]==air["p"]
assert [k["heightOverGround"] for k in framing["rows"] if k["dy"] in (62,144)]==[.136,2.412]
assert live["states"][0]["p"]==base42["p"]
last=p[-1]
print("Last path observation",last)
good=[entry for entry in p if "已收录 · 花粉渡风" in entry[6]]
assert good
observed=good[0]
assert observed[4] and not observed[5] and math.hypot(observed[1],observed[3]-115)<1.12
end={"label":"journal-hud","frame":observed[0],"p":observed[1:4]}
assert abs(end["p"][1]-18.298)<.86 and end["frame"]>back["frame"]
inbound=length(back,end)
print("Measured return to HUD stamp",observed)
print("distance, m",*(round(x,3) for x in (outbound,inbound,outbound+inbound)))
assert not any(j[5] for j in p if start["frame"]<=j[0]<=end["frame"])
for k in ("KeyW","KeyS"):
 pressed=[e["type"] for e in controls if e.get("key")==k]
 assert pressed and len(pressed)%2==0 and pressed==["keydown","keyup"]*(len(pressed)//2)
assert observed[0]==636 and all(j[4] for j in p if start["frame"]<=j[0]<=end["frame"])
assert (round(outbound,2),round(inbound,2),round(outbound+inbound,2))==(9.76,10.14,19.9)
