"""Verify the saved CloudBrook Chromium take offline. Python 3.10+ and Node.js.
Only reads public hashes and redacted traces, no game or Chrome profile required.
"""
from pathlib import Path
from itertools import groupby
from math import dist,isclose
import hashlib,json,lzma,subprocess
assert __debug__
base=Path(__file__).resolve().parent
sha=lambda data:hashlib.sha256(data).hexdigest()
read=lambda name:json.loads((base/name).read_bytes())
identity=read("identity.json")
assert sha((base/"identity.json").read_bytes())=="1f995c678acf77d8318f5fbb89a3a63c64c0b0e3b4b11053629c720446f7208a"
assert [z["count"] for z in identity["trees"]]==[870,873,876]
assert [identity[x]for x in ("playFilesMatched","webFiles","staticMatched","flags")]==[120,101,70,57]
s=read("streams.json")
raw={}
for kind,seq in s["chunks"].items():
 rows=raw[kind]=[]
 for i,c in enumerate(seq,1):
  assert c["file"]==f"{kind}-{i:03}.jsonl.xz"
  buf=(base/"observed"/c["file"]).read_bytes()
  assert sha(buf)==c["sha256"] and len(buf)==c["bytes"]
  data=lzma.decompress(buf,memlimit=67108864)
  assert sha(data)==c["raw"] and len(data.splitlines())==c["entries"]
  rows.extend(map(json.loads,data.splitlines()))
m,=raw.pop("meta")
# Reproduce JSON.stringify's ordering and shortest decimal numbers byte-for-byte.
order="scope source web boot driver viewport events touch frames changes stores errors runs documents outcome".split()
assert not set(m)&set(raw) and set(order)==set(m)|set(raw)
obj={k:(m|raw)[k] for k in order}
receipt=subprocess.check_output(["node","-e","console.log(JSON.stringify(JSON.parse(require('fs').readFileSync(0,'utf8'))))"],input=json.dumps(obj).encode())
assert len(receipt)==s["inputBytes"] and sha(receipt)==s["receipt"]=="105541c4961a95b3e5fce474bc34544e2a8a9e9ee1b4bcdb8f88eee90891a1a5"
lease=read("lease.json")
assert lease["attempts"]==1 and lease["started"] and lease["exclusive"] and lease["exit"]==0
assert m["driver"]==lease["driver"]==sha((base/"station.mjs").read_bytes())
assert m["source"]==lease["source"]==identity["trees"][-1]["source"]
assert m["web"]==lease["web"]==identity["web"] and m["boot"]==lease["launcher"]==identity["launcher"]
assert lease["chromium"]==identity["chromium"]
assert m["documents"]==3 and m["outcome"]=="COMPLETE" and m["errors"]==[]
f,e,t,w,a=[raw[x]for x in ("frames","events","touch","changes","stores")]
docs=(1,2,3)
def ev(d,k):
 r,=[v for v in e if v["doc"]==d and v["name"]==k]
 return r
def frame(d,k):
 v=ev(d,k)
 x,=[q for q in f if q["doc"]==d and q["n"]==v["n"]]
 assert all(v.get(s,x[s])==x[s]for s in ("car","phase","p","anim"))
 return x
def xyz(x):return x["p"]
def xz(x):return x["p"][::2]
def hit(x):return x and x["hit"]and not x["disabled"]and x["w"]>=30 and x["h"]>=32
def foot(x):
 return x["phase"]=="walk"and x["cap"]and not(x["busy"]or x["driving"]or x["dialog"])and hit(x["stick"])and hit(x["attack"])and not {"forward","back","exit"}&set(x["keys"])
def stop(x):
 return foot(x) and x["anim"]=="idle"and not x["axis"]
def at(x):
 return x["station"]=="m02.tide-ledge.b"and x["service"]==x["car"][0] and x["tide"]and x["tide"][2:] == [True,1,"brake","BRAKE",False,""]
def platform(x):
 return at(x) and stop(x) and x["board"]and hit(x["keys"]["board"])
def seat(x):
 return at(x) and x["phase"]=="ride" and x["busy"] and x["driving"] and x["rider"] and not(x["cap"]or x["board"]or x["attack"]or x["stick"]or x["axis"]or x["dialog"]) and all(hit(x["keys"][s])for s in ("forward","back","exit")) and x["lift"]=="dock" and x["side"]=="low" and x["permit"] and x["pins"]==x["gate"]==[True,False]
run1,run2=m["runs"]
assert run1["fresh"] and not run2["fresh"] and run1["version"]==run2["version"]
assert all(z["clean"]and z["files"]==89 and z["openedAt"]<z["closedAt"]for z in m["runs"])
assert ev(1,"open-request")["empty"] and not ev(3,"open-request")["empty"]
assert run1["closedAt"]<=ev(2,"closed")["ms"]<=ev(3,"open-request")["ms"]<run2["openedAt"]
assert ev(2,"reload-request")["seated"] and ev(2,"navigation")["entry"]
assert ev(2,"closed")["errors"]==ev(3,"closed")["errors"]==0 and e[-1]["name"]=="complete"
assert [v["ms"]for v in e]==sorted(v["ms"]for v in e)
assert [v["doc"]for v in e if v["name"]=="ready"]==list(docs)
assert [k for k,g in groupby(f,lambda x:x["doc"])]==list(docs)
counts=[]
for d in docs:
 z=ev(d,"ready")
 assert z["documents"]==d and z["entry"]and z["ready"]=="1"and z["coarse"]and z["multi"]>=1 and z["q"]==2 and not z["adaptive"] and z["res"]==[800,400,800,400] and z["reload"]==(d==2)
 rows=[x for x in f if x["doc"]==d]
 phases=[k for k,g in groupby(rows,lambda x:x["phase"])]
 assert phases==[["walk","board","ride"],["walk","board","ride","exit","walk"],["walk"]][d-1]
 gaps=[q["n"]-p["n"]for p,q in zip(rows,rows[1:])]
 assert min(gaps)>0 and max(gaps)<=6
 counts.append(dict(doc=d,observations=len(rows),first=rows[0]["n"],last=rows[-1]["n"],maxStepGap=max(gaps),phases=phases))
for x in f:
 assert x["high"] and x["ground"] and x["screen"]==[800,400] and not x["unsafe"]and not x["block"]
 assert x["buffers"]==[True]*2 and x["closed"]==[True]*6 and x["guard"]==[7784,5,2]
 assert x["solver"]==[x["n"],x["n"],0] and x["peers"]==f[0]["peers"]
 assert x["car"]==f[0]["car"] and x["car"][0]=="m02.ridge-tide"and isclose(x["car"][1],1.8) and x["car"][2:]==[0,0]
assert all(q["trusted"] and q["pointer"]=="touch"and not q["off"] and q["under"]==q["key"]and q["car"]==f[0]["car"] for q in t)
gestures=[]
for (doc,id),grp in groupby(t,lambda q:(q["doc"],q["id"])):
 seq=list(grp)
 k=seq[0]["key"]
 assert all(x["key"]==k for x in seq)
 events=["pointerdown","gotpointercapture","pointerup","lostpointercapture"]
 if k=="stick":
  events.insert(2,"pointermove")
  assert seq[2]["x"]<seq[0]["x"] and seq[2]["captured"]
 else:events.append("click")
 assert [q["kind"]for q in seq]==events
 gestures.append((doc,k))
 assert seq[-1]["phase"]==("ride" if k=="exit" else "walk")
 assert seq[-1]["busy"]==(k=="exit") and seq[-1]["cap"]==(k!="exit")
assert gestures==[(d,k)for d,spec in enumerate(("map L-2 chartIn chartIn atlas ws-land stick settings flow close board","board exit settings close stick settings close","stick"),1)for k in spec.split()]
assert [x["n"]for x in t if x["kind"]=="click" and x["key"] in ("board","exit")]==[253,42,114]
assert ev(1,"layer")["layers"]==5 and len(ev(1,"layer")["controls"])==6 and all(not z[1]for z in ev(1,"layer")["controls"])
assert ev(1,"pick")["preview"]=="传送至 L-2 · X -90.2 / Z -198.3"
spawn=frame(1,"settled")
low=frame(1,"stable")
stopped=frame(1,"stopped-platform")
anchor=frame(1,"gear-anchor")
s1=frame(1,"sit1-steady")
back=frame(2,"settled")
s2=frame(2,"sit2-steady")
out=frame(2,"out")
stand=frame(2,"stand")
dry=frame(2,"gear-save-walk")
cold=frame(3,"settled")
end=frame(3,"stopped-resumed")
assert stop(spawn) and dist(xz(spawn),[0,115])<.14 and "L0" in spawn["level"]
assert all(platform(x)for x in (low,stopped,anchor,back,out,stand))
assert all("L-2" in x["level"] for x in (low,anchor,s1,back,s2,out,stand,dry,cold,end))
assert all(seat(x)for x in f if x["phase"]=="ride") and seat(s1)and seat(s2)
assert s1["n"]==ev(1,"reload-while-seated")["n"] and ev(1,"reload-while-seated")["busy"]
assert anchor["p"]==stopped["p"] and s1["p"]==s2["p"] and dist(xyz(s1),xyz(anchor))>1.5
assert all(x["tide"][1]==anchor["tide"][1]for x in (s1,low,stopped))
assert all(x["tide"][1]==back["tide"][1]for x in (s2,out,stand,dry))
assert stand["n"]>=out["n"]+18 and stand["release"]==["m02.tide-ledge.b",True]
assert all(stop(x)for x in (dry,cold,end))
for d,tag,start,finish,minD in [(1,"platform",low,anchor,.12),(2,"dry-road",stand,dry,3.2),(3,"resumed",cold,end,.14)]:
 walk=frame(d,"walking-"+tag)
 halt=frame(d,"stopped-"+tag)
 assert foot(walk)and walk["anim"]=="walk"and walk["axis"]and stop(halt)
 assert start["n"]<walk["n"]<halt["n"]<=finish["n"] and start["p"][0]-finish["p"][0]>minD
 assert dist(xz(halt),xz(finish))<.05
stale=[x for x in f if x["doc"]==2 and x["n"]>=out["n"]]
assert len(stale)==36 and all(foot(x) and x["rider"]and x["release"]==stand["release"]for x in stale)
assert not dry["board"] and not cold["board"]and not any(x.get("rider")for x in f if x["doc"]==3)
def recovery(d,label,before,after):
 event=ev(d,label)
 horizontal=dist(xz(before),xz(after))
 gap=dist(xyz(before),xyz(after))
 assert gap<.35 and isclose(event["gap3D"],gap,abs_tol=1e-10) and isclose(event["xzGap"],horizontal,abs_tol=1e-10)
 return dict(before=before["p"],after=after["p"],horizontalM=horizontal,displacementM=gap,boardAvailable=after["board"])
refresh=recovery(2,"returned-platform",anchor,back)
restart=recovery(3,"returned-dry",dry,cold)
assert [z["name"] for z in a]==["fresh","anchor","seated","refreshed","exit","dismounted","dry","restart","resume-foot"]
assert [z["doc"] for z in a]==[1,1,1,2,2,2,2,3,3]
assert [q["old"] for q in e if q["name"]=="gear-closed"]==[True,False,False]
prefix="windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2."
keynames=dict(slot=prefix+"windstars.save.2",mirror=prefix+"wind-stars-v1",other="windstars.u01-g-copy-v2.wayfinding.1")
keyhashes={k:sha(v.encode())for k,v in keynames.items()}
mirror=a[0]["keys"]["mirror"]
assert mirror["size"]==23
def summary(r):
 return {k:r["keys"]["slot"][k]for k in ("size","sha256")}
def changed(before,after):
 i,j=before["info"]["fields"],after["info"]["fields"]
 assert set(i)==set(j)
 return sorted(k for k in i if i[k]!=j[k])
for i,z in enumerate(a):
 k,info=z["keys"],z["info"]
 assert not z["session"] and len(k)==z["count"]==(3 if i else 2)
 assert set(k)==({"slot","mirror","other"} if i else {"slot","mirror"})
 assert all(k[role]["key"]==keyhashes[role]for role in k) and k["mirror"]==mirror
 assert info["schema"]==2 and info["level"]==("L-2"if i else "L0") and info["flow"]==(not i)
 assert info["quality"]==2 and not info["adaptive"]
 assert info["counts"]==dict(stars=0,quests=0,visits=0,unlocked=1,items=0,enabled=0)
 assert len(info["fields"])==11 and all(len(x)==64 for x in info["fields"].values())
 if i:
  assert info["regionHash"]==a[1]["info"]["regionHash"]
  assert changed(a[1],z)==([] if i<=2 else ["position"])
 assert ev(z["doc"],"storage-"+z["name"])["slot"]==k["slot"]["sha256"]
assert summary(a[1])==summary(a[2]) and summary(a[7])==summary(a[8])
assert changed(a[0],a[1])==["clock","position"]
assert all(changed(a[i],a[i+1])==["position"]for i in (2,3,4,5,6))
assert len(w)==8 and all(z["local"] and z["key"]==keyhashes[z["role"]]for z in w)
assert w[0]["kind"]=="domStorageItemAdded" and w[0]["role"]=="other" and w[0]["after"]["size"]==28
assert all(z["role"]=="slot"and z["kind"]=="domStorageItemUpdated"for z in w[1:])
assert w[1]["before"]==summary(a[0]) and all(p["after"]==q["before"] for p,q in zip(w[1:],w[2:]))
assert [q["after"]for q in w[2:]]==[summary(a[i])for i in [1,3,2,4,5,6]]
assert w[3]["doc"]==2 and w[3]["n"] is None and w[3]["before"]==summary(a[2])
assert w[4]["n"]==42 and w[5]["n"]==148 and w[-1]["n"]==dry["n"]
assert not any(q["doc"]==3 for q in w)
downs=sorted(x["received"]-x["at"]for x in t if x["kind"]=="pointerdown")
result=dict(scope=m["scope"],browser=run1["version"],identity=identity["upstream"],web=m["web"],receipt=s["receipt"],
 outcome="PASS / low-station seated reload and post-walk browser relaunch",wallSeconds=lease["elapsedS"],
 documents=counts,validatedWeb=identity["webFiles"],uniqueEntryFilesSeen=[v["files"]for v in m["runs"]],
 trustedEvents=len(t),trustedClicks=sum(z["kind"]=="click"for z in t),stickGestures=3,
 eventTimestampToPointerDownListenerMs=dict(median=round(downs[len(downs)//2],1),max=round(max(downs),1)),
 observations=len(f),sampledGuard=f[0]["guard"],sampledFallbacks=0,sampledBypasses=0,bothBuffersPresent=True,
 stoppedCar=f[0]["car"],station=stand["station"],seat=s1["p"],boardingTouchSteps=[253,42],exitTouchStep=114,
 approachXZMetres=dist(xz(low),xz(anchor)),seatedReload=refresh,disembarkPosition=stand["p"],
 afterExitWalkXZMetres=dist(xz(stand),xz(dry)),browserRestart=restart,restartWalkXZMetres=dist(xz(cold),xz(end)),
 staleLiftSnapshot=dict(first=out["n"],last=stale[-1]["n"],samples=len(stale),canBoardAtStand=stand["board"],walkingCapsule=True,staleFlagInNewDocument=False),
 saves=dict(names=keynames,compatibility=mirror,wayfindingCreationOnly=w[0]["after"],v2=[dict(at=z["name"],step=z["n"],**summary(z),
 changedSinceLastObservation=changed(a[i-1],z)if i else None)for i,z in enumerate(a)],
 beforeReloadWriteMatchesSeat=True,preStartupBytesOnColdReopen="unobserved",unscopedSaveOrBackupKeysObserved=False,
 initialProgress=a[0]["info"]["counts"],progressCountsChanged=False),
 boundaries=["sampled frames only","no moving train or lift on this take","no full route on 876",
 "no non-empty legacy migration, forced crash or OS reboot","no Windows, Android or device performance measurement"])
print(json.dumps(result,indent=2,ensure_ascii=False))
