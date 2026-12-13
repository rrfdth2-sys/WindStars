"""Audit the CC0 source ZIPs against the actual scenery asset in an APK."""
import csv
from hashlib import sha256
import json
from pathlib import Path
import struct
from sys import argv
from zipfile import ZipFile

index, cache, apk, dest = map(Path, argv[1:])
with ZipFile(apk) as release:
    data = release.read("assets/scenery.glb")
assert data[:4] == b"glTF"
size = struct.unpack_from("<I", data, 12)[0]
model = json.loads(data[20:20+size])
included = {node["name"] for node in model["nodes"]}
files = {p: p.read_text() for p in Path("src").rglob("*.ts")}
records = []
for asset in json.loads(index.read_text())["assets"]:
    if asset["id"] not in {"nature","village"}:
        continue
    bundle = cache / asset["filename"]
    assert sha256(bundle.read_bytes()).hexdigest() == asset["sha256"]
    with ZipFile(bundle) as z:
        assert not z.testzip()
        names = sorted({Path(f).stem for f in z.namelist()
                        if Path(f).suffix.lower() in {".gltf",".glb"}})
    print(asset["id"],len(included.intersection(names)), "/", len(names),"verified SHA256 and CRC")
    for n in names:
        src = [str(p) for p,s in files.items() if '"'+n+'"' in s]
        if n in included:
            assert src, n
        records.append([asset["id"], n, "已打包" if n in included else "未打包", "、".join(src)])
assert {r[1] for r in records if r[2]=="已打包"} == included
print("total",len(included),"/",len(records),"models in",apk.name,"scenery.glb",sha256(data).hexdigest())
with dest.open("w", encoding="utf-8-sig", newline="") as fp:
    writer = csv.writer(fp, lineterminator="\n")
    writer.writerow(["CC0 来源包","模型文件名（不含后缀）","APK 场景库","源码中直接引用的文件"])
    writer.writerows(records)
