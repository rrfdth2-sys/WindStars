"""Offline recheck of a captured run. Uses no assets, app binaries or private trees."""
import argparse,hashlib,json,math,statistics,struct
from pathlib import Path
if not __debug__:raise RuntimeError("assertions required")
here=Path(__file__).resolve().parent
parser=argparse.ArgumentParser()
parser.add_argument("--results",type=Path,default=here)
parser.add_argument("--emit",action="store_true")
args=parser.parse_args()
def get(key):return json.loads((args.results/(key+".json")).read_bytes())
def digest(b):return hashlib.sha256(b).hexdigest()
def stats(v):
 v=sorted(v)
 return dict(median=round(statistics.median(v),6),p95=round(v[math.ceil(len(v)*.95)-1],6),maximum=round(v[-1],6))
def pct(a,b):return round(100*(1-b/a),3)
def mb(n):return round(n/1048576,4)
r,c=get("receipt"),get("checked")
assert r["source"]=="437291b92faa19561ae6b32c5e95fe442f11acd1" and r["quality"]==2
assert c["source"]==r["programTree"] and c["stock"]==r["sourcePins"]["src/eco.ts"]
assert c["files"]==861 and c["modified"]=="src/eco.ts" and c["tsc"]==[0,0]
assert c["patch"]==digest((here/"eco.patch").read_bytes())
assert c["reverseExact"] and c["reapplyExact"] and c["duplicateRejected"]
a,b=get("proof-A"),get("proof-B")
assert a["source"]==c["stock"] and b["source"]==c["candidate"]
assert a["content"]["mode"]=="write" and b["content"]["mode"]=="direct-byte-compare"
for key in ["frames","material","perMesh","mask","removed","byAttr","palette"]:assert a[key]==b[key],key
for key in ["geometryBytes","nBuffers","total","stream"]:assert a["content"][key]==b["content"][key]
assert len(b["palette"])==11
assert len(b["perMesh"])*4==b["content"]["nBuffers"]
assert sum(m["bytes"]for m in b["perMesh"])==sum(b["byAttr"].values())==b["content"]["geometryBytes"]
assert b["material"]["uniforms"]==["day","time","gust"] and b["material"]["visible"]
assert not b["material"]["castShadow"] and not b["material"]["receiveShadow"]
frames=b["frames"]
assert len(frames)==24
created=0
for i,f in enumerate(frames):
 created+=f["created"]
 active=[b["perMesh"][j]for j in f["order"]]
 assert created-f["disposed"]==len(active)==len(set(f["order"]))==(9 if i==18 else 25)
 keys=[mesh["sha256"] for mesh in active]
 assert digest("".join(keys).encode())==f["fingerprint"]
 assert digest("".join(sorted(keys)).encode())==f["multiset"]
 for key,field,scale in [("vertices","vertices",1),("indices","triangles",3),("bytes","bytes",1)]:
  assert sum(m[key]for m in active)==f[field]*scale
assert created==len(b["perMesh"]) and b["removed"]==created-25
assert frames[16]["fingerprint"]==frames[17]["fingerprint"]==frames[-1]["fingerprint"]
assert frames[16]["multiset"]==frames[19]["multiset"]==frames[21]["multiset"]
assert frames[16]["vertices"]-frames[20]["vertices"]==sum(m["before"]-m["after"]for m in b["mask"])>0
new=[]
resident=set()
for k,(x,z) in enumerate(r["cameraXZ"]):
 keys=[(math.floor(x/16)+i,math.floor(z/16)+j)for i in range(-2,3)for j in range(-2,3)]
 new.append([t for t in keys if t not in resident])
 resident=set(keys)
 assert frames[k]["created"]==len(new[k])
assert [len(t)for t in new]==[25,5]+[0]*14+[25,0]
summary={}
profile=get("profile")["batches"]
assert len(profile)==9
offset=0
for idx,k in enumerate([0,1,16]):
 old,newer=a["rngAndTones"][idx],b["rngAndTones"][idx]
 for key in old:
  if key!="conversions":assert old[key]==newer[key]
 assert old["conversions"]==old["blades"] and newer["conversions"]==old["paletteCount"]
 passes=[p for p in profile if p["frame"]==k]
 assert [p["pass"] for p in passes]==[0,1,2]
 for p in passes:
  s=p["sums"];cells=p["cells"]
  assert [(t["i"],t["j"])for t in cells]==new[k]
  assert len(cells)==old["cells"] and not any(t["mask"]for t in cells)
  assert s["blade"]==old["blades"] and s["picks"]==old["picks"]
  assert p["tones"]==old["unique"] and p["toneCells"]==newer["conversions"]
  assert s["roots"]==86*len(cells)
  for key,value in s.items():assert math.isclose(value,sum(t[key]for t in cells))
  stream=hashlib.sha256()
  for q,t in enumerate(cells):
   assert sum(t["tones"].values())==t["blade"] and t["shade"]<=t["vertex"]
   assert t["entries"]==12*t["blade"] and t["vertices"]==5*t["blade"]
   mesh=b["perMesh"][offset+q]
   assert t["entries"]==mesh["indices"] and t["vertices"]==mesh["vertices"]
   seed=(t["i"]*65713+t["j"]*3499)^5419
   for _ in range(t["picks"]):
    seed=(seed*1664525+1013904223)&0xffffffff
    stream.update(struct.pack("<I",seed))
   assert seed==t["endSeed"]
  assert stream.hexdigest()==newer["seeds"]
 offset+=len(new[k])
 summary[str(k)]={**newer,"roots":s["roots"],"kept":s["kept"],"vertices":s["vertices"],"indices":s["entries"],
  "stockColorConversions":old["conversions"],"stockCloneExpressions":s["blade"]*2,"stockArrayExpressions":s["vertices"],
  "instrumentedStagesMs":[{key:round(value,4) for key,value in item["sums"].items()if isinstance(value,float)}for item in passes]}
assert summary["16"]["roots"]==2150 and summary["16"]["blades"]==39899
runs={};memory=get("memory")
for j,label in enumerate(["A1","B","A2"]):
 d=get(label);m=memory[j]
 assert d["label"]==m["label"]==label
 assert d["source"]==m["source"]==c["candidate" if label=="B"else "stock"]
 assert d["runtime"]["three"]=="180" and d["rounds"]==30
 assert d["liveCaveBuffers"]==m["bytes"]==frames[16]["bytes"]
 assert [(p,f)for p,f,w,t in d["rows"]]==[(p,f)for p in range(-3,30) for f in range(18)]
 assert all(w>0 and t>=0 for p,f,w,t in d["rows"])
 assert [row[0]for row in d["mem"]]==list(range(-3,30))
 assert d["keys"]==["rss","heapUsed","heapTotal","external","arrayBuffers"]
 timing={}
 for f in [0,1,16,17,"sum18"]:
  def point(p,key):
   return sum(row[key]for row in d["rows"]if row[0]==p and (f=="sum18" or f==row[1]))/(1e6 if key==2 else 1e3)
  timing[str(f)]={unit:dict(first=point(-3,key),**stats([point(p,key)for p in range(30)]))for key,unit in [(2,"wallMs"),(3,"cpuMs")]}
 ev=m["events"]
 assert ev[0]["gc"]==ev[-1]["gc"]=="mc"
 assert sum(e["allocated"]for e in ev[1:])==m["allocatedCounter"]
 assert all(u["start_object_size"]-v["end_object_size"]==u["allocated"]for v,u in zip(ev,ev[1:]))
 assert m["gcWindowMaxObjects"]==max(e["start_object_size"]for e in ev[1:])
 control=dict(allocatedCounterMiB=mb(m["allocatedCounter"]),gcInCallback=[e["gc"]for e in ev[1:-1]],
  largestGcStartMiB=mb(m["gcWindowMaxObjects"]),heapMiB=[mb(m[key]["heapUsed"])for key in ("before","after","retained")],
  retainedArrayBuffersMiB=mb(m["retained"]["arrayBuffers"]))
 runs[label]=dict(timing=timing,peakRssMiB=d["peakKiB"]/1024,retainedHeapMiB=mb(d["retained"][1]),
  caveAfterHeapMiB=stats([mb(x[2][1])for x in d["mem"]if x[0]>=0]),memoryControl=control)
gains={}
for l in ["A1","A2"]:
 gains[l]={unit:{key:pct(runs[l]["timing"]["16"][unit][key],runs["B"]["timing"]["16"][unit][key])for key in ["first","median","p95","maximum"]}for unit in ["wallMs","cpuMs"]}
 gains[l]["allocatedCounter"]=pct(runs[l]["memoryControl"]["allocatedCounterMiB"],runs["B"]["memoryControl"]["allocatedCounterMiB"])
 gains[l]["peakRss"]=pct(runs[l]["peakRssMiB"],runs["B"]["peakRssMiB"])
report=dict(scope="Field-only production eco replay. No player, nature grass loop, browser, GPU, phone or package.",
 inputs=r,checks=c,callbackGroups=summary,runtime=d["runtime"],runs=runs,caveReductionPercent=gains,
 equality=dict(**b["content"],meshes=created,disposed=b["removed"],palette=b["palette"],material=b["material"],maskRemoved=sum(t["removed"]for t in b["mask"]),
  liveCaveBytes=frames[16]["bytes"],liveCaveTriangles=frames[16]["triangles"],rngPicks=sum(t["picks"]for t in b["rngAndTones"])))
if args.emit:print(json.dumps(report,indent=1))
else:
 assert report==get("report")
 print("Verified A/B/A replay, shader and mesh manifests, RNG, mask, disposal, memory and patch checks.")
