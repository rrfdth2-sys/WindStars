"""Post-run source, flag, input and package checks. Read-only. No profile or save material."""
import sys, json, hashlib, re, subprocess, zipfile
from pathlib import Path
if not __debug__:
    raise RuntimeError("Assertions must be enabled")
base, combined, pkg, archive, inputs, *runs = map(lambda s:Path(s).resolve(),sys.argv[1:])
assert len(runs)==3
digest=lambda b:hashlib.sha256(b).hexdigest()
sha=lambda p:digest(p.read_bytes())
j=lambda p:json.loads(p.read_bytes())
ref=j(Path(__file__).with_name("identity.json"))
old=base/"coach"
root=combined/"coach"
recipe=j(base/"recipe.json")
assert sha(base/"recipe.json")=="ddb196216162d709f2f1c582aaf5440b42f73c7e8ad45ac09856a6d355d5d519"
def inventory(folder,manifest,expected):
    names={str(f.relative_to(folder)) for d in folder.iterdir() if d.name!="node_modules" for f in ([d] if d.is_file() else d.rglob("*")) if f.is_file()}
    assert names==set(manifest)
    h=hashlib.sha256()
    for n in sorted(names):
        p=folder/n
        assert not p.is_symlink() and p.is_relative_to(folder) and sha(p)==manifest[n]
        h.update(n.encode()+b"\0"+p.read_bytes()+b"\0")
    assert h.hexdigest()==expected
    return h.hexdigest()
src=j(base/"source.manifest.json")
dest=j(combined/"manifest.local.json")
assert len(src)==849 and len(dest)==852
a=inventory(old,src,ref["original"])
b=inventory(root,dest,ref["candidate"])
common=sum(dest[n]==h for n,h in src.items())
assert common==842 and all(not (root/n).samefile(old/n) for n in src)
assert sha(inputs/"input.json")==ref["fixture"] and sha(inputs/"seed.json")==ref["seed"]
flags=recipe["flags"]
assert len(flags)==34 and all(v=="1" for v in flags.values())
config=(root/"vite.m02-world.config.ts").read_text()
pins=[]
for folder in runs:
    meta=j(folder/"pins.json")
    code=(folder/"yard.mjs").read_text()
    assert digest(code.encode())==meta["driver"] and sha(folder/"host.ts")==meta["host"]
    assert sha(folder/"input.json")==ref["fixture"] and meta["source"]==b
    options=code.split("const flags = {",1)[1].split("\n};",1)[0]
    values={}
    for line in options.splitlines():
        line=line.strip().rstrip(",")
        if line.startswith("...{"):
            values.update(json.loads(line[3:]))
        elif line:
            name,value=line.split(":",1)
            values[name.strip()]=value.strip().strip("'")
    for k,v in flags.items():
        name=k.removeprefix("VITE_").removeprefix("WS_").removesuffix("_OPTIN")
        assert values[name]==v
        if k.startswith("WS_"):
            assert "process.env."+k in config and "import.meta.env.VITE_WS_"+name in config
    assert "native" in code and "quality=2" in code
    pins.append(meta["proof"])
assert len(set(pins))==3
assert sha(archive)==ref["archive"] and archive.stat().st_size==17845093
with zipfile.ZipFile(archive) as z:
    names=z.namelist()
    assert z.testzip() is None and len(names)==len(set(names))==123
    assert set(names)=={str(f.relative_to(pkg.parent)) for f in pkg.rglob("*") if f.is_file()}
    for n in names:
        f=pkg.parent/n
        assert not f.is_symlink() and f.read_bytes()==z.read(n)
web=j(pkg/"web.manifest.json")
assert len(web)==101 and digest(json.dumps(web,separators=(",",":"),ensure_ascii=False).encode())==ref["web"]
for row in web:
    f=pkg/"web"/row["name"]
    assert f.stat().st_size==row["bytes"] and sha(f)==row["sha256"]
resources=j(base/"resources.json")
assert len(resources)==5
for n,i in resources.items():
    f=base/i["file"] if "file" in i else pkg/"web"/i["existingWeb"]
    assert sha(f)==(ref["model"] if n.endswith("liora.glb") else i["sha256"])
check=subprocess.check_output(["node",str(pkg/"play.mjs"),"--verify"],text=True).strip()
assert check=="OK 101 "+ref["web"]
subprocess.run(["node","node_modules/typescript/bin/tsc","--noEmit","--pretty","false"],check=True,cwd=root)
assert inventory(root,dest,ref["candidate"])==b
print(json.dumps(dict(status="PASS_READ_ONLY",base=a,source=b,baseFiles=len(src),files=len(dest),unchanged=common,sourceInodesShared=0,
    flags=len(flags),privateVite=sum(k.startswith("VITE_") for k in flags),mappedViaConfig=sum(k.startswith("WS_") for k in flags),
    adapters=pins,resources=len(resources),fixture=ref["fixture"],seed=ref["seed"],archive=sha(archive),archiveBytes=archive.stat().st_size,
    members=len(names),crc=True,allBytesMatch=True,webFiles=len(web),web=ref["web"],model=ref["model"],launcher=check,
    tscNoEmit=0,scope="Source, original resources, adapter flag values, package bytes, offline launcher and TypeScript only. No Web traversal or new package."),indent=2))
