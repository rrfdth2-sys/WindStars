# Read-only exact-pose bounds. Range expansions contain only the declared family.
import json, math, hashlib, collections, pathlib, sys
root=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else "audit")
def box(p,q,h):
 x,y,z,w=q
 m=((1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y)),
    (2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x)),
    (2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)))
 e=[sum(abs(a)*b for a,b in zip(row,h)) for row in m]
 return [[a-b,a+b] for a,b in zip(p,e)]
def loose(b,n):return [[a-n,c+n] for a,c in b]
def intersect(a,b):return all(q[0]<=v[1] and v[0]<=q[1] for q,v in zip(a,b))
def aggregate(b):return [[min(r[i][0] for r in b),max(r[i][1] for r in b)] for i in range(3)] if b else None
limits={"yard":[[-78,-53],[27,35],[-226,-185]],"shaft":[[-102,-87],[-28,37],[-202,-156]]}
def boundspec(c):
 p=c["shapeParams"]; concrete=p.get("halfExtents")
 if concrete and all(k in concrete for k in "xyz"):
  return box(c["p"],c["q"],[concrete[k] for k in "xyz"])
 rad=p.get("radius");hh=p.get("halfHeight")
 if c["shape"]==0 and rad is not None: return loose([[x,x] for x in c["p"]],rad)
 if c["shape"] in (2,10,11) and rad is not None and hh is not None:
  # Using the sphere bound over both capsule/cylinder/cone cap faces is conservative.
  return loose([[x,x] for x in c["p"]],rad+hh+p.get("borderRadius",0))
 return None
report={"status":"HOLD_ZERO_COLLIDERS_CERTIFIED_OMITTABLE","notes":[
 "Native oriented-cuboid → axis-aligned world bounds. All 52,211 Forge colliders and original caps are retained.",
 "For contact families explicitly enclosed by an AABB we count potential overlap, not re-test every runtime cast. A negative geometric screen is not a residency release.",
 "Rail survey position sample spacing at most 0.5m; sample bounds, even expanded, are screen only, not every carrier and body trajectory.",
 "Current attached dynamic shape bounds cover only the captured pose and supported shape parameters, not path, future shape mutations, wake/ingress, or future movement. Unknown entries fail closed."],"entries":{}}
for mode in limits:
 f=root/(mode+"-snapshot.json");raw=f.read_bytes();d=json.loads(raw);a=d["after"];assert d["status"]=="PASS_READ_ONLY_CURRENT_SCENE_SNAPSHOT"
 cuboids=[];cap=[]
 for r in a["forge"]:
  assert r[-3] is True and r[-2] is False
  b=box(r[1:4],r[4:8],r[8:11]); cuboids.append((r[0],b))
  if r[-1]:cap.append({"handle":r[0],"box":b,"enabled":r[-3],"sensor":r[-2]})
 assert len(cuboids)==52211 and len(cap)==2
 capids={x["handle"] for x in cap}
 routes=[r for s in a["registries"] for g in s["regions"] for r in g["runs"]]+[r for r in (a.get("yard") or {}).get("lanes",[])]
 current=[]
 counts=collections.Counter()
 unk=[]
 for b in a["bodies"]:
  for c in b["shapes"]:
   counts[str(b["kind"])+"/shape"+str(c["shape"])]+=1
   if not c["enabled"]:continue
   bounds=boundspec(c)
   if bounds:current.append(bounds)
   else:unk.append({"handle":c["id"],"bodyHandle":b["id"],"type":b["kind"],"shape":c["shape"],"p":c["p"],"source":b["source"]})
 fences={"avatarAndCamera16mScreen":[loose(limits[mode],16)],"registeredCenterlineSamples16mScreen":[loose(x["sampledXYZ"],16) for x in routes],"knownCurrentAttachedBodiesOnly":current}
 def cells(b):
  for x in range(math.floor(b[0][0]/16),math.floor(b[0][1]/16)+1):
   for z in range(math.floor(b[2][0]/16),math.floor(b[2][1]/16)+1):yield x,z
 def count(bs):
  idx=collections.defaultdict(list)
  for b in bs:
   for c in cells(b):idx[c].append(b)
  return sum(h in capids or any(intersect(b,z) for c in cells(b) for z in idx.get(c,())) for h,b in cuboids)
 union=[b for bs in fences.values() for b in bs]
 report["entries"][mode]={"source":d["pin"],"rawSHA256":hashlib.sha256(raw).hexdigest(),
  "owners":[r["owner"] for r in a["registries"]],"routeCount":len(routes),
  "sceneState":{"realActorXYZ":a["actor"],"seedActorXYZ":d["boot"]["actor"]},
  "allForgeBounds":aggregate([b for _,b in cuboids]),"caps":cap,"countsIncludingTwoCaps":{k:count(bs) for k,bs in fences.items()}|{"unionScreen":count(union)},
  "currentBodyCount":len(a["bodies"]),"enabledUnknownShapeBounds":len(unk),"bodyShapeCounts":dict(counts),
  "unverifiedBodies":unk,"firstUnknown":"bounded future movement, exact dynamic shapes, and query footprints not all established; no omission is certified"}
(root/"scope-classification.json").write_text(json.dumps(report,indent=2)+"\n")
for m,e in report["entries"].items():print(m,e["routeCount"],e["currentBodyCount"],e["enabledUnknownShapeBounds"],e["countsIncludingTwoCaps"])
