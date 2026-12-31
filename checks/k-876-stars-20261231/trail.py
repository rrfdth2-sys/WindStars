"""The real pickup completed before the first controller reported its timeout."""
from evidence import *
from math import sin
digest="d2efe12d2e9276b94bb3f5d845b2d43d754c64b9e6700d107a1f5edcd32816b5"
m,f,e,t,w,a,counts,lease=take("","observed","stars.mjs",digest)
assert lease["exit"]==1 and lease["result"]=="HOLD / incomplete" and m["outcome"]=="HOLD"
assert m["hold"]=="frame timeout stride-trail-1" and e[-1]["name"]=="closed"
assert m["documents"]==1 and len(m["runs"])==1 and m["runs"][0]["fresh"] and e[0]["empty"]
assert [v["kind"]for v in t]==["pointerdown","gotpointercapture","pointermove"]
assert all(z["key"]=="stick"and z["id"]==t[0]["id"]for z in t)
assert t[-1]["x"]<t[0]["x"]and t[-1]["y"]<t[0]["y"]and t[-1]["captured"]
assert len(a)==1 and a[0]["name"]=="fresh" and a[0]["hud"]==0 and a[0]["info"]["level"]=="L0"
assert set(a[0]["keys"])=={"slot","mirror"}
assert all(z["ui"]["inside"]and z["ui"]["shown"]and "L0"in z["level"]for z in f)
assert all(z["ui"]["stars"]==0 for z in f[:-1]) and f[-1]["ui"]["stars"]==1
assert stop(f[0])and dist(xz(f[0]),[0,115])<.14 and f[-1]["ground"]
assert f[-1]["anim"]=="run"and f[-1]["axis"] and spans(f)[-1]["nextGrounded"]==216
assert "climb"in spans(f)[0]["anim"]
target=[.55*(106-115)+3*sin((106-115)*.15),106]
toast,=[v for v in e if v["name"]=="hud" and v["toastOn"]and v["note"].replace(" ","")=="星光+1"]
assert toast["stars"]==1 and toast["n"]==f[-1]["n"]==282 and toast["p"]==f[-1]["p"]
assert dist(xz(f[-1]),target)<1.8<dist(xz(f[-2]),target)
assert [z["role"]for z in w]==["slot","slot","mirror"]and all(z["kind"]=="domStorageItemUpdated" for z in w)
assert w[0]["before"]==summary(a[0]) and w[0]["after"]==w[1]["before"]and w[1]["after"]!=w[1]["before"]
assert w[1]["n"]==w[2]["n"]==282 and w[2]["before"]==expectedMirror(0)and w[2]["after"]==expectedMirror(1)
assert w[2]["ms"]<next(q["ms"]for q in e if q["name"]=="hold")
leg=dict(outcome="Pickup confirmed. First automation timed out awaiting stride; no UI release or map step confirmed in this process.",
 source=m["source"],web=m["web"],digest=digest,browser=m["runs"][0]["version"],elapsedS=lease["elapsedS"],
 observations=counts,spawn=compact(f[0]),firstStar=compact(f[-1]),toast=toast["note"],
 starTargetXZ=target,distanceAtPickupXZ=dist(xz(f[-1]),target),distanceFromSpawnXZ=dist(xz(f[0]),xz(f[-1])),
 sampledPathXZ=route(f),air=spans(f),hudCount=[f[0]["ui"]["stars"],f[-1]["ui"]["stars"]],
 freshSlot=summary(a[0]),slotAtPickup=w[1]["after"],mirrorBefore=w[2]["before"],mirrorAtPickup=w[2]["after"],
 trustedEvents=len(t),touchEndObserved=False,exitCode=lease["exit"],driverHOLD=m["hold"],browserClosed=m["runs"][0]["clean"])
if __name__=="__main__":print(json.dumps(leg,ensure_ascii=False,indent=2))
