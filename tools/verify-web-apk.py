"""Compare packaged Android assets and standalone web site with the local build."""
import hashlib
from pathlib import Path
from sys import argv
from zipfile import ZipFile

out = Path(argv[1])
files = {p.relative_to("dist").as_posix():p.read_bytes() for p in Path("dist").rglob("*") if p.is_file()}
assert {"index.html","sw.js","scenery.glb","liora.glb","pavilion.glb","strokes.ktx2"}.issubset(files)
for suffix, prefix in [(".apk","assets/"), ("-web.zip","")]:
    item = out / ("WindStars-0.3.2" + suffix)
    with ZipFile(item) as z:
        assert not z.testzip()
        assert len(set(z.namelist())) == len(z.namelist())
        contained = {n[len(prefix):] for n in z.namelist() if n.startswith(prefix) and not n.endswith("/")}
        assert set(files) == contained, set(files)^contained
        for path,payload in files.items():
            assert z.read(prefix+path) == payload, path
    print("PASS",item.name, len(files), "assets byte-identical to dist",hashlib.sha256(item.read_bytes()).hexdigest())
