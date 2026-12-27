"""Read-only input audit, using only the changed paths in a new temporary directory."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile
from zipfile import ZipFile

if not __debug__:
    raise SystemExit("Use regular python3. Assertions required.")
source, original, previous, result = map(Path, sys.argv[1:5])
def digest(data):
    return hashlib.sha256(data).hexdigest()
def total(entries):
    h = hashlib.sha256()
    for path in sorted(entries, key=lambda p: p.encode()):
        h.update(path.encode() + b"\0" + entries[path] + b"\0")
    return h.hexdigest()

stage = json.loads((previous / "stage.json").read_bytes())
patch = (previous / "tour-on-69.patch").read_bytes()
assert digest(patch) == stage["patch"] == "72f25c0ea931d74f24e1943a79384ca5b11b26fde0eb31f3eaaf3bceb022703d"
source_id, original_id = digest(source.read_bytes()), digest(original.read_bytes())
assert source_id == "7a2f9466734facf28ea540f55ecccec07e39c3a18a63ed7cb4f1300f55234170"
assert original_id == "0c039de41eeb90444675a22a5985cf91869a28508239317f54dae5fe69698671"
root, web = "WindStars-R8-69-Source849/", "WindStars-R8-69/web/"
with ZipFile(source) as z, ZipFile(original) as w:
    assert not z.testzip() and not w.testzip()
    assert len(z.namelist()) == len(set(z.namelist())) == 859
    assert len(w.namelist()) == len(set(w.namelist())) == 129
    data = {p[len(root+"coach/"):]: z.read(p) for p in z.namelist() if p.startswith(root+"coach/")}
    assert len(data) == 849
    assert {p: digest(b) for p,b in data.items()} == json.loads(z.read(root + "source.manifest.json"))
    assert total(data) == stage["source69"] == "87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f"
    recipe = z.read(root+"recipe.json")
    assert digest(recipe) == "ddb196216162d709f2f1c582aaf5440b42f73c7e8ad45ac09856a6d355d5d519"
    assert len(json.loads(recipe)["flags"]) == 34
    manifest = z.read(root+"web.manifest.json")
    assert digest(manifest) == stage["web"]["sha256"] == "809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a"
    files = json.loads(manifest)
    assert len(files) == 100
    assert {web+item["name"] for item in files} == {p for p in w.namelist() if p.startswith(web)}
    for item in files:
        b = w.read(web+item["name"])
        assert digest(b) == item["sha256"] and len(b) == item["bytes"]
    resources = json.loads(z.read(root+"resources.json"))
    for key, item in resources.items():
        b = z.read(root+item["file"]) if "file" in item else w.read(web+item["existingWeb"])
        assert digest(b) == item["sha256"], key
    assert len(resources)==5

changed = {x["file"]:x for x in stage["changed"]}
assert len(changed)==7
with tempfile.TemporaryDirectory(prefix="m04-08-input-") as tmp:
    for path, entry in changed.items():
        assert path.startswith(("src/preview/","tools/m04-")) and ".." not in Path(path).parts
        local = Path(tmp,path)
        local.parent.mkdir(parents=True,exist_ok=True)
        if path in data:
            assert digest(data[path]) == entry["before"]
            local.write_bytes(data[path])
        else:
            assert entry["before"] is None
    for flag in (["--check"], []):
        subprocess.run(["git","apply",*flag,"-"],input=patch,cwd=tmp,check=True)
    assert {p.relative_to(tmp).as_posix() for p in Path(tmp).rglob("*") if p.is_file()}==set(changed)
    candidate = data.copy()
    for path, entry in changed.items():
        candidate[path]=Path(tmp,path).read_bytes()
        assert digest(candidate[path])==entry["after"]
    assert len(candidate)==852
    assert total(candidate)==stage["candidate"]=="872ac9a6f674ede6d4a0dbf9df14c9da617b7f4415439b639f444b77087e7a83"
assert digest(source.read_bytes())==source_id and digest(original.read_bytes())==original_id
audit = dict(status="PASS", scope="Recovery of original inputs and seven-file candidate identity only. No gameplay replay.",
             sourceZip=source_id, originalWebZip=original_id, original=total(data), candidate=total(candidate),
             originalWeb=digest(manifest), patch=digest(patch), sources=[len(data),len(candidate)],
             webItems=len(files), webBytes=sum(q["bytes"] for q in files), flags=34, resources=list(resources))
with result.open("x",encoding="utf-8") as f:
    json.dump(audit,f,ensure_ascii=False,indent=2)
    f.write("\n")
print(audit)
