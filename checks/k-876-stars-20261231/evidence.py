"""Verify the saved CloudBrook non-empty save take offline. Python 3.10+ and Node.js.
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
identity=read("inputs.json")
assert sha((base/"inputs.json").read_bytes())=="2d2f093abd5ca14ad359ace5b572ac96dc70d62d22e93281888074b1fbbb28ed"
assert identity["count"]==876 and identity["pins"]==102
assert [identity[x]for x in ("playFilesMatched","webFiles","staticMatched","flags")]==[120,101,70,57]

scope=read("scope.json")
assert sha((base/"scope.json").read_bytes())=="8ca223e604ea959a3c72fbe724a0d40149a86cf0ee38624692cdb4e6f2aba284"
def take(prefix,folder,driver,expected):
 s=read(prefix+"streams.json")
 raw={}
 for kind,seq in s["chunks"].items():
  rows=raw[kind]=[]
  for i,c in enumerate(seq,1):
   assert c["file"]==f"{kind}-{i:03}.jsonl.xz"
   buf=(base/folder/c["file"]).read_bytes()
   assert sha(buf)==c["sha256"] and len(buf)==c["bytes"]
   data=lzma.decompress(buf,memlimit=67108864)
   assert sha(data)==c["raw"] and len(data.splitlines())==c["entries"]
   rows.extend(map(json.loads,data.splitlines()))
 m,=raw.pop("meta")
 # Reproduce JSON.stringify's ordering and shortest decimal numbers byte-for-byte.
 order="scope source web boot driver viewport events touch frames changes stores errors runs documents outcome".split()
 if "hold" in m:order.append("hold")
 assert not set(m)&set(raw) and set(order)==set(m)|set(raw)
 obj={k:(m|raw)[k] for k in order}
 receipt=subprocess.check_output(["node","-e","console.log(JSON.stringify(JSON.parse(require('fs').readFileSync(0,'utf8'))))"],input=json.dumps(obj).encode())
 assert len(receipt)==s["inputBytes"] and sha(receipt)==s["receipt"]==expected
 lease=read(prefix+"lease.json")
 assert lease["attempts"]==1 and lease["started"] and lease["exclusive"]
 assert m["driver"]==lease["driver"]==sha((base/driver).read_bytes())
 assert m["source"]==lease["source"]==identity["source"]
 assert m["web"]==lease["web"]==identity["web"] and m["boot"]==lease["launcher"]==identity["launcher"]
 assert lease["chromium"]==identity["chromium"]
 assert m["errors"]==[] and all(x["clean"] and x["openedAt"]<x["closedAt"]for x in m["runs"])
 f,e,t,w,a=[raw[x]for x in ("frames","events","touch","changes","stores")]
 docs=tuple(range(1,m["documents"]+1))
 def ev(d,k):
  r,=[v for v in e if v["doc"]==d and v["name"]==k]
  return r
 assert [v["ms"]for v in e]==sorted(v["ms"]for v in e)
 assert [v["doc"]for v in e if v["name"]=="ready"]==list(docs)
 assert [k for k,g in groupby(f,lambda x:x["doc"])]==list(docs)
 counts=[]
 for d in docs:
  z=ev(d,"ready")
  assert z["documents"]==z["bootId"]==d and z["entry"]and z["ready"]=="1"and z["coarse"]and z["multi"]>=1
  assert z["q"]==2 and not z["adaptive"] and z["res"]==[800,400,800,400]
  rows=[x for x in f if x["doc"]==d]
  gaps=[q["n"]-p["n"]for p,q in zip(rows,rows[1:])]
  assert min(gaps)>0 and max(gaps)<=6
  counts.append(dict(doc=d,observations=len(rows),first=rows[0]["n"],last=rows[-1]["n"],maxStepGap=max(gaps),
   air=[x["n"]for x in rows if not x["ground"]],highAll=all(x["high"]for x in rows),filesSeen=m["runs"][d-1]["files"]))
 for x in f:
  assert x["high"] and x["screen"]==[800,400] and not x["unsafe"]
  assert x["buffers"]==[True]*2 and x["closed"]==[True]*6 and x["guard"]==[7784,5,2]
  assert x["solver"]==[x["n"],x["n"],0] and x["peers"]==f[0]["peers"] and x["car"]==f[0]["car"]
  assert x["phase"]=="walk" and not x["busy"] and not x["driving"] and x["cap"]
 assert all(q["trusted"] and q["pointer"]=="touch"and not q["off"] and q["under"]==q["key"]for q in t)
 for z in a:
  k,info=z["keys"],z["info"]
  assert not z["session"] and len(k)==z["count"] and set(k) in ({"slot","mirror"},{"slot","mirror","other"})
  assert all(k[role]["key"]==hashes[role]for role in k)
  if "other" in k:assert set(k["other"])=={"key"}
  assert info["schema"]==2 and info["quality"]==2 and not info["adaptive"]
  assert set(info["fields"])==set(scope["saveFields"]) and all(len(x)==64 for x in info["fields"].values())
  stars=z["hud"]
  assert stars in (0,1)and info["counts"]==dict(stars=stars,quests=0,visits=0,unlocked=1,items=0,enabled=0)
  assert info["fields"]["stars"]==sha(JSON(["windstars.base.star.001"]if stars else []))
  assert summary(z,"mirror")==expectedMirror(stars)
  assert ev(z["doc"],"storage-"+z["name"])["slot"]==k["slot"]["sha256"]
 assert all(q["local"] and q["key"]==hashes[q["role"]] for q in w)
 return m,f,e,t,w,a,counts,lease
def xyz(x):return x["p"]
def xz(x):return x["p"][::2]
def hit(x):return x and x["hit"]and not x["disabled"]and x["w"]>=30 and x["h"]>=32
def foot(x):
 return x["phase"]=="walk"and x["cap"]and not(x["busy"]or x["driving"]or x["dialog"])and hit(x["stick"])and hit(x["attack"])and not {"forward","back","exit"}&set(x["keys"])
def stop(x):
 return foot(x) and x["anim"]=="idle"and not x["axis"]

prefix="windstars.mirror-perf.127k.windstars.u01-g-m02-unified-copy-v2."
keys=dict(slot=prefix+"windstars.save.2",mirror=prefix+"wind-stars-v1",other="windstars.u01-g-copy-v2.wayfinding.1")
hashes={k:sha(v.encode())for k,v in keys.items()}
JSON=lambda o:json.dumps(o,ensure_ascii=False,separators=(",",":")).encode()
def summary(r,key="slot"):
 return {k:r["keys"][key][k]for k in ("size","sha256")}
def changed(before,after):
 i,j=before["info"]["fields"],after["info"]["fields"]
 assert set(i)==set(j)
 return sorted(k for k in i if i[k]!=j[k])
def progress(r):
 return {k:v for k,v in r["info"]["fields"].items() if k not in ("position","clock")}

def expectedMirror(stars):
 v=JSON(dict(open=[0],found=[0]if stars else []))
 return dict(size=len(v),sha256=sha(v))
def compact(row):
 return {k:row[k]for k in ("doc","n","p","ground","anim","level")}
def route(rows):
 return sum(dist(xz(p),xz(q))for p,q in zip(rows,rows[1:]))
def sig(value):
 return {k:value[k]for k in ("size","sha256")}
def spans(rows):
 result=[]
 for air,grp in groupby(rows,lambda x:not x["ground"]):
  part=list(grp)
  if air:
   j=rows.index(part[-1])+1
   result.append(dict(first=part[0]["n"],last=part[-1]["n"],samples=len(part),
    anim=sorted(set(x["anim"]for x in part)),nextGrounded=rows[j]["n"]if j<len(rows)else None))
 return result
