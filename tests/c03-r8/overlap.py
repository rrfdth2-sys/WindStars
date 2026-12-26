"""Probe actual R8 captures with Blender BVH and the e74 lower-lock convention.
Never export a model. The unmodified e74 skin.mjs creates the two geometry inputs.
Run Blender in background with -- base-geometry B-geometry new-report capture-dir ...
"""
import hashlib
import json
import sys
from pathlib import Path
import bpy
import numpy as np
from mathutils.bvhtree import BVHTree


def digest(data):
    return hashlib.sha256(data).hexdigest()


def meta(folder):
    return json.loads((folder / "capture.json").read_text())


def unpack(folder, fingerprint):
    data = folder / "geometry.bin"
    assert digest(data.read_bytes()) == fingerprint
    with data.open("rb") as stream:
        p = np.fromfile(stream, "<f4", 3*n).reshape(n, 3)
        j = np.fromfile(stream, "<u2", 4*n).reshape(n, 4)
        w = np.fromfile(stream, "<f4", 4*n).reshape(n, 4)
        tri = np.fromfile(stream, "<u4", 507606).reshape(-1, 3)
        locks = np.fromfile(stream, "u1", n)
        bows = np.fromfile(stream, "u1", n)
        assert stream.read() == b""
    return meta(folder)["model"], p, j, w, tri, locks, bows


args = sys.argv[sys.argv.index("--")+1:]
prior = None
if len(args) >= 2 and args[0] == "--reuse":
    prior, args = Path(args[1]), args[2:]
base, baked, output, *runs = map(Path, args)
assert runs and not output.exists()
n = 91612
raw, p0, joints, weights, tri, locks, bows = unpack(
    base, "fbe7dc8f746595170e211e1360fe3b4d212ee2de49e5b16844ef0a09dbcf2b8d")
art, p1, *shared = unpack(
    baked, "b879198a8e53bb1ad8e5a9cd517b6aaab6ce3d9b4f1d164e807973343f15ed1a")
assert raw == "c2b450c4da6da32c73ddd0527d7e95f69133e4d8b05be9b4452778aa74aa4588"
assert art == "cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826"
for a, b in zip((joints, weights, tri, locks, bows), shared):
    assert np.array_equal(a, b)
hair = tri[(locks[tri] > 0).all(axis=1)]
assert len(hair) == 5680 and len(np.unique(locks[hair])) == 27
dominant = joints[np.arange(n), weights.argmax(axis=1)]
groups = {
    "torsoHemLegs": [0,1,6,9,10,17,18,62,63],
    "armsCuffsHands": [12,13,14,20,21,22] + list(range(30,62)),
    "ribbons": [16,24],
    "tail": [7,8,26,27,28,29],
    "bladeAndScabbard": [25,64],
}
panels = {k: tri[np.isin(dominant[tri], g).sum(axis=1) >= 2] for k,g in groups.items()}
panels["bowTies"] = tri[(bows[tri] > 0).all(axis=1)]
hair_idx, hc = np.unique(hair.flatten(), return_inverse=True)
hair_faces = hc.reshape(-1, 3)
hplist = hair_faces.tolist()


def transforms(indices):
    return [(take, joints[indices[take], i], weights[indices[take], i, None])
            for i in range(4) if (take := np.flatnonzero(weights[indices, i])).size]


def pose(p, mat, blend):
    v = np.zeros_like(p)
    for take, ids, w in blend:
        m = mat[ids, :3]
        v[take] += w * (np.einsum("nij,nj->ni", m[:, :, :3], p[take]) + m[:, :, 3])
    assert np.isfinite(v).all()
    return v


skin, locks_skin = transforms(np.arange(n)), transforms(hair_idx)
before_hair = p0[hair_idx]


def normals(v):
    a, b, c = v[hair_faces.T]
    return np.cross(b-a, c-a)


def measure(pos, mat):
    # Subtract the SAME world translation for every joint. This avoids adding
    # hundred-metre offsets to millimetre-scale lock detail during skinning.
    m = mat.copy()
    m[:, :3, 3] -= m[0, :3, 3].copy()
    v = pose(pos, m, skin)
    h = v[hair_idx]
    tree = BVHTree.FromPolygons(h.tolist(), hplist, all_triangles=True)
    lo, hi = h.min(axis=0), h.max(axis=0)
    out = {}
    # Exact triangle AABB reject using per-axis masks. No voxel or decimation.
    outside = np.concatenate((v < lo, v > hi), axis=1)
    flags = (outside.astype(np.uint8) @ np.array([1,2,4,8,16,32], np.uint8))
    for k, faces in panels.items():
        a, b, c = faces.T
        f = faces[(flags[a] & flags[b] & flags[c]) == 0]
        ids, inv = np.unique(f.flatten(), return_inverse=True)
        if ids.size:
            other = BVHTree.FromPolygons(v[ids].tolist(), inv.reshape(-1, 3).tolist(), all_triangles=True)
            out[k] = len({i for i,j in tree.overlap(other)})
        else:
            out[k] = 0
    out["otherLocks"] = len({i for i,j in tree.overlap(tree) if locks[hair[i,0]] != locks[hair[j,0]]})
    flips = 0
    if pos is p1:
        x, y = normals(pose(before_hair, m, locks_skin)), normals(h)
        flips = int(((np.einsum("ij,ij->i", x, y) <= 0) & (np.linalg.norm(x, axis=1) > 1e-9)).sum())
    return dict(overlaps=out, reversals=flips)


def load(folder):
    info = meta(folder)
    buf = (folder / "poses.bin").read_bytes()
    assert digest(buf) == info["poseHash"] and info["model"] in (raw, art)
    mats = np.frombuffer(buf, "<f4").reshape(-1, 65, 4, 4).swapaxes(-1, -2)
    assert np.isfinite(mats).all()
    frames = info["frames"]
    kind = info.get("mode", "field")
    if kind == "field":
        samples = json.loads((folder / "samples.json").read_text())
        assert frames == len(mats) == len(samples) == 2700
        assert info["trajectory"] == "12aa670b4b527d38cebcffcb8578b37c62da72550e59a9635f0704325e6890d3"
        assert all(row["tick"] == i+1 for i, row in enumerate(samples))
        start = next(i for i, row in enumerate(samples) if row["anim"] == "slash1") - 1
        assert start == info["cases"][3]["at"] + 35
        parts = {"fourCuts": list(range(start, start+156)),
                 "movement": list(range(info["cases"][3]["at"])),
                 "swordAndReset": list(range(info["cases"][3]["at"], info["cases"][4]["at"])),
                 "chargeAndRelease": list(range(info["cases"][4]["at"], info["cases"][5]["at"])),
                 "plunge": list(range(info["cases"][5]["at"], info["cases"][6]["at"])),
                 "driveAndThrust": list(range(info["cases"][6]["at"], info["cases"][7]["at"])),
                 "airAndReset": list(range(info["cases"][7]["at"], info["cases"][11]["at"])),
                 "camera": list(range(info["cases"][11]["at"], len(samples)))}
    else:
        samples = [row for row in frames if "poseIndex" in row]
        assert len(samples) == len(mats) == info["poseCount"]
        assert all(row["poseIndex"] == i for i, row in enumerate(samples))
        parts = {}
        mark = next((x for x in info["marks"] if x["sequence"] == "four-cuts" and x["renderEveryStep"]), None)
        if mark:
            subset = [i for i, row in enumerate(samples) if mark["start"] <= row["tick"] <= mark["start"]+155]
            assert [samples[i]["tick"] for i in subset] == list(range(mark["start"], mark["start"]+156))
            parts["fourCuts"] = subset
            parts["otherViews"] = [i for i in range(len(mats)) if i not in subset]
    parts["all"] = list(range(len(mats)))
    return info, mats, samples, parts


def aggregate(rows):
    return {"count": len(rows), "reversals": sum(row["reversals"] for row in rows),
            "overlaps": {key: {"frames": sum(v>0 for v in values), "sum": sum(values), "max": max(values)}
                         for key in rows[0]["overlaps"] if (values := [row["overlaps"][key] for row in rows])}}


report = {"blender": bpy.app.version_string, "script": digest(Path(__file__).read_bytes()),
          "lowerHairTriangles": len(hair), "clumps": 27, "runs": []}
# Local reuse requires a matching Blender version, script, geometry fingerprint
# and all 65 joint matrices byte-for-byte. Each result is kept under its own run.
cache = {}
if prior:
    previous = json.loads(prior.read_text())
    assert all(report[k] == previous[k] for k in ("blender", "script", "lowerHairTriangles", "clumps"))
    for saved in previous["runs"]:
        for item in saved["frames"]:
            cache[saved["model"], item["digest"]] = item

for folder in runs:
    info, mats, samples, parts = load(folder)
    rows = []
    cached = 0
    for i, (sample, mat) in enumerate(zip(samples, mats)):
        key = info["model"], digest(mat.tobytes())
        if key in cache:
            row = cache[key]
            cached += 1
        else:
            row = measure(p0 if info["model"] == raw else p1, mat)
            cache[key] = row
        rows.append({**row, "digest": key[1], "tick": sample["tick"], "anim": sample["anim"], "label": sample.get("label")})
        if (i+1)%300 == 0:
            print("Progress", folder.name, i+1, len(rows), cached, flush=True)
    metrics = {k: aggregate([rows[i] for i in idx]) for k, idx in parts.items() if idx}
    report["runs"].append({"model": info["model"], "poseHash": info["poseHash"], "identicalReused": cached,
                           "metrics": metrics, "frames": rows})
    print("Result", folder.name, metrics.get("fourCuts", metrics["all"]), flush=True)

with output.open("x") as stream:
    json.dump(report, stream, separators=(",", ":"))
assert all(run["metrics"]["all"]["reversals"] == 0 for run in report["runs"])
