"""Private B2 pin -> original reviewed static geometries, never a live switch.
python3 tests/m2-export-closed.py /path/WindStars_M01_Transit_B2_PhysicalAssets.zip PRIVATE_DIR
Requires NumPy and pinned git object below (git fetch --depth=1 origin <sha>).
No downloaded code is run until the ZIP, checker and source/config pins verify.
"""
from pathlib import Path
from hashlib import sha256
import runpy
import subprocess
import sys
import zipfile

CHECK = "1c8d77b2415dd7f62206e41a9d675a4cdc1cd660"
PIN = "ee47db4fcd10a55e05c9008e9bc144f98ec4d086c3591fa14c0c8b2465114ee1"
expected = {
    "main": "2f79f20612ca22d2a009cfa886b6a2bc477fa7cb7594b601b58755b3d34e8df3",
    "main_col": "1f3c78f4cae42da4822cdd0ab86dd3c8128bb6cf927e60ed51afce3992a62634",
    "diverge": "3681490f0d01359f7b04287af8c0124dc8582233893a22eb63d1c4fbc5a559b3",
    "diverge_col": "d231233c3b11d8554d1984841ee52647617c1c57f4b55f8cc777cbba7e465c27"
}
if not __debug__:
    raise RuntimeError("checker assertions must be enabled")
archive, base = map(Path, sys.argv[1:])
if sha256(archive.read_bytes()).hexdigest() != PIN:
    raise ValueError("B2 ZIP mismatch")
base.mkdir(mode=0o700, parents=True, exist_ok=False)
with zipfile.ZipFile(archive) as store:
    for name in store.namelist():
        if name.startswith("WindStars_M01_Transit_B2_PhysicalAssets/") and ".." not in name and name.endswith(("generate_transit_assets.py",".glb","transit_params.json")):
            store.extract(name, base)
files = [
    "tools/m01-transit-b2/check_left_closed_state.py",
    "tools/m01-transit-b2/check_straight4.py",
    "checks/m01-transit-b2/left-turnout-closed-state.py.part",
    "checks/m01-transit-b2/straight4-collision-replacement.py.part"
]
for name in files:
    dst = base / name
    dst.parent.mkdir(parents=True, exist_ok=True)
    dst.write_bytes(subprocess.check_output(["git","show",CHECK+":"+name]))
sys.argv = [str(base / files[0]), str(base / "WindStars_M01_Transit_B2_PhysicalAssets"), str(base / files[-1])]
ns = runpy.run_path(sys.argv[0])
for name in ("main","diverge"):
    visual, collision, *_ = ns["compiler_ns"]["build_lab_left_state"](ns["json"].loads(ns["cfg"]),name)
    for obj,suffix in ((visual,""),(collision,"_col")):
        key = name+suffix
        glb = ns["export_one"](obj,"lab_left_"+key)
        assert sha256(glb).hexdigest() == expected[key], "generated GLB drift"
        (base/(key+".glb")).write_bytes(glb)
