#!/usr/bin/env python3
"""Exercise the actual Forge CLI with real local E10-B data. Nothing is promoted or installed."""
from contextlib import redirect_stdout
import argparse
import hashlib
import importlib.util
import io
import json
import os
from pathlib import Path
import struct
import subprocess
import sys
from time import perf_counter
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]


def module(filename):
    spec = importlib.util.spec_from_file_location(filename.stem, filename)
    obj = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(obj)
    return obj


fx = module(ROOT / "tests/e10b-fixtures.py")
glb = module(ROOT / "tools/e10b-glb.py")
digest = glb.batch.intake.hashfile
parser = argparse.ArgumentParser(description=__doc__)
for key in ("nature", "inventory", "evidence", "new_external_folder"):
    parser.add_argument(key, type=Path)
parser.add_argument("--preview", action="store_true", help="also run WebGL2 and two-angle LOD comparisons")
args = parser.parse_args()
nature, inventory, evidence, out = (p.resolve() for p in
                                   (args.nature, args.inventory, args.evidence, args.new_external_folder))
assert not out.is_relative_to(ROOT)
out.mkdir(mode=0o700)
cache = out / "cache"
project = {"schema": "windstars.forge.asset-batch.1", "batch": "nature", "scope": "v01.dry-bank.local",
           "role": "static", "zip": "first.zip"}
protected = (nature, inventory / "index.json", evidence, ROOT / "src/resources/e09-data.json",
             ROOT / "src/resources/e10b-approved.json")
before = [digest(p) for p in protected]
assert before[0] == "e471872c817bb65187d7a7e6e4e6bdd5eb14b0d964e5e2e8504de04ec00613ec"
proof = {"schema": "windstars.forge.asset-batch-trial.1", "inputSha256": before[:3],
         "unchangedRegisters": before[3:], "L2Game": "NOT RUN", "L3Android": "NOT RUN",
         "GPUUtilization": "UNKNOWN", "tokens": "UNKNOWN", "runs": {}}
retained = {}


def execute(args, code):
    start = perf_counter()
    p = subprocess.run(args, cwd=ROOT, capture_output=True, encoding="utf8", timeout=360)
    assert p.returncode == code, (args, p.returncode, p.stdout, p.stderr)
    return p.stdout, round((perf_counter() - start) * 1000, 3)


def run(label, plan, code=0):
    file = out / (label + ".json")
    file.write_text(json.dumps(plan), encoding="utf8")
    result, wall = execute(["node", "tools/forge.mjs", "asset-batch", file, cache], code)
    target = Path(json.loads(result)["receipt"])
    assert target.is_relative_to(cache) and target not in retained
    retained[target] = digest(target)
    r = json.loads(target.read_bytes())
    assert r["runtimeNewApproved"] == 0 and all(x["runtimeApproved"] is False for x in r["items"])
    assert all(x["status"] in ("HOLD", "REVIEW", "LOCAL_TEST") for x in r["items"])
    assert ("failure" in r) == (code == 3)
    if code != 3:
        assert len(r["items"]) == r["ingest"]["provided"]
    proof["runs"][label] = {"exit": code, "wallMs": wall, "counts": r["counts"], "hold": r["exceptions"],
                            "receiptSha256": digest(target)}
    if r.get("failure"):
        proof["runs"][label]["failure"] = ("active lock" if label == "busyWorkspace" else r["failure"][:100])
    if "unchangedReused" in r.get("ingest", {}):
        proof["runs"][label].update({k: r["ingest"][k] for k in ("healthyCommitted", "unchangedReused")})
    return r


def record(rows, key):
    return next(x for x in rows["items"] if x["id"] == key)


def normalized(name):
    return cache / ("forge-" + name) / "normalized"


fx.make(nature, out / "first.zip", "first", None)
fx.make(nature, out / "second.zip", "second", None)
m4 = out / "original"
# M4 alone vs Forge closure, same zip and policy; explicitly record the extra wrapper cost.
for name in ("cold", "warm"):
    text, wall = execute([sys.executable, "-B", "tools/e10b-incremental.py", "import", out / "first.zip", m4], 0)
    source = json.loads(text)
    trial = run(name, project)
    for k in ("healthyCommitted", "unchangedReused", "archiveSha256"):
        assert source[k] == trial["ingest"][k]
    assert digest(m4 / "state.json") == digest(normalized("nature") / "state.json")
    proof["runs"][name].update(m4OnlyWallMs=wall, identicalM4StateSha256=digest(m4 / "state.json"))
assert trial["ingest"]["unchangedReused"] == 2
base = normalized("nature")
second = run("missingPeer", {**project, "zip": "second.zip"}, 2)
assert second["ingest"]["quarantined"] == 1 and second["ingest"]["healthyCommitted"] == 3
assert second["items"][0]["rawKey"] == "missing_buffer_fixture" and second["items"][0]["status"] == "HOLD"
assert any(len(ids) == 2 and "qtn:nature:Rock_reference_alias" in ids for ids in second["shared"]["geometry"].values())
assert second["metrics"]["uniqueGeometry"] == 3 and second["metrics"]["assetRows"] == 5
assert second["shared"]["texture"] and second["shared"]["materialFactors"]

fx.make(nature, out / "changed.zip", "changed", base)
with ZipFile(out / "changed.zip") as z:
    files = {key: z.read(key) for key in z.namelist()}
manifest = json.loads(files["e10b.manifest.json"])
for r in manifest["assets"]:
    r.pop("revisionOf", None)
files["e10b.manifest.json"] = json.dumps(manifest).encode()
fx.write(out / "conflict.zip", files)
unchanged = digest(base / "state.json")
conflict = run("unreviewedRevision", {**project, "zip": "conflict.zip"}, 2)
assert conflict["exceptions"] == {"revision": 3} and conflict["ingest"]["unchangedReused"] == 1
assert digest(base / "state.json") == unchanged
changed = {**project, "zip": "changed.zip"}
fixed = run("correctedRevision", changed)
assert fixed["ingest"]["healthyCommitted"] == 3 and fixed["ingest"]["unchangedReused"] == 1
assert len(record(fixed, "qtn:nature:Rock_Medium_3")["source"]["sourceHistory"]) == 1
other = run("newRole", {**changed, "role": "structural"})
assert other["ingest"]["unchangedReused"] == 4
assert all(a["requestFingerprint"] != record(fixed, a["id"])["requestFingerprint"] and
           a["candidateCollision"]["kind"] == "manual-review" for a in other["items"])

# A fresh batch fails after import but before adapter execution. Retry reads its intact M4 checkpoint.
isolated = {**project, "batch": "resume"}
broken = run("missingReview", {**isolated, "review": "absent.json"}, 3)
resumed = run("resume", isolated)
assert broken["ingest"]["healthyCommitted"] == 2 and resumed["ingest"]["unchangedReused"] == 2
private = normalized("resume")
asset = json.loads((private / "state.json").read_bytes())["assets"]["qtn:nature:Fern_1"]["stage"]
obj = private / "objects" / next(x for x in asset["artifactObjects"] if x.endswith(".bin"))
# Only the new disposable test object's bytes are damaged, never a caller's inventory.
backup = obj.read_bytes()
try:
    obj.write_bytes(b"fixture")
    assert run("corruptedCache", isolated, 2)["ingest"]["quarantined"] == 1
finally:
    obj.write_bytes(backup)
assert run("repair", isolated)["ingest"]["unchangedReused"] == 2

# One valid GLB plus broken JSON root, missing embedded image view and truncated header.
file = out / "Fern_1.glb"
with redirect_stdout(io.StringIO()):
    glb.export(inventory, "qtn:nature:Fern_1", file)
with ZipFile(nature) as z:
    license_data = z.read("License_Standard.txt")


def invalid_glb(doc):
    d = glb.padded(json.dumps(doc).encode(), b" ")
    return struct.pack("<4sIII4s", b"glTF", 2, 28+len(d), len(d), b"JSON") + d + struct.pack("<I4s", 0, b"BIN\0")


content = {"License_Standard.txt": license_data, "Fern_1.glb": file.read_bytes(),
           "bad.glb": b"glTF", "array.glb": invalid_glb([]), "image.glb": invalid_glb(
               {"buffers": [{"byteLength": 0}], "images": [{"bufferView": 99}]})}
fx.write(out / "glb.zip", content)
raw = {**project, "batch": "glb", "zip": "glb.zip", "source": {"namespace": "qtn", "pack": "guard",
       "author": "Quaternius", "url": "https://quaternius.com/"}}
raw_trial = run("mixedGlb", raw, 2)
assert raw_trial["counts"] == {"HOLD": 3, "REVIEW": 1}
assert record(raw_trial, "qtn:guard:Fern_1")["geometry"] == asset["geometrySha256"]
assert record(raw_trial, "qtn:guard:Fern_1")["source"]["originalFileSha256"] == digest(file)
preserved = digest(normalized("glb") / "state.json")
fx.write(out / "no-rights.zip", {**content, "License_Standard.txt": b"not valid"})
assert "license" in run("unknownLicense", {**raw, "zip": "no-rights.zip"}, 3)["failure"]
assert digest(normalized("glb") / "state.json") == preserved
fx.write(out / "unsafe.zip", {**content, "../forbidden": b"test"})
assert "path" in run("zipSlip", {**raw, "zip": "unsafe.zip"}, 3)["failure"]
assert digest(normalized("glb") / "state.json") == preserved

ids = ["qtn:nature:Mushroom_Laetiporus", "qtn:nature:Pebble_Round_1", "qtn:nature:Pebble_Square_2",
       "kaykit:dungeon:barrel_large", "qtn:village:Prop_Crate", "qtn:village:Prop_Wagon", "kaykit:dungeon:crates_stacked"]
job = {"schema": project["schema"], "batch": "inventory", "scope": project["scope"], "role": "static",
       "ids": ids, "stage": str(inventory), "indexSha256": before[1], "evidence": str(evidence),
       "roles": {ids[5]: "mechanical"}, "review": str(ROOT / "tools/e10b-production-reviews.json")}
assert "fingerprint" in run("staleInventory", {**job, "indexSha256": "0"*64}, 3)["failure"]
assert run("unknownId", {**job, "ids": ["qtn:nature:missing", ids[4]]}, 2)["counts"] == {"HOLD": 1, "REVIEW": 1}
assert run("scopeGuard", {**job, "role": "interior", "ids": [ids[1]]})["counts"] == {"REVIEW": 1}
for label in ("m8Cold", "m8Warm"):
    batch = run(label, job, 2)
    assert batch["counts"] == {"LOCAL_TEST": 3, "HOLD": 1, "REVIEW": 3}
    assert batch["exceptions"] == {"authored-hold": 1}
    assert record(batch, ids[4])["protectedReferenceOnly"] == "E09"
    assert record(batch, ids[5])["manualSpecialist"]
    assert batch["metrics"]["candidateColliders"] == 1
    adapter = batch["adaptation"]
    assert adapter["rebuilt" if label=="m8Cold" else "reused"] == 3
    proof["runs"][label].update(adaptationMs=batch["ms"]["adaptation"], reused=adapter["reused"],
                                rebuilt=adapter["rebuilt"], atlasTransforms=adapter["atlasTransforms"],
                                stageSha256=adapter["stageSha256"])
assert proof["runs"]["m8Cold"]["stageSha256"] == proof["runs"]["m8Warm"]["stageSha256"]
proof["sampleIds"] = ids
proof["preview"] = "NOT RUN"
if args.preview:
    rendered = run("realPreview", {**job, "preview": True, "lod": True}, 2)
    assert rendered["counts"] == batch["counts"]
    assert rendered["metrics"]["previews"] == 6 and rendered["metrics"]["lodGlbCandidates"] == 1
    lod = record(rendered, ids[0])["lodVisual"]
    assert not lod["runtimeApproved"] and len(lod["measured"]) == 2
    proof["preview"] = {"browser": subprocess.check_output([os.getenv("CHROMIUM", "/usr/bin/chromium"),
                         "--version"], text=True).strip(), "renderer": "WebGL2, SwiftShader; not game",
                         "ms": rendered["ms"], "metrics": rendered["metrics"], "lod": lod,
                         "thumbSha256": {r["id"]: r["preview"]["sha256"] for r in rendered["items"] if "preview" in r}}
    proof["peakPythonRSSBytes"] = rendered["peakPythonRSSBytes"]
assert before == [digest(p) for p in protected]
# Refuse the checkout, an unrelated destination and an active writer without deleting any files.
unrelated = out / "unrelated"
(unrelated / "forge-nature").mkdir(parents=True)
for dir_ in (ROOT, unrelated):
    execute(["node", "tools/forge.mjs", "asset-batch", out / "cold.json", dir_], 3)
assert list((unrelated / "forge-nature").iterdir()) == []
lock = cache / "forge-nature/.batch.lock"
lock.write_text("test only")
try:
    assert "exists" in run("busyWorkspace", project, 3)["failure"].lower()
    assert lock.read_text() == "test only"
finally:
    lock.unlink()
assert all(digest(k)==v for k,v in retained.items())
proof.update(environment=batch["environment"], toolsFingerprint=hashlib.sha256(glb.encode(batch["tools"])).hexdigest(),
             retainedRuns=len(retained), runtimeNewApproved=0)
(out / "trial.json").write_text(json.dumps(proof, indent=2, sort_keys=True) + "\n")
print("PASS: existing registry and source preserved;", len(retained), "immutable runs; preview",
      "6 real items, 1 LOD pair" if args.preview else "NOT RUN", "; game & Android NOT RUN")
