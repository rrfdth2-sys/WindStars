"""Diagnostic only. Same AR2 lower locks and six independent panels.
The submitted 127K model is already D. No rebake or in-game collision solver.
Measure each distinct pose exactly, reporting repeated poses at their own ticks.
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
baked, output, *runs = map(Path, args)
assert runs and not output.exists()
n = 91612
art, p1, joints, weights, tri, locks, bows = unpack(
    baked, "b879198a8e53bb1ad8e5a9cd517b6aaab6ce3d9b4f1d164e807973343f15ed1a")
assert art == "cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826"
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


skin = transforms(np.arange(n))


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
    return out


def run(folder, cache):
    data = meta(folder)
    raw = (folder / "poses.bin").read_bytes()
    assert digest(raw) == data["poseHash"]
    assert data["model"] == art
    mats = np.frombuffer(raw, "<f4").reshape(-1, 65, 4, 4).swapaxes(-1, -2)
    assert len(mats) == data["poseCount"] == len(data["frames"])
    assert np.isfinite(mats).all()
    rows = []
    for i, (f, mat) in enumerate(zip(data["frames"], mats)):
        assert f["poseIndex"] == i
        key = digest(mat.tobytes())
        if key not in cache:
            cache[key] = measure(p1, mat)
        count = cache[key]
        rows.append(dict(tick=f["tick"], anim=f["anim"], contacts=count))
        if (i+1) % 200 == 0:
            print("Progress", folder.name, i+1, len(mats),flush=True)
    print(folder.name,len(rows),[(g,sum(r["contacts"][g] for r in rows)) for g in panels],flush=True)
    return dict(poses=data["poseHash"], model=art, variant=data["variant"],
                mode=data["mode"], rows=rows)


cache = {}
result = dict(blender=bpy.app.version_string, triangles=len(hair),locks=27,
              script=digest(Path(__file__).read_bytes()), runs=[run(x, cache) for x in runs])
with output.open("x") as stream:
    json.dump(result, stream, separators=(",", ":"))
