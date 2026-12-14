"""CLI regression for the private M01-B3 RailMachinery.zip. Emits no private paths."""
import argparse
import json
from pathlib import Path
import struct
from tempfile import TemporaryDirectory
from unittest.mock import patch

import numpy as np

from stage import PACKAGE, generate, rig_params, sha, stage


def mutated(path, out, *, edit=None, move=None):
    """Change actual GLB scene / indexed vertices. Not a config-only negative."""
    raw = path.read_bytes()
    n, = struct.unpack_from("<I", raw, 12)
    doc = json.loads(raw[20:20+n])
    bin_data = bytearray(raw[28+n:])
    if edit:
        edit(doc)
    if move:
        child, i, fn = move
        node = next(x for x in doc["nodes"] if x["name"] == child) if child else doc["nodes"][-1]
        prim = doc["meshes"][node["mesh"]]["primitives"][0]
        acc = doc["accessors"][prim["attributes"]["POSITION"]]
        offset = doc["bufferViews"][acc["bufferView"]]["byteOffset"]
        v = np.frombuffer(bin_data, "<f4", count=acc["count"]*3, offset=offset).reshape(-1,24,3)
        v[i] = fn(v[i].copy())
        for key, op in (("min",np.min),("max",np.max)):
            acc[key] = op(v.reshape(-1,3), axis=0).tolist()
    data = json.dumps(doc, separators=(",",":")).encode()
    data += b" "*(-len(data)%4)
    out.write_bytes(struct.pack("<4sIII4s", b"glTF", 2, 28+len(data)+len(bin_data),
                                len(data), b"JSON") + data + struct.pack("<I4s",len(bin_data),b"BIN\0") + bin_data)
    return out


def check(test, msg):
    if not test:
        raise AssertionError(msg)


def receipt(zip_path, tmp):
    root = stage(zip_path, tmp)
    # Exactly the supplier-facing entry points from tests/test_machinery.py.
    from windstars_machinery import params, verifier
    lift = verifier.verify_lift_docking
    table = verifier.verify_turntable_sweep
    def original(name):
        raw = json.loads((root/"presets"/(name+".json")).read_text())
        return next((root/"dist"/name).glob("*_col.glb")), params.parse_machinery_params(raw)
    lower, p = original("minecart_lift_platform_lower")
    impostor, claimed = original("host_contract_override_lift")
    bridge, q = original("railway_turntable_4way")
    rows, faults = {}, []

    def record(label, method, path, spec, expected, count, gap, sweep=None):
        result = method(path, spec)
        paths = result.pop("paths")
        check(result["pass"] == (not expected) and result["errors"] == expected, (label,result))
        check(len(paths)==count and
              len({(r["angleDeg"], r["levelM"], r["side"], r["end"]) for r in paths})==count,
              f"{label}: missing paths")
        check(all(abs(row["gapM"]-gap) < 2e-6 and abs(row["dyM"])<2e-6
                  and abs(row["dxM"])<2e-6 for row in paths), f"{label}: wrong port edge")
        if sweep is not None:
            check(abs(result["min_360_sweep_clearance_m"]-sweep)<2e-6, label)
        check(result["entry"]=="HOLD", label)
        rows[label] = {**result, "source":spec.rail_spec.spec_source,
                       "colSha256":sha(path.read_bytes()), "id":spec.asset_id,
                       "pathsN":count, "minGapM":min(x["gapM"] for x in paths),
                       "maxHeightMismatchM":max(abs(x["dyM"]) for x in paths),
                       "maxLateralMismatchM":max(abs(x["dxM"]) for x in paths)}

    record("trialLift", lift, lower, p, [], 8, .006)
    record("falseHostOverride", lift, impostor, claimed, ["UNVERIFIED_HOST_CLAIM"], 8, .006)
    table_errors = ["GAP_OR_OVERLAP", "ROTARY_SWEEP"]
    record("trialTurntable", table, bridge, q, table_errors, 16, .09845507, .00421836)
    local = tmp/"candidate"
    for level in (0.,3.6):
        h = rig_params(dict(asset_type=p.asset_type, initial_elevation_m=level,
                            lift_height_m=3.6, platform_length_m=4., platform_width_m=1.60))
        name = "rigLiftUpper" if level else "rigLiftLower"
        record(name,lift,generate(h,local),h,[],8,.006)
        check(rows[name]["chock_above_flange_bottom_m"] > .06, "wheel chocks are not clear")
    for angle in (0.,30.):
        r = rig_params(dict(asset_type=q.asset_type, bridge_length_m=4., initial_angle_deg=angle,
                            port_angles_deg=[angle+x for x in [0,90,180,270]]))
        record("rigRotated" if angle else "rigTurntable", table,generate(r,local),r,
               table_errors,16,.09029174,-.00658689)

    def negative(label, method, path, spec, expected):
        result = method(path,spec)
        check(result.get("pass") is False and result.get("entry")=="HOLD"
              and expected in result["errors"], (label, result))
        faults.append({"case":label, "detected":result["errors"]})

    bad = tmp/"fault.glb"
    for name, method, source, spec in [("lift",lift,lower,p),("rotary",table,bridge,q)]:
        negative(name+"MissingFile", method, tmp/"nonexistent", spec, "INVALID_OR_ABSENT_COL")
        bad.write_bytes(b"")
        negative(name+"EmptyFile",method,bad,spec,"INVALID_OR_ABSENT_COL")
        for i,part in [(-1,"Fixed"),(0,"Moving"),(1,"ChockOrBolt")]:
            mutated(source,bad,edit=lambda doc:doc["nodes"][i].pop("mesh"))
            negative(name+"No"+part+"Collider",method,bad,spec,"MISSING_COLLIDER")
        mutated(source,bad,edit=lambda doc:doc["nodes"][-1]["children"].pop())
        negative(name+"Orphan",method,bad,spec,"BAD_TREE")
        for partial in [False,True]:
            boxes = verifier.load_col_boxes_by_node(source) if partial else {}
            if partial:
                boxes.pop(spec.asset_id+"_col")
            with patch.object(verifier,"load_col_boxes_by_node",return_value=boxes):
                negative(name+("NoFixedReadback" if partial else "EmptyReadback"),
                         method,source,spec,"EMPTY_OR_MISSING_COL")

    # Mutations use box indices only to inject faults; the gate identifies heads by geometry.
    def defect(label,part,i,fn,error,source=lower,spec=p,method=lift):
        mutated(source,bad,move=(part,i,fn))
        negative(label,method,bad,spec,error)
    def shift(dx=0,dy=0,dz=0):
        return lambda v:v+[dx,dy,dz]
    def trim(edge,delta):
        return lambda v:v+np.column_stack((np.zeros((len(v),2)),np.where(edge(v[:,2]),delta,0.)))
    defect("noSingleEntryHead",None,8,shift(dy=-.3),"MISSING_APPROACH_HEAD")
    defect("noUpperExitHead",None,18,shift(dy=-.3),"MISSING_APPROACH_HEAD")
    defect("entryUnderGauge",None,9,shift(dx=-.005),"GAUGE_ERROR")
    defect("singleExitRise",None,11,shift(dy=.004),"TOP_HEIGHT")
    defect("oneEdgeWideGap",None,12,trim(lambda z:z<1.2,.014),"GAP_OR_OVERLAP")
    defect("oneEdgeOverlap",None,12,trim(lambda z:z<1.2,-.012),"GAP_OR_OVERLAP")
    defect("stubEndsShort",None,12,trim(lambda z:z>1.5,-.04),"PORT_TRUNCATED")
    defect("noFixedSeat",None,7,shift(dy=-.04),"MISSING_FIXED_SUPPORT")
    defect("noMidBeam","lift_carriage",3,shift(dy=-.02),"MISSING_SUPPORT")
    defect("raisedPlate","lift_carriage",3,shift(dy=.06),"HIDDEN_SUPPORT_PLATE")
    defect("shortRail","lift_carriage",6,trim(lambda z:z<0,.04),"SHORT_OR_OFFSET_RAIL")
    defect("noMovingRail","lift_carriage",5,shift(dy=-.12),"MISSING_MOVING_HEAD")
    defect("rotaryMissing270Head",None,36,shift(dy=-.1),"MISSING_APPROACH_HEAD",bridge,q,table)
    defect("rotaryMissingBridgeRail","turntable_bridge",6,shift(dy=.1),
           "MISSING_MOVING_HEAD",bridge,q,table)
    mid = rig_params(dict(asset_type=p.asset_type, initial_elevation_m=1.2,
                          platform_length_m=4., platform_width_m=1.6))
    negative("midShaftDock",lift,generate(mid,local),mid,"BETWEEN_LANDINGS")
    negative("wrongAsset",lift,bridge,p,"NOT_BOUND_COL")
    return {"schema":"M01-D/v1","privateSourceSha256":PACKAGE,
            "basis":"offline measured box COL; no runtime authorization",
            "cases":rows, "negativeCount":len(faults), "negatives":faults,
            "runtime":{"load":"NOT RUN", "movingMechanisms":"NOT RUN",
                       "cartCrossing":"NOT RUN","android":"NOT RUN","admission":"HOLD"}}


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("zip",type=Path)
    args = parser.parse_args()
    with TemporaryDirectory() as work:
        print(json.dumps(receipt(args.zip,Path(work)),allow_nan=False,indent=2))
