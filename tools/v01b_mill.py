"""Offline Forge intake probe for the pinned V01-B mill. No vendor code runs.

Default output is a reproducible engineering report and a private-assets-free
mount contract. --bench also includes the spinner's actual mesh for a pipe to
the local Rapier bench. Never commit, upload, or cache the --bench output.
"""
from argparse import ArgumentParser
from dataclasses import dataclass
from math import ceil
from pathlib import Path
from zipfile import ZipFile
import json

import numpy as np

from v01b_intake import EXPECTED, Model, digest, require

MARGIN = .080             # chosen spare axial clearance on this game fixture
PIER_WIDTH = .55
COLLAR_HALF = .10         # axial width of proposed bearing seat = .20 m
SHAFT_RADIUS = .090
BEARING_CLEAR_RADIUS = .095
PORT_HALF = .120
TOL = .00015             # matching float32 author vertices to sidecar
ROOT = "windstars_v01b"
LICENSE = "c6580e4addb183271a80a5db91f5a1cb522ca38cb4ea6e44fbe9100ca72f4016"
SAMPLES = [
    ("buildings", "ws_v01b_watermill_s101"),
    ("clusters/seed_101/buildings", "ws_v01b_c101_watermill"),
    ("clusters/seed_202/buildings", "ws_v01b_c202_watermill"),
]


@dataclass(frozen=True)
class Member:
    zip: ZipFile
    name: str

    def read_bytes(self):
        return self.zip.read(f"{ROOT}/{self.name}")


def rn(x):
    return round(float(x), 6)


def xyz(x):
    return [rn(v) for v in x]


def box(tag, lo, hi):
    require(all(l < h for l, h in zip(lo, hi)), "degenerate " + tag)
    return {"tag":tag, "min":xyz(lo), "max":xyz(hi)}


def overlapping(a, b):
    return np.all(np.minimum(a["max"], b["max"]) - np.maximum(a["min"], b["min"]) > TOL)


def corner_membership(v, b):
    return ((np.minimum(abs(v - b["min"]),abs(v - b["max"])) < TOL).all(axis=1))


def collect(model, omit):
    """Transfer only uniquely isolated box triangles, with no shared indices."""
    faces, counts = [], {n:0 for n in omit}
    for node, material, vs, indices in model.geometry:
        v = vs + model.offset[node]
        ii = indices.reshape(-1, 3)
        on = np.zeros(len(ii), dtype=bool)
        for label, (box_material, bounds) in omit.items():
            if material != box_material:
                continue
            target = corner_membership(v, bounds)[ii].all(axis=1)
            if target.any():
                require(not np.any(target & on), "overlapping mesh match")
                require(np.intersect1d(ii[target], ii[~target]).size == 0, "shared component indices")
                require(np.unique(v[ii[target]].reshape(-1, 3), axis=0).shape == (8,3), "component corners")
                counts[label] += int(target.sum())
                on |= target
        faces.extend(v[ii[~on]])
    require(all(n in (0,12) for n in counts.values()), "ambiguous mesh component")
    return np.array(faces), counts


def clip_x(poly, x, sign):
    result = []
    for a, b in zip(poly, np.roll(poly, -1, axis=0)):
        sa, sb = (a[0]-x)*sign, (b[0]-x)*sign
        if sa >= 0:
            result.append(a)
        if (sa < 0) != (sb < 0):
            result.append(a + (b-a)*(sa / (sa-sb)))
    if result:
        return np.array(result)
    return np.empty((0,3))


def radial_min(poly):
    """Nearest distance to axis within a clipped triangle, including its interior."""
    a = poly[:, 1:]
    b = np.roll(a, -1, axis=0)
    seg = b - a
    side = a[:,0] * b[:,1] - a[:,1] * b[:,0]
    if abs(side.sum()) > 1e-12 and (min(side) >= -1e-12 or max(side) <= 1e-12):
        return 0.
    denom = np.square(seg).sum(axis=1)
    t = np.clip(-np.sum(a*seg, axis=1) / np.where(denom > 0, denom, 1.), 0., 1.)
    return float(np.linalg.norm(a + seg*t[:,None], axis=1).min())


def shell_gate(faces, center, xmin, xmax, radius):
    centered = faces - center
    possible = centered[(centered[:,:,0].min(axis=1)<=xmax+MARGIN)
                        & (centered[:,:,0].max(axis=1)>=xmin-MARGIN)]
    distances = []
    for tri in possible:
        poly = clip_x(clip_x(tri,xmin-MARGIN,1),xmax+MARGIN,-1)
        if poly.size:
            distances.append(radial_min(poly))
    nearest = min(distances, default=None)
    return {"shellTrianglesInPaddedAxialSlab":len(distances),
            "retainedShellClear":nearest is None or nearest-radius>=MARGIN-TOL,
            "minimumRadialGapInSlabM":None if nearest is None else rn(nearest-radius)}


def vertices_inside_by_angle(verts, center, obstacle):
    result = []
    for angle in np.deg2rad(np.arange(0,360,5)):
        s,c = np.sin(angle),np.cos(angle)
        p = verts @ np.array([[1,0,0],[0,c,s],[0,-s,c]]) + center
        result.append(int(np.all((p > np.array(obstacle["min"])+.001)
                              & (p < np.array(obstacle["max"])-.001), axis=1).sum()))
    return result


def separation(obstacle, center, xmin, xmax, radius):
    b0, b1 = np.array(obstacle["min"])-center, np.array(obstacle["max"])-center
    axial = max(xmin-b1[0], b0[0]-xmax, 0.)
    radial = np.hypot(*np.maximum(np.maximum(b0[1:], -b1[1:]), 0.)) - radius
    return max(axial, radial)


def scan(archive, folder, asset, bench):
    dist = folder.rsplit("/", 1)[0] if "/" in folder else ""
    family = f"dist/{dist}/" if dist else "dist/"
    model_dir = f"dist/{folder}/{asset}"
    json_bytes = Member(archive, model_dir+"_anchors.json").read_bytes()
    a = json.loads(json_bytes)
    m = {part["part_name"]:part for part in a["mechanical_anchors"]}
    require(a["asset_id"]==asset and a["template"]=="watermill","instance")
    key = family + f"watermill_parts/{asset}/{asset}_part_"
    parts = {k:Model(Member(archive, key+k+".glb")) for k in m}
    require(all(g.extras["windstars_v01b_mechanical"]==m[k]
                for k,g in parts.items() if k!="mill_shell"),"source anchor drift")
    old_boxes = {b["tag"]:b for b in a["collision_boxes"]
                 if b["tag"] in ("wheel_outer_pier","wall_left","foundation_plinth")}
    before, wall, floor = [old_boxes[k] for k in ("wheel_outer_pier","wall_left","foundation_plinth")]
    c = np.array(m["waterwheel"]["pivot"], dtype=float)
    require(m["waterwheel"]["rotation_axis"] == m["main_shaft"]["rotation_axis"] == [1.,0.,0.],"axis")
    y,z = c[1:]
    wheel = parts["waterwheel"]
    v = np.unique(wheel.vertices(),axis=0)
    radius = float(np.hypot(v[:,1],v[:,2]).max())
    x0,x1 = float(v[:,0].min()),float(v[:,0].max())
    require(radius>m["waterwheel"]["dimensions_m"]["radius"] and x0 < 0 < x1,"invalid evidence")

    # Keep wheel, wall, floor and inboard gear at the existing anchors. Move only
    # the outboard seat out of the measured sweep, leaving room for actual masonry.
    near = c[0] + x0 - MARGIN
    bearing_x = near - PIER_WIDTH/2
    bearing_inner_x = m["bearing_blocks"]["connection_anchors"]["inner_bearing"][0]
    require(bearing_x < c[0]+x0 and bearing_inner_x > c[0]+x1, "bearings do not straddle wheel")
    seat_y = y - .160
    new = box("wheel_outer_pier",[near-PIER_WIDTH,before["min"][1],before["min"][2]],
              [near,seat_y,before["max"][2]])
    inner_seat = box("inner_shaft_seat",[bearing_inner_x-.21,floor["max"][1],z-.24],
                     [bearing_inner_x+.21,seat_y,z+.24])
    casing = [
        box(tag,[x-COLLAR_HALF,seat_y,z-.16],[x+COLLAR_HALF,y+.16,z+.16])
        for tag,x in [("outer_bearing_reserve",bearing_x),("inner_bearing_reserve",bearing_inner_x)]
    ]
    # These boxes are clearance envelopes for a hollow casing, NOT colliders.
    for pier, sleeve in zip([new,inner_seat],casing):
        require(pier["max"][1]==sleeve["min"][1] and all(
            pier["min"][i]<=sleeve["min"][i]<sleeve["max"][i]<=pier["max"][i] for i in (0,2)
        ),"bearing not supported")
    require(inner_seat["min"][1]==floor["max"][1] and
            all(floor["min"][i]<=inner_seat["min"][i] and
                inner_seat["max"][i]<=floor["max"][i] for i in (0,2)), "inner column unsupported")

    xlo,ylo,zlo = wall["min"]
    xhi,yhi,zhi = wall["max"]
    require(ylo < y-PORT_HALF < y+PORT_HALF < yhi and
            zlo < z-PORT_HALF < z+PORT_HALF < zhi, "port outside wall")
    port = [
        box("wall_left_port_sill", [xlo,ylo,zlo], [xhi,y-PORT_HALF,zhi]),
        box("wall_left_port_lintel", [xlo,y+PORT_HALF,zlo], [xhi,yhi,zhi]),
        box("wall_left_port_rear", [xlo,y-PORT_HALF,zlo], [xhi,y+PORT_HALF,z-PORT_HALF]),
        box("wall_left_port_front", [xlo,y-PORT_HALF,z+PORT_HALF], [xhi,y+PORT_HALF,zhi]),
    ]
    require(not any(overlapping(l,r) for i,l in enumerate(port) for r in port[i+1:]), "wall split overlaps")
    # The standard LOD0 decoration inserts a solid woodpile in the same slab.
    # Move this one non-structural object back along the wall; preserve wheel/water anchor.
    pile = box("west_wall_woodpile", [xlo-.35,floor["max"][1]-.35,-.60],
               [xlo-.08,floor["max"][1]+.10,.40])
    rear = -ceil((radius+MARGIN)*100)/100
    moved_pile = box("west_wall_woodpile", [*pile["min"][:2],rear-1.],
                    [*pile["max"][:2],rear])
    obstacles = [b for b in a["collision_boxes"] if b["tag"] not in
                  ("wall_left","wheel_outer_pier")] + [new,inner_seat,moved_pile] + port + casing
    gaps = sorted((separation(b,c,x0,x1,radius),b["tag"]) for b in obstacles)
    require(gaps[0][0]>=MARGIN-TOL,"fixture closer than declared sweep clearance")
    old_clear = separation(before,c,x0,x1,radius)

    lods = []
    for i in range(3):
        model = Model(Member(archive, model_dir+f"_lod{i}.glb"))
        targets = {"pier":("mat_stone_masonry", before),
                   "woodpile":("mat_wood_dark", pile)}
        faces, selected = collect(model, targets)
        require(set(selected.values()) == {12 if i==0 else 0},"unexpected transform across LODs")
        require(len(faces)+sum(selected.values()) == model.triangles,"mesh index count")
        retained = shell_gate(faces,c,x0,x1,radius)
        require(retained["retainedShellClear"],"retained shell close to wheel sweep")
        pier_only, _ = collect(model, {"pier":targets["pier"]})
        earlier = shell_gate(pier_only,c,x0,x1,radius)
        require(earlier["retainedShellClear"] == (i>0), "missed woodpile-only LOD0 control")
        lods.append({"lod":i, "originalSha256":model.sha, "retainedTriangles":len(faces),
                     "replaceTriangles":selected,
                     "pierOnlyLeavesOriginalShellClear":earlier["retainedShellClear"],
                     "pierOnlyMinRadialGapM":earlier["minimumRadialGapInSlabM"],
                     **retained})
    col = Model(Member(archive, model_dir+"_col.glb"))
    col_boxes = col.boxes("mat_collision_proxy")
    def has_col_box(b):
        fit = np.asarray(b["min"] + b["max"])
        return np.any(np.max(abs(col_boxes - fit),axis=1)<TOL)
    require(len(col_boxes)>0 and not has_col_box(before)
            and has_col_box(wall) and has_col_box(floor), "unexpected original COL support")
    stock = parts["main_shaft"].vertices(mat="mat_wood_dark") + m["main_shaft"]["pivot"]
    actual = parts["bearing_blocks"].boxes("mat_dark_iron")
    bearing_old_x = float(min((actual[:,0]+actual[:,3])/2)+m["bearing_blocks"]["pivot"][0])
    stock_lo,stock_hi = stock[:,0].min(),stock[:,0].max()
    # Keep inboard endpoint; extend straight through the relocated sleeve, plus usable end.
    shaft_lo = bearing_x - COLLAR_HALF - .04
    require(shaft_lo < stock_lo < bearing_inner_x < stock_hi, "straight shaft span")
    require(stock_hi>=bearing_inner_x+COLLAR_HALF+.04, "no inboard bearing engagement")
    require(stock_hi>=m["gears"]["pivot"][0], "shaft does not engage crown")
    radius_stock = np.linalg.norm((stock[:,1:]-c[1:]),axis=1).max()
    require(abs(radius_stock-SHAFT_RADIUS)<TOL, "stock radius drift")
    require(SHAFT_RADIUS<BEARING_CLEAR_RADIUS<PORT_HALF, "bore clearance")
    require(not any(overlapping(b,w) for w in port
                    for b in [box("cyl_envelope",[shaft_lo,y-SHAFT_RADIUS,z-SHAFT_RADIUS],
                                                 [stock_hi,y+SHAFT_RADIUS,z+SHAFT_RADIUS])]),
            "straight shaft inside portal solid")

    # A raised stone lip above the declared radius fails on real paddles. Scaling
    # the author value or sweeping a nominal disk alone would miss this control.
    lip = box("nominal_radius_false_positive",
              [c[0]-.36,y+1.55,z-.60],[c[0]+.36,y+1.69,z+.60])
    require(separation(lip,c,x0,x1,m["waterwheel"]["dimensions_m"]["radius"])>=MARGIN,
            "nominal-radius control too close")
    counts = {n:vertices_inside_by_angle(v,c,b) for n,b in
              [("original",before),("candidate",new),("nominalRadiusLip",lip),
               ("remainingOriginalWoodpile",pile),("relocatedWoodpile",moved_pile)]}
    require(min(counts["original"])>0 and not any(counts["candidate"])
            and any(counts["nominalRadiusLip"])
            and not any(counts["relocatedWoodpile"]),
            "geometry controls: "+str({n:sum(x>0 for x in h) for n,h in counts.items()}))
    report = {
        "asset":asset, "anchorsSha256":digest(json_bytes), "partSha256":{n:g.sha for n,g in parts.items()},
        "colSha256":col.sha, "originalColContainsPier":False,
        "wheel":{"center":xyz(c), "axis":[1,0,0], "uniqueVertices":len(v),
                 "actualAxialMinMaxM":[rn(x0),rn(x1)], "actualRadiusM":rn(radius),
                 "declaredRadiusM":m["waterwheel"]["dimensions_m"]["radius"],
                 "lowestPointLocalYM":rn(y-radius)},
        "controls":{"samples":72,"anglesWithInteriorVertices":{n:sum(x>0 for x in hits) for n,hits in counts.items()},
                    "originalMinInteriorVertices":min(counts["original"]),
                    "originalClampSweepLowerBoundM":rn(old_clear),
                    "declaredBearingToStockMeshMismatchM":rn(abs(bearing_old_x-
                        m["bearing_blocks"]["connection_anchors"]["outer_bearing"][0])),
                    "stockShaftMissingCandidateBearingCenterM":rn(stock_lo-bearing_x)},
        "lods":lods,
        "candidate":{
            "state":"HOLD until generated visuals + on-map seating + actual hydraulic/gear/Android gates",
            "axialRoomM":rn(gaps[0][0]),"nearestFixture":gaps[0][1],
            "outsidePier":new,"innerSeat":inner_seat,"wallPortBoxes":port,
            "relocateWoodpile":moved_pile,"minOutboardWheelShiftIfWoodpileKeptM":rn(max(0.,c[0]+x1-pile["min"][0]+MARGIN)),
            "boreClearRadiusM":BEARING_CLEAR_RADIUS,"housingReservesNotColliders":casing,
            "bearingCenters": [xyz([bearing_x,y,z]),xyz([bearing_inner_x,y,z])],
            "shaft":{"start":xyz([shaft_lo,y,z]),"end":xyz([stock_hi,y,z]),
                     "radiusM":SHAFT_RADIUS,"lengthM":rn(stock_hi-shaft_lo),
                     "extendOutboardM":rn(stock_lo-shaft_lo),"stockLengthM":rn(stock_hi-stock_lo)},
            "realGroundSeatChecked":False,
        },
    }
    if bench:
        report["privateBench"] = {
            "original":before,"candidate":new,"falsePositiveLip":lip,"originalWall":wall,
            "originalWoodpile":pile,"relocatedWoodpile":moved_pile,
            "wheelPoints":wheel.vertices().ravel().tolist(),
            "wheelIndices":np.concatenate([ids+sum(len(g[2]) for g in wheel.geometry[:j])
                                            for j,(_,_,_,ids) in enumerate(wheel.geometry)]).tolist(),
        }
    return report


def run():
    cli=ArgumentParser(description=__doc__)
    cli.add_argument("archive",type=Path)
    cli.add_argument("--bench",action="store_true")
    opt=cli.parse_args()
    require(digest(opt.archive.read_bytes())==EXPECTED,"not the pinned V01-B archive")
    with ZipFile(opt.archive) as src:
        require(src.testzip() is None,"archive CRC")
        require(digest(Member(src,"LICENSE_AND_PROVENANCE.md").read_bytes())==LICENSE,
                "source declaration changed")
        result = [scan(src,folder,asset,opt.bench) for folder,asset in SAMPLES]
    print(json.dumps({
        "schema":"windstars.forge.rustic-wheel-clearance/1","units":"m; local XYZ; +X shaft",
        "sourceSha256":EXPECTED,"licenseDeclarationSha256":LICENSE,"proposedMarginM":MARGIN,
        "variants":result,"status":"wheel clearance / port proposal only","admission":"HOLD",
        "hydraulic":"NOT RUN","onMapSeatAndLOD":"NOT RUN","android":"NOT RUN",
    },indent=2,allow_nan=False))

if __name__=="__main__":
    run()
