"""Build unsigned payload from checked instrumented Shaft and exact prior synthetic/Yard data."""
import hashlib
import json
import pathlib
import re
import sys
import zipfile

prior, shaft, manifest, dex, out, expected_shaft = sys.argv[1:]
sha = lambda b: hashlib.sha256(b).hexdigest()
assert sha(pathlib.Path(prior).read_bytes()) == "aa4b0a1575a9db35a2bb214ce79378b96ac038ec41369d2750a06de8b96a35b3"
root = pathlib.Path(shaft)
payload = {}
def inventory(records):
    return json.dumps(records,separators=(",",":"),ensure_ascii=False).encode()
def add(records, name, data):
    assert re.fullmatch(r"[A-Za-z0-9._/-]+",name) and not set(name.split("/")) & {"",".",".."}
    h = sha(data)
    records.append({"name":name,"bytes":len(data),"sha256":h})
    payload["assets/objects/"+h]=data
with zipfile.ZipFile(prior) as p, zipfile.ZipFile(manifest) as m:
    yard=json.loads(p.read("assets/preview/yard-inventory.json"))
    for r in yard:
        h=r["sha256"]
        data=p.read("assets/objects/"+h)
        assert sha(data)==h and len(data)==r["bytes"]
        payload["assets/objects/"+h]=data
    assert len(yard)==93 and any(r["name"]=="index.html" for r in yard)
    payload["assets/preview/yard-inventory.json"]=inventory(yard)
    for mode in ("yard","shaft"):
        name=f"assets/preview/{mode}-synthetic-save.json"
        data=p.read(name)
        s=json.loads(data)
        assert s["saveSchemaVersion"]==2 and s["enabled"]==[] and s["position"]
        payload[name]=data
    for n in m.namelist():
        assert n in {"AndroidManifest.xml","resources.arsc"}
        payload[n]=m.read(n)
records=[]
for p in sorted(root.rglob("*")):
    assert not p.is_symlink()
    if p.is_file():
        add(records,p.relative_to(root).as_posix(),p.read_bytes())
assert any(r["name"]=="index.html" for r in records)
receipt=sha("".join(f'{r["sha256"]}  {r["name"]}\n' for r in records).encode())
assert receipt==expected_shaft,(receipt,expected_shaft)
payload["assets/preview/shaft-inventory.json"]=inventory(records)
payload["classes.dex"]=pathlib.Path(dex).read_bytes()
with zipfile.ZipFile(out,"w") as z:
    for n,b in sorted(payload.items()):
        z.writestr(zipfile.ZipInfo(n),b,compress_type=zipfile.ZIP_STORED if n=="resources.arsc" else zipfile.ZIP_DEFLATED,compresslevel=7)
print(json.dumps({"yard":len(yard),"shaft":len(records),"shaftSortedSha256sum":receipt,"unsignedBytes":pathlib.Path(out).stat().st_size}))
