"""Read-only bridge from the pinned 280 kg M2 comparator to the private B3 generator.
Not a registry migration. Only python & numpy are needed for this inspection.
"""
import hashlib
import json
import math
import struct
import sys
import zipfile
from pathlib import Path

import numpy as np

HOST = "1e31a23e69239cdb4cc53b35ac14a74362ae95857e8f97df5b4b3cb4e60769f3"
B2 = {
    "main": "2f79f20612ca22d2a009cfa886b6a2bc477fa7cb7594b601b58755b3d34e8df3",
    "main_col": "1f3c78f4cae42da4822cdd0ab86dd3c8128bb6cf927e60ed51afce3992a62634",
    "diverge": "3681490f0d01359f7b04287af8c0124dc8582233893a22eb63d1c4fbc5a559b3",
    "diverge_col": "d231233c3b11d8554d1984841ee52647617c1c57f4b55f8cc777cbba7e465c27",
}
B3 = "6a7b56a66d5daec09b869c71ffbef47a5a6961cd0a32609eb64e703baf1d29fc"
ROOT = "windstars_m01b3_turnout/"
YAW = np.array([[0., 0., 1.], [0., 1., 0.], [-1., 0., 0.]])
OFFSET = np.array([4., 0., 0.])
CAR = dict(massKg=280, hullKg=220, cargoKg=60, length=2.4, width=1.24, wheelbase=1.56,
           treadRadius=.16, treadWidth=.12, treadCenter=.53, flangeRadius=.212,
           flangeWidth=.044, flangeCenter=.454)
TRACK = dict(radius=8., angleDeg=30., lead=1., branchTangent=.9, mainLength=6.9,
             centerSpacing=1.06, innerGauge=1., headWidth=.06, steelHeight=.06, runningY=.18,
             ballastTop=.06, sleeperTop=.12, sleeperPitch=.5)
# The B2 guide face is x=.402. Free gap from rail inner face x=.500 is .098.
# .044 flange + .024 nominal play + .030 residual = .098; not B3's .042.
CLEARANCE = .098
CANONICAL = dict(
    cart_mass_kg=CAR['massKg'], gauge_m=TRACK['centerSpacing'],
    rail_head_width_m=TRACK['headWidth'], rail_height_m=TRACK['steelHeight'],
    rail_base_width_m=TRACK['headWidth'], wheel_diameter_m=2*CAR['treadRadius'],
    wheel_tread_width_m=CAR['treadWidth'], flange_height_m=.052,
    flange_thickness_m=CAR['flangeWidth'], axle_base_m=CAR['wheelbase'],
    cart_width_m=CAR['width'], cart_length_m=CAR['length'], min_flangeway_m=CLEARANCE,
)


def require(value, message):
    if not value:
        raise ValueError(message)


def close(a, b, label, tol=2e-6):
    require(np.allclose(a, b, atol=tol, rtol=0, equal_nan=False), label)


def digest(b):
    return hashlib.sha256(b).hexdigest()


def read_glb(b):
    magic, version, size, n, tag = struct.unpack_from("<5I", b)
    require((magic, version, size, tag) == (0x46546c67, 2, len(b), 0x4e4f534a), "GLB header")
    g = json.loads(b[20:20+n])
    nb, btag = struct.unpack_from("<II", b, 20+n)
    require(btag == 0x004e4942 and 28+n+nb == size, "GLB buffer")
    data = memoryview(b)[28+n:]

    def acc(i):
        a = g["accessors"][i]
        view = g["bufferViews"][a["bufferView"]]
        require("byteStride" not in view and view.get("buffer", 0) == 0, "layout not pinned")
        dt = {5126: "<f4", 5125: "<u4", 5123: "<u2"}[a["componentType"]]
        width = {"SCALAR": 1, "VEC3": 3}[a["type"]]
        count = a["count"] * width
        start = a.get("byteOffset", 0)
        require(start+count*np.dtype(dt).itemsize <= view["byteLength"], "accessor outside view")
        return np.frombuffer(data, dt, count, view.get("byteOffset", 0)+start).reshape(-1, width)

    def parts(node):
        for p in g["meshes"][node["mesh"]]["primitives"]:
            v = acc(p["attributes"]["POSITION"]).astype(float)
            i = acc(p["indices"]).reshape(-1, 3)
            require(np.isfinite(v).all() and len(i) and i.max() < len(v), "invalid GLB primitive")
            yield v, i

    return g, parts


def port(place, tangent):
    p = np.array(place)
    t = np.array(tangent)
    close(np.linalg.norm(t), 1., "port tangent")
    return dict(localRailTop=p.tolist(), outward=t.tolist(),
                gameRelative=(OFFSET+YAW@p).tolist(), gameOutward=(YAW@t).tolist())


def mapped_ports():
    r = TRACK["radius"]
    a = math.radians(TRACK["angleDeg"])
    u = TRACK["branchTangent"]
    sn, cs = math.sin(a), math.cos(a)
    return {
        "entry": port([0., .18, 0.], [0., 0., -1.]),
        "main": port([0., .18, TRACK["mainLength"]], [0., 0., 1.]),
        "branch": port([-r*(1-cs)-u*sn, .18, 1+r*sn+u*cs], [-sn, 0., cs]),
    }


def checksum_and_measure(base):
    source = Path(__file__).with_name("m2-left-locked-main.mjs").read_bytes()
    require(digest(source) == HOST, "cart, axes or comparator source drift")
    ports = mapped_ports()
    close(np.linalg.det(YAW), 1., "mirror")
    shapes = {}
    for name, pin in B2.items():
        b = (base/(name+".glb")).read_bytes()
        require(digest(b) == pin, "unreviewed B2 export "+name)
        g, parts = read_glb(b)
        roles = {}
        nodes = {n["name"]: n for n in g["nodes"]}
        require(len(nodes) == len(g["nodes"]), "ambiguous B2 role")
        dest = "main" if name.startswith("main") else "branch"
        if not name.endswith("_col"):
            for node_name, key in [("port_trunk", "entry"), ("port_"+name, dest)]:
                n = nodes[node_name]
                p = n["translation"].copy()
                p[1] += n["extras"]["railhead_y_above_foundation"]
                close(p, ports[key]["localRailTop"], key+" position")
                close(n["extras"]["outward_tangent"], ports[key]["outward"], key+" heading")
        for key, n in nodes.items():
            if "mesh" not in n:
                continue
            close(n.get("translation", [0]*3), [0]*3, "B2 transform")
            close(n.get("rotation", [0,0,0,1]), [0,0,0,1], "B2 rotation")
            v = np.concatenate([v[t].reshape(-1, 3) for v, t in parts(n)])
            roles[key] = v
        shapes[name] = roles
        for side, x in [("left", -.53), ("right", .53)]:
            f = roles["approach_"+side]
            close(f.min(0), [x-.03, .12, 0.], "approach lower corners")
            close(f.max(0), [x+.03, .18, 1.], "approach upper corners")
            # Both outer edges of the head at the ACTUAL branch port, not its AABB.
            end = np.array(ports[dest]["localRailTop"])
            t = ports[dest]["outward"]
            for offset in (x-.03, x+.03):
                vertex = end + np.array([t[2], 0., -t[0]])*offset
                close(np.linalg.norm(roles["exit_"+side]-vertex, axis=1).min(), 0., "exit rail end")
        close(roles["sleeper_00"][:,1].min(), .06, "sleeper bottom")
        close(roles["sleeper_00"][:,1].max(), .12, "sleeper top")
        close(roles["foundation_ballast"][:,1].max(), .06, "bed top")
        if dest == "main":
            close(.5-roles["check_guard"][:,0].max(), CLEARANCE, "guide opening")
    for route in ("main", "diverge"):
        col, visual = shapes[route+"_col"], shapes[route]
        require(col.keys() == visual.keys(), "B2 role sets differ")
        for k in col:
            close(col[k], visual[k], "B2 col differs: "+k)
    close(CAR['flangeRadius']-CAR['treadRadius'], CANONICAL['flange_height_m'], "flange")
    close(TRACK['centerSpacing']-TRACK['headWidth'], TRACK['innerGauge'], "inner gauge")
    crossing = 1 + math.sqrt(4*TRACK["radius"]*TRACK["centerSpacing"]/2)
    close(np.mean(np.ptp(shapes["main"]["frog_nose_left"], axis=0)[2]), .24, "frog length")
    z = shapes["main"]["frog_nose_left"][:,2]
    close((z.min()+z.max())*.5, crossing, "frog crossing")
    return dict(ports=ports, centerFrogLocal=[-.53, .18, crossing],
                verifiedMeshPairs={k:len(shapes[k]) for k in ("main","diverge")})


def mismatch(spec):
    return sorted(k for k, v in CANONICAL.items() if not isinstance(spec.get(k), (float,int))
                  or isinstance(spec.get(k),bool) or not math.isfinite(spec[k]) or abs(spec[k]-v)>1e-9)


def audit(base, archive):
    verified = checksum_and_measure(base)
    require(digest(archive.read_bytes()) == B3, "unreviewed B3")
    with zipfile.ZipFile(archive) as z:
        schema = json.loads(z.read(ROOT+"schemas/rail_spec_contract.json"))["properties"]
        trial = json.loads(z.read(ROOT+"presets/turnout_host_contract_example.json"))["rail_spec"]
    diff = mismatch(trial)
    require("gauge_m" in diff and "axle_base_m" in diff, "trial accepted as lab")
    require(not mismatch(CANONICAL), "host failed")
    negatives = {}
    for k in CANONICAL:
        broken = dict(CANONICAL)
        broken[k] -= .001
        require(mismatch(broken) == [k], "measurement drift not rejected: "+k)
        negatives[k] = "REJECT"
    overs = {k:{"trialMax":schema[k]["maximum"], "lab":v} for k,v in CANONICAL.items()
             if v > schema[k]["maximum"]}
    return dict(schema="m2.b3.host.lab.v1", status="MEASURED_B2_ONLY", host=HOST,
                b2=B2, b3=B3, units="m, kg; local X right, Y up, Z forward; outbound tangents",
                axis=YAW.tolist(), gameOriginOffset=OFFSET.tolist(), car=CAR, track=TRACK,
                labOnlyGeneratorInput=CANONICAL,
                nominalFlangeSideGap=.024, flangeToSleeperGap=.008, guardResidual=.030,
                b3ExampleRejectedOn=diff, b3SchemaConflicts=overs, singleFieldNegatives=negatives,
                **verified, movementAuthority="HOLD", B3Dynamic="NOT RUN", android="NOT RUN")


if __name__ == "__main__":
    print(json.dumps(audit(*map(Path, sys.argv[1:])), indent=2, allow_nan=False))
