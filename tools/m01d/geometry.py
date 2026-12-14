"""M01-D v1 offline gate: B3 box-COL only. This is NOT permission to move.

The loader is from the pinned machinery delivery. Validate the precise subset
of glTF it supports first: one scene/tree, rigid transforms, tightly packed
accessors, closed boxes. A different schema needs a versioned adapter.
"""
from itertools import product
import json
import math
from pathlib import Path
import struct
import numpy as np

EPS = 2e-6  # only for float32 GLB roundoff, metres
MAX_GAP = .015  # original test_05, now enforced per port per rail
MAX_GAUGE_ERROR = .004
MIN_SWEEP = .025  # original verifier
MAX_EDGE_ERROR = .002  # lab screen; each half of the 4 mm gauge tolerance
CORNERS = np.array(list(product([-1, 1], repeat=3)))
LIFT = "minecart_lift_platform"
TABLE = "railway_turntable"


def require(test, code):
    if not test:
        raise ValueError(code)


def decode(path, p):
    from .verifier import load_col_boxes_by_node
    raw = Path(path).read_bytes()
    require(struct.unpack_from("<4sII", raw) == (b"glTF", 2, len(raw)), "BAD_HEADER")
    n, label = struct.unpack_from("<I4s", raw, 12)
    size, bin_label = struct.unpack_from("<I4s", raw, 20+n)
    require((label, bin_label, 28+n+size) == (b"JSON", b"BIN\0", len(raw)), "BAD_CHUNKS")
    doc = json.loads(raw[20:20+n])
    data = raw[28+n:]
    require(len(doc["scenes"]) == 1 and doc.get("scene", 0) == 0, "UNBOUND_SCENE")
    scene = doc["scenes"][0]
    info = scene["extras"]["windstars_m01b3_machinery"]
    require(info["collision_only"] is True and info["asset_id"] == p.asset_id
            and info["asset_type"] == p.asset_type, "NOT_BOUND_COL")
    root_id, = scene["nodes"]
    nodes = doc["nodes"]
    root = nodes[root_id]
    require(root["name"] == p.asset_id+"_col" and
            sorted([root_id, *root.get("children", [])]) == list(range(len(nodes))), "BAD_TREE")
    by_name = {nd["name"]: nd for nd in nodes}
    require(len(by_name) == len(nodes), "DUPLICATE_ID")
    require(len(doc["buffers"]) == 1 and "uri" not in doc["buffers"][0], "EXTERNAL_BUFFER")

    def acc(i, kind, dtypes):
        a = doc["accessors"][i]
        v = doc["bufferViews"][a["bufferView"]]
        dt = dtypes[a["componentType"]]
        count = a["count"] * (3 if kind == "VEC3" else 1)
        off = v.get("byteOffset", 0)
        require(a["type"] == kind and "sparse" not in a and not a.get("normalized")
                and v["buffer"] == 0 and "byteStride" not in v and not a.get("byteOffset")
                and 0 <= off and v["byteLength"] == count*np.dtype(dt).itemsize
                and off+v["byteLength"] <= len(data), "BAD_ACCESSOR")
        return np.frombuffer(data, dtype=dt, offset=off, count=count)

    for node in nodes:
        q = node.get("rotation", [0, 0, 0, 1])
        t = node.get("translation", [0, 0, 0])
        require("mesh" in node and (node is root or not node.get("children")), "MISSING_COLLIDER")
        require(not {"scale", "matrix", "skin", "weights"} & node.keys()
                and len(t) == 3 and np.isfinite(t).all() and len(q) == 4
                and abs(np.linalg.norm(q)-1) < EPS, "BAD_TRANSFORM")
        primitives = doc["meshes"][node["mesh"]]["primitives"]
        require(bool(primitives), "EMPTY_PRIMITIVE")
        for prim in primitives:
            require(prim.get("mode", 4) == 4 and "targets" not in prim, "BAD_PRIMITIVE")
            pos = acc(prim["attributes"]["POSITION"], "VEC3", {5126:"<f4"}).reshape(-1,3)
            idx = acc(prim["indices"], "SCALAR", {5123:"<u2", 5125:"<u4"})
            require(len(idx) > 0 and len(idx)%36 == 0 and idx.max() < len(pos)
                    and np.isfinite(pos).all(), "BAD_INDICES")
            for block in pos[idx].reshape(-1,12,3,3).astype(float):
                # No accepting a sparse or open triangle soup as its enclosing solid.
                points = np.unique(block.reshape(-1,3), axis=0)
                require(len(points) == 8, "BOX_CORNERS")
                e0, e1 = np.diff(block[0], axis=0)
                e2 = np.cross(e0, e1)
                axes = np.stack((e0, e1, e2))
                length = np.linalg.norm(axes, axis=1)
                require(min(length) > 1e-9, "DEGENERATE_BOX")
                axes = axes / length[:,None]
                require(np.allclose(axes@axes.T, np.eye(3), atol=1e-5), "SKEW_BOX")
                local = (block-points.mean(0))@axes.T
                half = np.abs(local).max(axis=(0,1))
                require(np.all(np.abs(np.abs(local)-half) < EPS) and min(half)>EPS, "NON_BOX")
                faces = {}
                for tri in local:
                    keys = np.where(np.ptp(tri, axis=0)<EPS)[0]
                    require(len(keys) == 1, "BAD_FACE")
                    j = keys[0]
                    signs = {tuple(point > 0) for point in tri}
                    require(len(signs) == 3, "DEGENERATE_FACE")
                    faces.setdefault((j, tri[0,j]>0), []).append(signs)
                require(len(faces)==6 and all(len(pair)==2 and len(pair[0]|pair[1])==4
                        and sum(a != b for a,b in zip(*(pair[0]&pair[1])))==2
                        for pair in faces.values()), "OPEN_BOX")
    boxes = load_col_boxes_by_node(path)
    require(bool(boxes) and set(boxes) == set(by_name) and all(boxes.values()), "EMPTY_OR_MISSING_COL")
    return boxes, by_name


def frame(angle):
    a = math.radians(angle)
    c, s = math.cos(a), math.sin(a)
    return np.array([[c,0,s],[0,1,0],[-s,0,c]])


def in_frame(box, basis):
    c, h, axes = box
    return c@basis, np.abs(basis.T@axes)@h, basis.T@axes


def nearest_radius(box):
    c, h, a = box
    require(abs(a[1,1]-1) < EPS, "TILTED_SWEEP_PART")
    # Nearest *edge/interior*, not just corners, in an upright OBB's own frame.
    return np.linalg.norm(np.maximum(np.abs(c@a)-h, 0)[[0,2]])


def far_radius(box):
    c, h, a = box
    return np.linalg.norm((c + (CORNERS*h)@a.T)[:,[0,2]], axis=1).max()


def sweep(bridge, fixed):
    clear = []
    for m in bridge:
        for s in fixed:
            # Contact at the top of the central pivot is not volume overlap.
            overlap = m[1][1]+s[1][1]-abs(m[0][1]-s[0][1])
            if overlap > EPS:
                clear.append(max(nearest_radius(s)-far_radius(m),
                                 nearest_radius(m)-far_radius(s)))
    require(bool(clear), "NO_SWEEP_WITNESSES")
    return {"bridge_corner_radius_m": round(float(max(map(far_radius, bridge))),8),
            "min_360_sweep_clearance_m": round(float(min(clear)),8),
            "sweep_intrusions": sum(bool(d < MIN_SWEEP-EPS) for d in clear)}


def run(path, p, kind):
    require(p.asset_type == kind, "WRONG_KIND")
    boxes, nodes = decode(path, p)
    cfg, rs = p.config, p.rail_spec
    lift = kind == LIFT
    root = p.asset_id+"_col"
    main = "lift_carriage" if lift else "turntable_bridge"
    extra = {"wheel_chock_entry", "wheel_chock_exit", "fall_arrest_pawl_left",
             "fall_arrest_pawl_right"} if lift else {"turntable_lock_bolt"}
    require(set(boxes) == {root, main} | extra and all(len(boxes[k])==1 for k in extra),
            "MISSING_OR_UNKNOWN_COMPONENT")
    fixed, moving = boxes[root], boxes[main]
    errors = []
    def check(ok, reason):
        if not ok and reason not in errors:
            errors.append(reason)

    check(rs.spec_source != "HOST_M01B2_CONFIRMED", "UNVERIFIED_HOST_CLAIM")
    g, w, h = rs.gauge_m, rs.rail_head_width_m, rs.rail_height_m
    length = cfg["platform_length_m" if lift else "bridge_length_m"]
    half = length/2
    angle = 0 if lift else cfg["initial_angle_deg"]
    level = cfg["initial_elevation_m"] if lift else 0.
    floor = .12 if lift else cfg["pit_depth_m"]
    require(all(math.isfinite(v) and v>0 for v in (g,w,h,half,floor,rs.wheel_diameter_m)),
            "BAD_CONTRACT")
    if lift:
        require(level in (0.,cfg["lift_height_m"]), "BETWEEN_LANDINGS")
        ports = [(a,y) for y in (0.,cfg["lift_height_m"]) for a in (0.,180.)]
        outer = half+.45
    else:
        ports = [(a,0.) for a in cfg["port_angles_deg"]]
        require(len(set(ports))==len(ports)>=2, "BAD_PORT_SET")
        outer = round(math.hypot(half,g/2+.10)+.045,4)+.55
    check(len(fixed)==(19 if lift else 25+3*len(ports))
          and len(moving)==(9 if lift else 7), "COL_PART_COUNT")

    def heads(rows, y, fixed_side=False):
        found = {}
        for c,b,a in rows:
            # Only full, horizontal, longitudinal head sections count as support.
            if abs(2*b[0]-w)>.0002 or abs(2*b[1]-h)>.0002 or abs(c[1]+b[1]-y)>.015:
                continue
            if abs(abs(a[2,2])-1)>EPS or abs(a[1,1]-1)>EPS or abs(a[0,2])>.0001:
                continue
            if fixed_side and c[2] <= 0:
                continue
            side = 1 if c[0]>0 else -1
            require(side not in found, "DUPLICATE_HEAD")
            found[side]=(c,b)
        require(len(found)==2, "MISSING_APPROACH_HEAD" if fixed_side else "MISSING_MOVING_HEAD")
        check(abs(found[1][0][0]-found[-1][0][0]-g)<=MAX_GAUGE_ERROR+EPS, "GAUGE_ERROR")
        for side,(c,b) in found.items():
            check(abs(c[1]+b[1]-y)<=MAX_EDGE_ERROR+EPS, "TOP_HEIGHT")
            check(abs(c[0]-side*g/2)<=MAX_EDGE_ERROR+EPS, "HEAD_OFFSET")
            check(abs(c[0]-side*g/2)+b[0] <= rs.wheel_tread_width_m/2+EPS, "TREAD_MISS")
        return found

    rows = [in_frame(box, frame(angle)) for box in moving]
    active = heads(rows, level+floor+h)
    gauge = float(active[1][0][0]-active[-1][0][0])
    for c,b in active.values():
        check(abs(c[2])+abs(b[2]-half) < MAX_EDGE_ERROR+EPS, "SHORT_OR_OFFSET_RAIL")
        # Verify actual beam seats under the head boxes at both ends and midspan.
        for target in (-half+.12,0.,half-.12):
            check(any(abs(t[1]+v[1]-level-floor)<EPS and abs(c[0]-t[0])+b[0]<=v[0]+EPS
                      and abs(target-t[2])<=v[2]+EPS for t,v,_ in rows), "MISSING_SUPPORT")
    plates = sum(bool(b[0]>.40*g and c[1]+b[1]>level+floor+.015 and
                      c[1]-b[1]<level+floor+h) for c,b,_ in rows)
    check(not plates, "HIDDEN_SUPPORT_PLATE")
    paths = []
    for a,y in ports:
        static = [in_frame(box, frame(a)) for box in fixed]
        dock = heads(static, y+floor+h, True)
        # For the lift, -Z swaps both the moving rail side and the end.
        # Turntable aligned once by each bridge end (no model/physics writes).
        for end in ([1 if a==0 else -1] if lift else [1,-1]):
            for side in (-1,1):
                c,b = active[side*end]
                s,k = dock[side]
                edge = end*c[2]+b[2]
                gap = s[2]-k[2]-edge
                dy = (s[1]+k[1]-y) - (c[1]+b[1]-level)
                dx = s[0]-end*c[0]
                check(-EPS<=gap<=MAX_GAP+EPS, "GAP_OR_OVERLAP")
                check(abs(dx)<=MAX_EDGE_ERROR+EPS and abs(dy)<=MAX_EDGE_ERROR+EPS, "HEAD_STEP")
                check(abs(s[2]+k[2]-outer)<=MAX_EDGE_ERROR+EPS, "PORT_TRUNCATED")
                check(any(abs(t[1]+v[1]-y-floor)<EPS and abs(s[0]-t[0])+k[0]<=v[0]+EPS
                          and abs(s[2]-t[2])+k[2]<=v[2]+EPS for t,v,_ in static),
                      "MISSING_FIXED_SUPPORT")
                paths.append(dict(angleDeg=a, levelM=y, end=end, side=side,
                                  gapM=round(float(gap),8), dxM=round(float(dx),8),
                                  dyM=round(float(dy),8)))
    require(bool(paths), "NO_PORT_MEASUREMENTS")
    details = {}
    if lift:
        # Clearance is separate from *rail docking*, including for a deliberately raised chock.
        crest = max(c[1]+abs(r[1])@b for key in ("wheel_chock_entry","wheel_chock_exit")
                    for c,b,r in boxes[key])
        details["chock_above_head_m"] = round(float(crest-level-floor-h),8)
        details["chock_above_flange_bottom_m"] = round(float(crest-level-floor-h+rs.flange_height_m),8)
    else:
        details.update(sweep(moving, fixed))
        check(not details["sweep_intrusions"], "ROTARY_SWEEP")
    return {**details, "pass":not errors, "scope":"COL_RAIL_GEOMETRY_ONLY",
            "errors":errors, "gauge_expected_m":g, "gauge_actual_m":round(gauge,8),
            "gauge_match":abs(gauge-g)<=MAX_GAUGE_ERROR+EPS,
            "hidden_support_plate_count":plates, "paths":paths,
            "docking_gap_z_m":max(x["gapM"] for x in paths), "entry":"HOLD"}


def guarded(path, params, kind):
    try:
        return run(path, params, kind)
    except (OSError, ValueError, KeyError, TypeError, IndexError, struct.error, OverflowError) as exc:
        code = str(exc) if type(exc) is ValueError and str(exc).isupper() else "INVALID_OR_ABSENT_COL"
        return {"pass":False, "entry":"HOLD", "errors":[code], "paths":[],
                "docking_gap_z_m":None, "min_360_sweep_clearance_m":None}


def verify_lift_docking(col_glb_path, params):
    return guarded(col_glb_path, params, LIFT)


def verify_turntable_sweep(col_glb_path, params):
    return guarded(col_glb_path, params, TABLE)
