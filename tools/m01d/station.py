"""Private inputs -> deterministic, in-memory GLB overlay for the station bench."""
from base64 import b64encode
from dataclasses import replace
import json
import math
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

from stage import stage, rig_params, sha, PACKAGE, generate


def replace_toe_posts(stat, p):
    """Replace the supplier's isolated toe posts with real outside braces.

    Each pair uses the existing material, beam and sleeper geometry. Never
    shorten the vehicle or move an iron collider independently of its mesh.
    """
    from windstars_machinery.mesh_ops import MeshCollector, add_oriented_box
    import numpy as np

    def extent(vertices):
        return vertices.min(0), vertices.max(0)

    iron = stat.buckets["cast_iron"]
    sleeper = min(stat.buckets["creosote_timber"].positions, key=lambda a: a[:,2].mean())
    foot_lo, foot_hi = extent(sleeper)
    (beam,) = stat.buckets["safety_red"].positions
    beam_lo, beam_hi = extent(beam)
    y0, z0 = float(foot_hi[1]), float((foot_lo[2]+foot_hi[2])/2)
    y1, z1 = float((beam_hi[1]+beam_lo[1])/2), float((beam_lo[2]+beam_hi[2])/2)
    dy, dz = y1-y0, z1-z0
    expected = p.rail_spec
    outside = expected.cart_width_m/2+.030+.040
    if (min(float(foot_hi[0]),float(beam_hi[0])) < outside+.04 or
            max(float(foot_lo[0]),float(beam_lo[0])) > -outside-.04 or dy<=0 or dz<=0):
        raise ValueError("M01D_BRACE_NO_LANDING")
    changed = set()
    for i, old in enumerate(iron.positions):
        lo, hi = extent(old)
        if not lo[2] <= z0 <= hi[2]:
            continue
        side = 1 if lo[0]>0 else -1
        if (side in changed or len(old)!=24 or
                abs((lo[0]+hi[0])/2-side*expected.gauge_m/2)>2e-6):
            raise ValueError("M01D_UNEXPECTED_TOE_POST")
        changed.add(side)
        brace = MeshCollector()
        add_oriented_box(brace, (side*outside, (y0+y1)/2, (z0+z1)/2),
                         (.08, math.hypot(dy,dz), .08), (math.atan2(dz,dy),0,0),"cast_iron")
        part = brace.buckets["cast_iron"]
        if not np.array_equal(iron.indices[i]-iron.indices[i].min(), part.indices[0]):
            raise ValueError("M01D_UNEXPECTED_POST_INDICES")
        for attr in ("positions","normals","uvs"):
            getattr(iron,attr)[i] = getattr(part,attr)[0]
    if changed!={-1,1}:
        raise ValueError("M01D_MISSING_TOE_POSTS")


def build(p, lod):
    from windstars_machinery.signals_builder import build_priority1_asset
    from windstars_machinery.mesh_ops import MeshCollector, add_box
    stat, children, meta = build_priority1_asset(p, lod)
    if p.asset_type == "switch_control_lever":
        # Existing anchor IDs; a real point on the grip arc, not behind the stock.
        _, _, pivot, _, motion = children[0]
        r = p.config["lever_height_m"]-.06
        for pin, endpoint in zip(meta["sensors"], ("straight_rad","diverging_rad")):
            a = motion[endpoint]
            pin["pos"] = [-r*math.sin(a), pivot[1]+r*math.cos(a), pivot[2]]
        meta["interaction_anchors"][0].update(
            pos=meta["sensors"][0]["pos"], part="control_lever", local_pos=[0,r,0])
    if p.asset_type == "turnout_position_indicator":
        name, mc, pivot, rot, motion = children[0]
        # The stock square collider trips both sensors at every angle. Copy the
        # two independent, existing coloured plate solids from the visual mesh.
        h = p.config["post_height_m"]
        if lod == -1:
            visible = build_priority1_asset(p, 0)[1][0][1]
            vane = MeshCollector()
            for colour in ("safety_yellow", "safety_green"):
                (vertices,) = visible.buckets[colour].positions
                add_box(vane, vertices.min(0), vertices.max(0), "collision_proxy")
            add_box(vane,(-.06,0,-.06),(.06,.08,.06),"collision_proxy")
            children[0] = (name, vane, pivot, rot, motion)
            add_box(stat,(-.04,h*.65,-.04),(.04,pivot[1],.04),"collision_proxy")
        else:
            add_box(stat,(-.04,h*.70+.06,-.04),(.04,pivot[1],.04),"cast_iron")
        for sensor in meta["sensors"]:
            sensor["target_collider"] = "yellow_plate"
    if lod == -1 and p.asset_type == "track_occupancy_indicator":
        name, _, pivot, rotation, motion = children[0]
        # The stock proxy only covers half of the red banner; derive both
        # independent target and rod extents from their actual LOD0 solids.
        visible = build_priority1_asset(p, 0)[1][0][1]
        flag = MeshCollector()
        for material in ("safety_red", "rail_steel"):
            (vertices,) = visible.buckets[material].positions
            add_box(flag, vertices.min(0), vertices.max(0), "collision_proxy")
        children[0] = (name, flag, pivot, rotation, motion)
    if p.asset_type == "buffer_stop" and lod != -1:
        replace_toe_posts(stat, p)
    if lod == -1 and p.asset_type == "buffer_stop":
        from windstars_machinery.rail_profile import add_rail_collision_segments
        # The original static proxy was a flat slab. Retain physical sleepers,
        # both rails and the beam. The browser adds iron heads from LOD0.
        stat = MeshCollector()
        visible = build_priority1_asset(p, 0)[0]
        for slab in visible.buckets["creosote_timber"].positions:
            add_box(stat, slab.min(0), slab.max(0), "collision_proxy")
        r = p.rail_spec
        for side in [-.5, .5]:
            x = side*r.gauge_m
            add_rail_collision_segments(stat, [(x,0.),(x,p.config["buffer_length_m"])],
                                        .12,r.rail_height_m,r.rail_head_width_m)
        for part in ("safety_red", "safety_white"):
            (beam,) = visible.buckets[part].positions
            add_box(stat, beam.min(0), beam.max(0), "collision_proxy")
    return stat, children, meta


def bundle(root, temp):
    from windstars_machinery.base_builder import export_machinery_asset
    from windstars_machinery.params import parse_machinery_params
    from windstars_machinery.dock_gate import decode

    payload = {"archive":PACKAGE,"fixtures":{},"media":{}}
    def read(tag, p, col, include_media):
        by_node, nodes = decode(col, p)
        anchor = json.loads(col.with_name(p.asset_id+"_anchors.json").read_text())
        parts = {}
        for name, shapes in by_node.items():
            key = name if name != p.asset_id+"_col" else "fixed"
            parts[key] = [
                {"center":c.tolist(), "half":h.tolist(), "axes":axes.tolist()} for c,h,axes in shapes
            ]
        payload["fixtures"][tag] = {"id":p.asset_id, "parts":parts,
            "colSha256":sha(col.read_bytes()),"meta":anchor,
            "rotation":{n:node.get("rotation",[0,0,0,1]) for n,node in nodes.items()}}
        if include_media:
            lod0 = col.with_name(p.asset_id+"_lod0.glb")
            payload["media"][tag+"/model.glb"] = b64encode(lod0.read_bytes()).decode()
            payload["fixtures"][tag]["visualSha256"] = sha(lod0.read_bytes())
    for sample in ("switch_control_lever","turnout_position_indicator"):
        raw = json.loads((root/"presets"/(sample+".json")).read_text())
        original = parse_machinery_params(raw)
        col = next((root/"dist"/sample).glob("*_col.glb"))
        read("asDelivered_"+sample,original,col,False)
    for kind in ("semaphore_signal","switch_control_lever","turnout_position_indicator",
                 "track_occupancy_indicator","buffer_stop"):
        raw = {"asset_type":kind}
        if kind == "track_occupancy_indicator":
            raw["occupied"] = True
        p = rig_params(raw)
        if kind == "buffer_stop":
            original = generate(p, temp)
            read("stock_b2_pitch_stop", p, original, True)
            version = "m01d_station_v3_"
        else:
            version = "m01d_station_v2_"
        p = replace(p, asset_id=p.asset_id.replace("m01d_v1_", version))
        out = export_machinery_asset(p,temp/kind,temp/"textures",lambda lod:build(p,lod))
        read(kind,p,Path(out["lods"]["col"]["file"]),True)
    for png in (temp/"textures").glob("*.png"):
        payload["media"]["textures/"+png.name] = b64encode(png.read_bytes()).decode()
    return payload


if __name__ == "__main__":
    with TemporaryDirectory() as d:
        base = Path(d)
        print(json.dumps(bundle(stage(sys.argv[1],base),base/"export"),allow_nan=False))
