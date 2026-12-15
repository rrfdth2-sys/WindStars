"""Project the 3 pinned CC0 V01-B visual LODs, never anchors or interiors."""
import hashlib
import json
from pathlib import Path
import sys
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent.parent
d = json.loads((ROOT / "studio/forge/rustic-fronts.json").read_bytes())
archive = Path(sys.argv[1])
assert len(sys.argv) == 2 and archive.is_file()
sha = lambda b: hashlib.sha256(b).hexdigest()
with archive.open("rb") as f:
    assert hashlib.file_digest(f, "sha256").hexdigest() == d["archive"]["sha256"]
files = {}
with ZipFile(archive) as z:
    assert sha(z.read(d["archive"]["licensePath"])) == d["archive"]["licenseSha256"]
    for row in d["rows"]:
        v = row["visual"]
        assert v["file"] == row["asset"] + "_lod1.glb"
        assert v["src"] == "windstars_v01b/dist/buildings/" + v["file"]
        assert sha(z.read(v["src"].replace("_lod1.glb", "_anchors.json"))) == row["originalAnchorsSha256"]
        raw = z.read(v["src"])
        assert (len(raw), sha(raw)) == (v["bytes"], v["sha256"])
        files[v["file"]] = raw
out = ROOT / ".studio-build/v01b-fronts"
out.mkdir(mode=0o700, parents=True, exist_ok=True)
assert out.resolve() == out and not out.is_symlink()
for name, raw in files.items():
    dest = out / name
    if dest.exists():
        assert not dest.is_symlink() and dest.is_file() and dest.read_bytes() == raw
    else:
        with dest.open("xb") as f:
            f.write(raw)
print("HOLD, facade visuals only:", len(files), sum(map(len, files.values())), "B")
