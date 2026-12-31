"""Verify the same isolated profile on its two subsequent boots."""
from evidence import *
from trail import leg, digest as original, a as firstStores
import statistics
digest="ddf0a7a1fe09f269104feb09a8867628048ee68b914acda154e89a844ff6da8f"
m,f,e,t,w,a,counts,lease=take("follow-","reopened","follow.mjs",digest)
assert m["outcome"]=="COMPLETE"and m["documents"]==2 and lease["exit"]==0
assert not any(v["name"]=="navigation"for v in e)
def ev(d,k):
 r,=[v for v in e if v["doc"]==d and v["name"]==k]
 return r
def frame(d,k):
 v=ev(d,k)
 x,=[q for q in f if q["doc"]==d and q["n"]==v["n"]]
 assert all(v.get(s,x[s])==x[s]for s in ("car","phase","p","anim"))
 return x

assert all(not z["fresh"] and z["version"]==leg["browser"]for z in m["runs"])
assert all(not ev(d,"open-request")["empty"] and ev(d,"closed")["errors"]==0 for d in (1,2))
assert m["runs"][0]["closedAt"]<=ev(1,"closed")["ms"]<=ev(2,"open-request")["ms"]<m["runs"][1]["openedAt"]
assert e[-1]["name"]=="complete"
assert [z["name"]for z in a]==["reopened-surface","landed","before-close","restart","resumed"]
assert [z["doc"]for z in a]==[1,1,1,2,2]
assert [z["info"]["level"]for z in a]==["L0","L-2","L-2","L-2","L-2"]
assert all(z["hud"]==1 and z["info"]["counts"]["stars"]==1 and summary(z,"mirror")==leg["mirrorAtPickup"]for z in a)
assert all(progress(q)==progress(a[0])for q in a)
assert all(z["info"]["flow"] for z in firstStores+a)
assert set(changed(firstStores[0],a[0]))-{"clock","position"}=={"stars"}
assert len(a[0]["keys"])==2 and all(len(z["keys"])==3 for z in a[1:])
assert all(q["role"] in ("slot","other") for q in w)
nav,=[q for q in w if q["role"]=="other"]
assert nav["kind"]=="domStorageItemAdded"and nav["before"]is None and nav["after"]is None
surface=frame(1,"settled")
entry=ev(1,"surface-return")
assert entry["prior"]==original and entry["sameOrigin"]and entry["previous"]==leg["firstStar"]["p"]
assert stop(surface) and "L0"in surface["level"] and surface["ui"]["stars"]==1
assert isclose(dist(xyz(surface),entry["previous"]),entry["gap3D"],abs_tol=1e-10)
assert all(q["ui"]["stars"]==1 for q in f)

gestures=[]
for (doc,id),grp in groupby(t,lambda q:(q["doc"],q["id"])):
 seq=list(grp)
 k=seq[0]["key"]
 assert all(x["key"]==k for x in seq)
 events=["pointerdown","gotpointercapture","pointerup","lostpointercapture"]
 if k=="stick":
  events.insert(2,"pointermove")
  assert seq[2]["captured"]
 else:events.append("click")
 assert [q["kind"]for q in seq]==events
 gestures.append((doc,k))
 assert all(x["phase"]=="walk" and x["cap"]and not x["busy"]for x in seq)
assert ev(1,"layer")["layers"]==5 and len(ev(1,"layer")["controls"])==6 and all(not z[1]for z in ev(1,"layer")["controls"])
assert ev(1,"pick")["preview"]=="传送至 L-2 · X -106.0 / Z -160.0"
landing=frame(1,"landing")
stable=frame(1,"stable")
depart=frame(1,"gear-road")
restart=frame(2,"settled")
finish=frame(2,"stop-resumed")
assert dist(xz(landing),[-106,-160])<.75 and dist(xz(stable),xz(landing))<.15
assert abs(stable["p"][1]+25.988)<.4 and landing["ground"]and stable["n"]>=landing["n"]+18
assert all(stop(q) and "L-2"in q["level"] and q["ui"]["stars"]==1 and q["ui"]["shown"] and q["ui"]["inside"]for q in [stable,depart,restart,finish])
assert all(q["ground"] and "L-2"in q["level"]for q in f[f.index(landing):])
assert depart["p"][0]-stable["p"][0]>1.45 and finish["p"][0]-restart["p"][0]>.18
assert dist(xyz(depart),xyz(restart))<.40
assert isclose(ev(2,"recovered")["gap3D"],dist(xyz(depart),xyz(restart)),abs_tol=1e-10)
assert all(q["ui"]["stars"]==1 for q in f if q["doc"]==2)
assert not any(z["key"] in ("map","ws-land")for z in t if z["doc"]==2)

assert gestures==[(1,k) for k in ("map","L-2","chartIn","chartIn","chartIn","atlas","ws-land","stick","settings","close")]+[(2,"stick")]
assert all(q["x"]>77 for q in t if q["kind"]=="pointermove")
assert all(q["ui"]["inside"]and q["ui"]["shown"]for q in [surface,landing,stable,depart,restart,finish])
assert all(q["anim"] in ("walk","run","start")and q["axis"] for q in (frame(1,"stride-east"),frame(2,"stride-resumed")))
assert not any(q["ui"]["note"].replace(" ","")=="星光+1"for q in f)
assert dist(xyz(surface),entry["previous"])<.4
assert a[0]["info"]["regionHash"]!=a[1]["info"]["regionHash"] and a[2]["info"]["regionHash"]==a[3]["info"]["regionHash"]
assert a[1]["info"]["fields"]["position"]!=a[2]["info"]["fields"]["position"]
assert set(changed(a[2],a[3]))<={"position","clock"}
for doc in (1,2):
 primary=[q for q in w if q["role"]=="slot"and q["doc"]==doc]
 assert all(q["kind"]=="domStorageItemUpdated"for q in primary)
 assert all(p["after"]==q["before"]for p,q in zip(primary,primary[1:]))
 if doc==1:
  assert summary(a[2])in [q["after"]for q in primary]

downs=[x["received"]-x["at"]for x in t if x["kind"]=="pointerdown"]
docsBeforeClose=[x for x in f if x["doc"]==1 and x["n"]>=landing["n"]]
docsAfterClose=[x for x in f if x["doc"]==2]
actions=[dict(doc=q["doc"],step=q["n"],key=q["key"])for q in t if q["kind"]=="click"]
steps=[dict(doc=q["doc"],step=q["n"],name=q["name"],hud=q["hud"],stars=q["info"]["counts"]["stars"],
 layer=q["info"]["level"],v2=summary(q),mirror=summary(q,"mirror"),
 starField=q["info"]["fields"]["stars"],changedSincePrior=changed(a[i-1],q)if i else None)for i,q in enumerate(a)]
assert ev(1,"gear-closed")["old"]==ev(1,"gear-closed")["after"]==True
assert all(z["anim"] not in ("swim","climb","fly","fall") for z in docsBeforeClose+docsAfterClose)
assert ev(1,"pick")["ms"]<ev(1,"landing")["ms"]<ev(1,"storage-landed")["ms"]<ev(1,"closing")["ms"]
for d,tag in [(1,"east"),(2,"resumed")]:
 down,move,up=[z for z in t if z["doc"]==d and z["key"]=="stick" and z["kind"] in ("pointerdown","pointermove","pointerup")]
 assert down["n"]<=move["n"]<up["n"]<frame(d,"stop-"+tag)["n"]
 assert move["x"]>down["x"] and move["y"]==down["y"]
 assert ev(d,"walk-"+tag)["hit"]and stop(frame(d,"stop-"+tag))
result=dict(scope=m["scope"],source=m["source"],web=m["web"],browser=m["runs"][0]["version"],
 firstReceipt=original,followReceipt=digest,priorOutcome=leg["driverHOLD"],
 outcome="PASS / same test slot retained star after two browser restarts and L0 to L-2 travel",
 durationSeconds=lease["elapsedS"],origin="https://appassets.androidplatform.net",profileReused=True,
 documents=counts,validatedFiles=identity["webFiles"],sharedStaticFiles=identity["staticMatched"],
 trustedEvents=len(t),gestures=gestures,clicks=actions,completedStickGestures=sum(k=="stick"for d,k in gestures),
 pointerDownEventToListenerMs=dict(median=round(statistics.median(downs),1),max=round(max(downs),1)),
 observations=len(f),guard=f[0]["guard"],sampledFallbacks=0,sampledBypasses=0,bothBuffersPresent=True,
 surface=dict(starId="windstars.base.star.001",prior=leg["firstStar"],restored=compact(surface),
  offsetFromLastPickupSampleM=entry["gap3D"],hud=surface["ui"]["stars"],newStarToastDuringReentry=False),
 underground=dict(preview=ev(1,"pick")["preview"],first=compact(landing),stable=compact(stable),
  preExit=compact(depart),walkAfterLandingXZ=dist(xz(stable),xz(depart)),restored=compact(restart),
  restartGap3D=dist(xyz(depart),xyz(restart)),postRestart=compact(finish),walkAfterRestartXZ=dist(xz(restart),xz(finish)),
  beforeExitSamples=len(docsBeforeClose),afterExitSamples=len(docsAfterClose)),
 storage=dict(keyNames=keys,observedFollowWrites=len(w),checkpoints=steps,compatibilityUpdatesDuringFollow=0,
  starAndNonPositionProgressPreserved=True,actualProgressCounts=a[-1]["info"]["counts"],
  changedFromFreshToFirstReopen=changed(firstStores[0],a[0]),changedAcrossSecondRestart=changed(a[2],a[3]),
  unscopedOrBackupKeysObserved=False,originalProfileCopied=False,
  beforeStartupRawBytes="not observed",navigationValue="not read by storage probe",
  omitted="profile files and raw save contents",guide="in-session only, not run"),
 boundaries=["the initial trail controller timed out after pickup; no touch release event seen there",
 "three distinct browser processes, one newly created profile, one map transfer",
 "software Chromium, trusted emulated touch, sampled observations",
 "no migration of player saves, no passenger coach or continuous full rail journey",
 "no Android, Windows or hardware performance test"])
print(json.dumps(result,indent=2,ensure_ascii=False))
