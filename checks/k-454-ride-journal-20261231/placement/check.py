from pathlib import Path
import sys,json,hashlib,lzma
src=Path(sys.argv[1])
dst=Path(sys.argv[2])
dst.mkdir(exist_ok=True)
r=(src/"steps.jsonl").read_bytes()
v=[json.loads(b)for b in r.splitlines()]
assert len(v)==88 and not any(q["calling"] or q["mounted"] or not q["identity"] or q["s"]!=v[0]["s"] for q in v)
check=lambda b:hashlib.sha256(b).hexdigest()
assert all(q["n"]==q["solve"]==q["restore"]==i and q["buffers"]==[1,1] for i,q in enumerate(v,1))
assert v[-1]["wall"] and not v[-1]["call"]
meta={"label":"Independent map placement attempt only","end":"No call available after one contact with platform side. No claim of permanent obstruction.","rows":len(v),"last":v[-1],"source":json.loads((src/"identity.json").read_bytes())["source"],"sha256":{}}
for a,b in [("steps","frames"),("events","events"),("stick","touch")]:
 data=(src/(a+".jsonl")).read_bytes()
 meta["sha256"][a]=check(data)
 (dst/(b+".jsonl.xz")).write_bytes(lzma.compress(data))
(dst/"result.json").write_text(json.dumps(meta,ensure_ascii=False,indent=2)+"\n")
