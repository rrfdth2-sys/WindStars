#!/usr/bin/env python3
"""Replay pinned sources only. No game launch, private model assembly, commits or network."""
from pathlib import Path
import hashlib, json, re, sys, zipfile, subprocess, tempfile, os
from shutil import copyfile
if not __debug__: raise RuntimeError("Assertions must remain enabled")
here=Path(__file__).resolve().parent
archive,refs,modules,output=map(lambda p:Path(p).resolve(),sys.argv[1:])
assert not output.exists()
output.mkdir(mode=0o700)
sha=lambda b:hashlib.sha256(b).hexdigest()
git=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
assert sha(archive.read_bytes())=="26b33bf6d49e63a65ec6a7366d24fec174cf86bd56b508af6a9cec0656665811"
spec=json.loads((here/"43-inputs.json").read_bytes())
p={}
for item in spec:
    name=item['name']
    q=refs/name
    if not q.is_file(): q=refs/item['ref']/item['path']
    assert git(q.read_bytes())==item['blob'],name
    p[name]=q
assert len(p)==len(spec)==41
js=lambda name:json.loads(p[name].read_bytes())
stage=js("42-stage.json")
d19,off,on=[js(s) for s in ("39-d19.json","42-off.json","42-e21.json")]
assert d19["inventory"]==off["inventory"] and d19["flags"]==off["flags"]
assert on["flags"]==dict(off["flags"],VITE_WS_PRIVATE_P0_LOCAL_RAYS="1",VITE_WS_PRIVATE_M03_FRAME_MATRICES="1")
assert on["flags"]["VITE_WS_PRIVATE_M03_STATIC_SUBMIT"]=="1" and not on["flags"].get("VITE_WS_PRIVATE_M03_MIRROR_SUBMIT")
assert d19["inputTreeSHA256"]==stage["input"] and stage["output"]==on["inputTreeSHA256"]
assert on["retainedSHA256"]==off["retainedSHA256"]==d19["retainedSHA256"]
assert sha(p["42-runtime.patch"].read_bytes())==stage["patch"]==on["patch"]
for info,q in zip(stage["layers"],["21-queries-D19.patch","M03-runtime.patch"]):
    assert info["sha256"]==sha(p[q].read_bytes()) and info["blob"]==git(p[q].read_bytes())
    assert info["commit"]==next(v["ref"] for v in spec if v["name"]==q)
assert stage["base"]==js("21-queries-D19.json")["baseCommit"]==on["base"]
assert js("41-package.json")["zip"]==stage["preserved"][-1]
assert not stage["publicRoute"] and stage["newTrackM"]==0
for m,v in on["versions"].items(): assert json.loads((modules/m/"package.json").read_bytes())["version"]==v
work=output/"fixture"/"srcset"
work.mkdir(parents=True)
def put(p,b):
    p.parent.mkdir(parents=True,exist_ok=True)
    with p.open('xb') as f:f.write(b)
def dump(p,v):put(p,(json.dumps(v,ensure_ascii=False,indent=2)+'\n').encode())
def tab(lst):return sha(json.dumps(sorted(lst.items()),separators=(',',':'),ensure_ascii=False).encode())
with zipfile.ZipFile(archive) as z:
    # Keep only the original application and native test source, never copy media or compiled packages.
    names=[n for n in z.namelist() if n.startswith("source/") and not n.endswith("/") and not n.startswith("source/node_modules/")]
    table={}
    for n in names:
        path=n[7:]
        assert re.fullmatch(r'[\w./-]+',path) and '..' not in path and not path.startswith("/")
        b=z.read(n)
        table[path]=sha(b)
        if path.startswith(('src/','studio/')) or path in ['package.json','tsconfig.json','tools/m02-world-preview.mjs','vite.config.ts']:
            put(work/path,b)
    assert len(table)==len(names)==797
    district="inputs/field-habitat-v1/districts.json"
    b=z.read(district)
    assert sha(b)==d19["originalInputs"][district]
    put(output/district,b)
    missing=[n for n,h in d19["originalInputs"].items() if n not in z.namelist() or sha(z.read(n))!=h]
print("archive source",len(table),tab(table),"unmatched host inputs",missing,flush=True)
def apply(patch,include=None,reverse=False):
    opts=["git","-c","core.autocrlf=false","apply","--whitespace=error-all"]
    if reverse:opts+=["--reverse"]
    if include:opts+=["--include="+s for s in include]
    for test in [True,False]:
        subprocess.run(opts+(["--check"] if test else [])+[str(p[patch])],cwd=work,check=True)
def digest(n):return sha((work/n).read_bytes())
main="src/main.ts"
yard="src/cartography/m02-unified-yard.local.ts"
index="src/world/local-index.ts"
sky="src/sky.ts"
finger=js("23-source.json")
for k in finger["p0"]["stages"]:
    f=k+".patch"
    assert sha(p[f].read_bytes())==finger["p0"]["inventory"][k+"/changes.patch"]["sha256"]
    apply(f,["src/**","tests/p0-sealed-native.mjs"])
assert sha(p["23-runtime.patch"].read_bytes())==finger["m02"]["patchSHA256"]
for n,r in finger["m02"]["files"].items():
    if n.startswith('src/'):assert (digest(n) if (work/n).exists() else None)==r["before"],n
apply("23-runtime.patch",["src/**"])
for n,r in finger["m02"]["files"].items():
    if n.startswith('src/'):assert digest(n)==r["after"],n
apply("24-input.patch",[main])
map27=js("27-map.json")
assert digest(main)==map27["files"][main]["before"]
assert sha(p["content-runtime.patch"].read_bytes())==map27["m03c"]["patch"]
apply("content-runtime.patch",[main])
apply("27-hooks.patch",[main])
assert digest(main)==map27["files"][main]["after"]
for f in ("29-order.patch","33-runtime.patch","36-runtime.patch","39-runtime.patch"):apply(f)
for n,r in js("39-stage.json")["changed"].items():assert digest(n)==r["after"],n
assert set(stage["changed"])=={main,sky,index,yard}
for n,r in stage["changed"].items():assert digest(n)==r["before"],n
print("D19 four exact preimages",flush=True)
old={n:(work/n).read_bytes() for n in stage["changed"]}
assert old[main].count(b"mountRidge(")==1
def verify_new():
    for n,r in stage["changed"].items():
        b=(work/n).read_bytes()
        assert sha(b)==r["after"] and git(b)==r["blob"],n
    assert (work/main).read_bytes().count(b"mountRidge(")==1
    return {n:(work/n).read_bytes() for n in old}
def restored():
    for n,b in old.items():assert (work/n).read_bytes()==b,n
# Confirm both orders commute on all four full files, despite the donor main.ts base offset.
for i,(a,b) in enumerate([("21-queries-D19.patch","M03-runtime.patch"),("M03-runtime.patch","21-queries-D19.patch")]):
    apply(a);apply(b);pair=verify_new()
    apply(b,reverse=True);apply(a,reverse=True);restored()
apply("42-runtime.patch")
assert verify_new()==pair
apply("42-runtime.patch",reverse=True);restored()
for n,b in old.items():put(output/"baseline"/n,b)
apply("42-runtime.patch");verify_new()
for k in ("15-fine","16-local","17-solver"):
    apply(k+".patch",["tests/p0-sealed-native.mjs"])
apply("19-wake.patch",["tests/p0-wake.mjs"])
apply("21-queries.patch",["tests/p0-ray-native.mjs"])
assert git((work/"tests/p0-ray-native.mjs").read_bytes())=="991355f80f51af376ba097fe97a5d8cfceedfb07"
assert git((work/"tests/p0-sealed-native.mjs").read_bytes())=="f1695889378645bd3fc28787f60d355ff8e4b9dc"
assert digest("tests/p0-wake.mjs")=="27ccaeba3ae4ac47bc0769954f7249ff50d78b39c305aecb7ccdc0b61876a172"
(work/"node_modules").symlink_to(modules,target_is_directory=True)
dump(output/"source.json",dict(scope="Cloud source subset and pinned Windows receipt review only",status="PASS",archive=sha(archive.read_bytes()),originalCount=len(table),sourceTable=tab(table),originalTableMatch=tab(table)==finger["baseFingerprint"],unmatchedOriginalInputs=missing,githubBlobs=len(p),patch=stage["patch"],changed=stage["changed"],bothOrders=True,reverseExact=True,oneRidge=True,mirrorSubmit=False,versions=on["versions"],windowsOffInventory=off["inventory"],windowsOnInventory=on["inventory"],webBuildCloud="NOT RUN",browser="NOT RUN",promotion=False))
print("two orders + integrated patch + full reverse PASS")
