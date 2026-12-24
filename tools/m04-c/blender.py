"""Build or verify a single lot in an isolated Blender 5.3 background process.

Run author.mjs first. Keep all native and exported data in .m04c-local.
A revision directory is write-once. Never save over an edited project.
"""
import hashlib
import json
import math
import os
from pathlib import Path
import re
import struct
import sys

import bpy
from mathutils import Matrix, Vector


def digest(data):
    return hashlib.sha256(data).hexdigest()


assert bpy.app.background, "Run with --background --factory-startup --disable-autoexec -t 1"
tag, lot, rev, op = sys.argv[sys.argv.index("--") + 1:]
assert op in ("bake", "verify")
assert all(re.fullmatch("[a-z0-9][a-z0-9-]{0,27}", key) for key in (tag, lot, rev))
repo = Path(__file__).resolve().parents[2]
base = (repo / ".m04c-local" / tag / lot).resolve()
dest = (base / rev).resolve()
assert dest.parent == base and base.is_relative_to(repo / ".m04c-local")
guide = json.loads((base / "guide.json").read_bytes())
assert guide["schema"] == "windstars.m04-c.blender/1" and guide["id"] == lot
assert guide["lane"] == "M04-C" and guide["admission"] == "HOLD"
assert guide["screen"]["status"] == "PASS_STATIC"
project = dest / (lot + ".blend")
basis = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
yup = basis.inverted()


def mx(a):
    return basis @ Matrix([a[i:i+4] for i in range(0, 16, 4)]).transposed() @ yup


def xyz(a):
    return (a[0], -a[2], a[1])


def matrix_error(a, b):
    return max(abs(x-y) for u, v in zip(a, b) for x, y in zip(u, v))


def embedded_images():
    src = (Path(os.getenv("M04C_INPUTS", repo.parent / "inputs")) /
           "field-habitat-v1" / "web").resolve()
    path = (src / guide["input"]).resolve()
    assert path.is_relative_to(src / "v01f") and path.suffix == ".glb"
    data = path.read_bytes()
    assert data[:4] == b"glTF" and digest(data) == guide["sourceSHA"]
    n = struct.unpack_from("<I", data, 12)[0]
    doc = json.loads(data[20:20+n])
    binary = memoryview(data)[28+n:]
    maps = {m["map"] for m in guide["materials"] if m["map"]}
    used = {}
    for item in doc["images"]:
        view = doc["bufferViews"][item["bufferView"]]
        start = view.get("byteOffset", 0)
        raw = bytes(binary[start:start+view["byteLength"]])
        pin = digest(raw)
        if pin not in maps:
            continue
        assert item["mimeType"] == "image/png" and raw.startswith(b"\x89PNG")
        w, h = struct.unpack_from(">II", raw, 16)
        image = bpy.data.images.new(item["name"], width=w, height=h)
        image.filepath_raw = "//" + pin[:16] + ".png"
        image.source = "FILE"
        image.pack(data=raw, data_len=len(raw))
        assert tuple(image.size) == (w, h) and digest(image.packed_file.data) == pin
        used[pin] = image
    assert maps == set(used)
    return used


def material(spec, images):
    mat = bpy.data.materials.new(spec["name"])
    if mat.node_tree is None:
        mat.use_nodes = True
    mat.use_backface_culling = not spec["doubleSided"]
    mat.diffuse_color = (*spec["rgb"], 1)
    mat["sourceOpacity"] = spec["alpha"]
    mat["sourceOpaque"] = spec["opaque"]
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    pbr = nodes.get("Principled BSDF")
    pbr.inputs["Base Color"].default_value = (*spec["rgb"], 1)
    pbr.inputs["Metallic"].default_value = spec["metallic"]
    pbr.inputs["Roughness"].default_value = spec["roughness"]
    if not spec["opaque"]:
        pbr.inputs["Alpha"].default_value = spec["alpha"]
    if spec["map"]:
        img = nodes.new("ShaderNodeTexImage")
        img.location = (-850, 250)
        img.image = images[spec["map"]]
        color = img.outputs["Color"]
        if spec["rgb"] != [1, 1, 1]:
            tint = nodes.new("ShaderNodeMix")
            tint.data_type = "RGBA"
            tint.location = (-480, 250)
            tint.blend_type = "MULTIPLY"
            tint.inputs[0].default_value = 1
            next(i for i in tint.inputs if i.identifier == "B_Color").default_value = (*spec["rgb"], 1)
            links.new(color, next(i for i in tint.inputs if i.identifier == "A_Color"))
            color = next(s for s in tint.outputs if s.type == "RGBA")
        links.new(color, pbr.inputs["Base Color"])
    if spec["vertex"]:
        attr = nodes.new("ShaderNodeVertexColor")
        attr.location = (-450, 170)
        attr.layer_name = "Pigment"
        links.new(attr.outputs["Color"], pbr.inputs["Base Color"])
    return mat


def part_mesh(obj, part, tint, mat):
    start = part["first"]
    indices = obj["indices"][start:start+part["count"]]
    assert len(indices) == part["count"] and len(indices) % 3 == 0
    ids = list(dict.fromkeys(indices))
    remap = {old: i for i, old in enumerate(ids)}
    faces = [tuple(remap[k] for k in indices[i:i+3]) for i in range(0, len(indices), 3)]
    mesh = bpy.data.meshes.new(part["label"])
    mesh.from_pydata([xyz(obj["pos"][k]) for k in ids], [], faces)
    mesh.update()
    assert not mesh.validate() and len(mesh.polygons) == len(faces)
    mesh.materials.append(mat)
    if obj["uv"]:
        uv = mesh.uv_layers.new(name="UVMap")
        for loop in mesh.loops:
            u, v = obj["uv"][ids[loop.vertex_index]]
            uv.data[loop.index].uv = (u, 1-v)
    if obj["color"]:
        attr = mesh.color_attributes.new(name="Pigment", type="FLOAT_COLOR", domain="POINT")
        for i, k in enumerate(ids):
            rgb = obj["color"][k]
            attr.data[i].color = (*(c*t for c, t in zip(rgb, tint)), 1)
    if obj["normals"]:
        mesh.polygons.foreach_set("use_smooth", [True] * len(faces))
        mesh.normals_split_custom_set_from_vertices([xyz(obj["normals"][k]) for k in ids])
    return mesh


def create():
    dest.mkdir(exist_ok=False)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    scene = bpy.context.scene
    scene.name = lot + " | M04-C | HOLD"
    scene.unit_settings.system = "METRIC"
    scene.render.threads_mode = "FIXED"
    scene.render.threads = 1
    layers = {}
    for band in ("Base", "Near", "Mid"):
        coll = bpy.data.collections.new(band)
        scene.collection.children.link(coll)
        layers[band] = coll
    root = bpy.data.objects.new("M04C_" + lot, None)
    layers["Base"].objects.link(root)
    root.empty_display_size = 0.42
    root["lane"] = guide["lane"]
    root["sourceAsset"] = guide["recipe"]["asset"]
    root["sourceSHA256"] = guide["sourceSHA"]
    root["recipeSHA256"] = guide["settingsSHA"]
    root["worldMatrixYUp"] = guide["matrix"]
    root["archiveRoot"] = str(guide["archive"].get("archiveRootId", "unmatched"))
    root["admission"] = guide["admission"]
    root["collision"] = guide["contact"]
    hinge = None
    if guide["door"]:
        hinge = bpy.data.objects.new(guide["door"]["name"], None)
        hinge.empty_display_size = 0.18
        layers["Base"].objects.link(hinge)
        hinge.parent = root
        hinge.matrix_local = mx(guide["door"]["matrix"])
        hinge["sourceAngleDeg"] = guide["door"]["angle"]
    images = embedded_images()
    materials = [material(m, images) for m in guide["materials"]]
    rows = json.loads((base / "geometry.json").read_bytes())
    assert len(rows) == guide["meshCount"]
    for row_id, row in enumerate(rows):
        mat = materials[row["material"]]
        assert sum(part["count"] for part in row["parts"]) == len(row["indices"])
        for part_id, part in enumerate(row["parts"]):
            shared = {}
            label = part["label"]
            if row["band"] == "Base" and not row["onDoor"]:
                label = "Base/" + mat.name
            for j, item in enumerate(row["instances"]):
                tint = tuple(item["tint"])
                if tint not in shared:
                    shared[tint] = part_mesh(row, part, tint, mat)
                obj = bpy.data.objects.new(label, shared[tint])
                obj["section"] = part["label"]
                obj["band"] = row["band"]
                obj["sourceRow"] = row_id
                obj["sourceSpan"] = part_id
                obj["ordinal"] = j
                layers[row["band"]].objects.link(obj)
                obj.parent = hinge if row["onDoor"] else root
                obj.matrix_local = mx(item["matrix"])
    bpy.context.view_layer.update()
    # Keep root and hinge empties in local-space GLBs, not duplicate collision geometry.
    for suffix, bands in (("near", {"Base", "Near"}), ("mid", {"Base", "Mid"}),
                          ("trim", {"Near"})):
        bpy.ops.object.select_all(action="DESELECT")
        for obj in scene.objects:
            if obj.type == "EMPTY" or obj["band"] in bands:
                obj.select_set(True)
        result = bpy.ops.export_scene.gltf(
            filepath=str(dest / (lot + "-" + suffix + ".glb")), export_format="GLB",
            check_existing=False, use_selection=True, export_yup=True, export_apply=False,
            export_texcoords=True, export_normals=True, export_animations=False,
            export_skins=False, export_cameras=False, export_lights=False, export_extras=True,
            export_vertex_color="MATERIAL", export_all_vertex_colors=True,
            export_materials="EXPORT", export_image_format="AUTO")
        assert result == {"FINISHED"}
    bpy.ops.object.select_all(action="DESELECT")
    root.matrix_world = mx(guide["matrix"])
    root.select_set(True)
    bpy.context.view_layer.objects.active = root
    layers["Mid"].hide_viewport = True
    layers["Mid"].hide_render = True
    bpy.context.view_layer.update()
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type != "VIEW_3D":
                continue
            space = area.spaces.active
            view = space.region_3d
            view.view_location = root.matrix_world @ Vector((0, 0, 2.35))
            view.view_distance = 10.2
            aim = root.matrix_world.to_3x3() @ Vector((0.52, -1, 0.35))
            view.view_rotation = (-aim).to_track_quat("-Z", "Y")
            space.overlay.show_floor = False
            space.overlay.show_extras = False
            space.shading.color_type = "MATERIAL"
    assert bpy.ops.wm.save_as_mainfile(filepath=str(project), compress=True,
                                       check_existing=False, relative_remap=False) == {"FINISHED"}


def verify():
    assert project.is_file()
    bpy.ops.wm.open_mainfile(filepath=str(project), load_ui=False)
    scene = bpy.context.scene
    root = scene.objects["M04C_" + lot]
    delta = matrix_error(root.matrix_world, mx(guide["matrix"]))
    assert delta < 2e-5 and root["sourceSHA256"] == guide["sourceSHA"]
    hinge_error = local_error = None
    if guide["door"]:
        hinge = scene.objects[guide["door"]["name"]]
        parent_space = mx(guide["door"]["matrix"])
        hinge_error = matrix_error(hinge.matrix_basis, parent_space)
        local_error = matrix_error(hinge.matrix_local, parent_space)
        assert local_error < 4e-5, (hinge_error, local_error)
        assert hinge_error < 2e-6 and hinge.parent == root and len(hinge.children) >= 3, (hinge_error, len(hinge.children))
    packed = sorted(digest(i.packed_file.data) for i in bpy.data.images if i.packed_file)
    assert packed == sorted(m["map"] for m in guide["materials"] if m["map"])
    assert not any(o.type in {"LIGHT", "CAMERA"} or o.rigid_body for o in scene.objects)
    assert bpy.data.collections["Mid"].hide_viewport and bpy.data.collections["Mid"].hide_render
    stats = {}
    for band in ("Base", "Near", "Mid"):
        group = [o for o in bpy.data.collections[band].objects if o.type == "MESH"]
        assert all(o.parent is not None and o.data.materials[0] for o in group)
        unique = len({o.data for o in group})
        stats[band] = dict(meshObjects=len(group), dataBlocks=unique,
                           linkedCopies=len(group)-unique,
                           triangles=sum(len(o.data.polygons) for o in group))
    for level, band in (("near", "Near"), ("mid", "Mid")):
        assert stats["Base"]["triangles"] + stats[band]["triangles"] == guide["metrics"][level]["triangles"]
        assert stats[band]["linkedCopies"] > 0
    assert stats["Base"]["triangles"] == guide["metrics"]["far"]["triangles"]
    assert len(bpy.data.materials) == len(guide["materials"])
    receipt = dict(blender=bpy.app.version_string, meshGroups=stats, id=lot,
                   version=list(bpy.data.version), reopened=True, maxWorldError=delta,
                   hingeBasisError=hinge_error, hingeLocalError=local_error, packedPNGs=len(packed), materialCount=len(bpy.data.materials),
                   lights=0, physics=0, models={})
    for path in [project] + sorted(dest.glob(lot + "-*.glb")):
        receipt["models"][path.name] = dict(sha256=digest(path.read_bytes()), bytes=path.stat().st_size)
    assert len(receipt["models"]) == 4
    with (dest / "reopened.json").open("x", encoding="utf-8") as f:
        json.dump(receipt, f, indent=2)
    print("M04-C verified:", receipt)


if op == "bake":
    create()
else:
    verify()
