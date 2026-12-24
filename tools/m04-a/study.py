"""Run in a private isolated directory with Blender 4.3+ in background mode.
A linked editing study, never a screenshot, runtime game scene, export or pack.
"""
import hashlib
import json
import math
from pathlib import Path
import sys

import bpy
from mathutils import Matrix

src, dest, receipt = (Path(x).resolve() for x in sys.argv[sys.argv.index("--")+1:])
if not src.name.endswith(".private.json") or dest.suffix != ".blend" or dest.exists() or receipt.exists():
    raise ValueError("Expected local .private.json, new .blend and new receipt paths")
payload = json.loads(src.read_text())
if not payload["localOnly"] or payload["lane"] != "M04-A" or payload["layer"] != "L0":
    raise ValueError("Unexpected private study")
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.name = "L0 · 风语草原"
sc.unit_settings.system = "METRIC"
sc.unit_settings.scale_length = 1.0
sc.render.resolution_x, sc.render.resolution_y = 1280, 720
sc.render.resolution_percentage = 100
sc["readme"] = "Linked CC0/native parts. Local geometric study only. Gameplay, collisions and material programs stay in R8."
for k in ("lane", "world", "layer", "planSHA256"):
    sc[k] = payload[k]
sc["world_build"] = payload["build"]["sha256"]
C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
Ci = C.inverted()
collections = {}
materials = {}


def collection(name):
    if name not in collections:
        bucket = bpy.data.collections.new(name)
        sc.collection.children.link(bucket)
        collections[name] = bucket
    return collections[name]


def matrix(values):
    return Matrix([[values[4*c+r] for c in range(4)] for r in range(4)])


def swatch(name):
    if name in materials:
        return materials[name]
    m = bpy.data.materials.new("M04 local " + name)
    m.use_nodes = True
    nodes, links = m.node_tree.nodes, m.node_tree.links
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = .91
    shader.location = (170, 110)
    nodes.get("Material Output").location = (540, 110)
    rgb = nodes.new("ShaderNodeVertexColor")
    rgb.layer_name, rgb.location = "Map", (-620, 320)
    mask = nodes.new("ShaderNodeAttribute")
    mask.attribute_name, mask.location = "Tint", (-620, 70)
    obj = nodes.new("ShaderNodeObjectInfo")
    obj.location = (-620, -200)
    mix = nodes.new("ShaderNodeMixRGB")
    mix.blend_type, mix.location = "MULTIPLY", (-190, 90)
    links.new(mask.outputs["Fac"], mix.inputs[0])
    links.new(rgb.outputs["Color"], mix.inputs[1])
    links.new(obj.outputs["Color"], mix.inputs[2])
    links.new(mix.outputs[0], shader.inputs["Base Color"])
    materials[name] = m
    return m


weights = []
for source in payload["meshes"]:
    mesh = bpy.data.meshes.new(source["name"])
    indices = source["faces"]
    pts = [(x, -z, y) for x,y,z in source["xyz"]]
    mesh.from_pydata(pts, [], [indices[i:i+3] for i in range(0, len(indices), 3)])
    mesh.materials.append(swatch(source["material"]))
    mesh.color_attributes.new(name="Map", type="FLOAT_COLOR", domain="POINT")
    mesh.attributes.new("Tint", "FLOAT", "POINT")
    mesh.attributes["Tint"].data.foreach_set("value", source["mask"])
    mesh.color_attributes["Map"].data.foreach_set("color", [v for c in source["rgb"] for v in (*c, 1)])
    mesh.update()
    weights.append(mesh)

anchors = 0
plants = 0
for group in payload["groups"]:
    visual = group["collision"] == "visual only"
    bucket = collection(group["site"] + (" · 植被" if visual else " · 原地表"))
    node = bpy.data.objects.new(group["id"], None)
    node.empty_display_type = "PLAIN_AXES"
    node.empty_display_size = .07 if visual else .34
    bucket.objects.link(node)
    node.rotation_mode = "QUATERNION"
    node.matrix_world = C @ matrix(group["matrix"]) @ Ci
    for k in ("site", "role", "tile", "collision", "through"):
        node[k] = group[k]
    for i, part in enumerate(group["parts"]):
        obj = bpy.data.objects.new(group["id"] + ".part." + str(i), weights[part["mesh"]])
        bucket.objects.link(obj)
        obj.parent = node
        obj.color = tuple(part["tint"]) + (1.0,)
    anchors += int(not visual)
    plants += int(visual)

for pose in payload["cameras"]:
    data = bpy.data.cameras.new(pose["name"])
    data.sensor_fit = "VERTICAL"
    data.lens = data.sensor_height * .5 / math.tan(math.radians(pose["fov"])*.5)
    data.clip_start, data.clip_end = .07, 950
    cam = bpy.data.objects.new(pose["name"], data)
    collection("测量机位").objects.link(cam)
    cam.rotation_mode = "QUATERNION"
    cam.matrix_world = C @ matrix(pose["world"])
    cam.data.display_size = .32
    if sc.camera is None:
        sc.camera = cam

for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == "VIEW_3D":
            view = area.spaces.active
            view.region_3d.view_location = (-39, -123, 17)
            view.region_3d.view_distance = 43
            view.shading.color_type = "VERTEX"
            view.overlay.show_extras = False
bpy.context.view_layer.update()
bpy.ops.wm.save_as_mainfile(filepath=str(dest), compress=True, check_existing=True)
bpy.ops.wm.open_mainfile(filepath=str(dest), load_ui=False)
sc = bpy.context.scene
if sc["planSHA256"] != payload["planSHA256"]:
    raise RuntimeError("Changed plan identity")
bpy.context.view_layer.update()
worst = 0
linked = {}
instances = 0
tris = 0


def compare(expected, live):
    return max(abs(live[i][j]-expected[i][j]) for i in range(4) for j in range(4))


for group in payload["groups"]:
    node = bpy.data.objects[group["id"]]
    expected = matrix(group["matrix"])
    worst = max(worst, compare(expected, Ci @ node.matrix_world @ C))
    for i, part in enumerate(group["parts"]):
        obj = bpy.data.objects[group["id"] + ".part." + str(i)]
        worst = max(worst, compare(expected, Ci @ obj.matrix_world @ C))
        index = part["mesh"]
        if index in linked and linked[index] != obj.data:
            raise RuntimeError("Lost linked data")
        linked[index] = obj.data
        if len(obj.data.polygons)*3 != len(payload["meshes"][index]["faces"]):
            raise RuntimeError("Topology changed")
        instances += 1
        tris += len(obj.data.polygons)
for pose in payload["cameras"]:
    cam = bpy.data.objects[pose["name"]]
    worst = max(worst, compare(matrix(pose["world"]), Ci @ cam.matrix_world))
    if abs(math.degrees(cam.data.angle_y)-pose["fov"]) > .0001:
        raise RuntimeError("Camera FOV shifted")
if worst > .0001 or len(linked) != len(payload["meshes"]):
    raise RuntimeError("Failed transform round trip")
result = dict(world=payload["world"], lane=payload["lane"], layer=payload["layer"], build=payload["build"],
              planSHA256=payload["planSHA256"], test="Blender background save / reopen / inverse world matrix",
              status="PASS_LOCAL_EDITABLE_ASSEMBLY", blender=bpy.app.version_string, plants=plants,
              anchorsIncludingTerrain=anchors, cameras=len(payload["cameras"]), primitives=instances,
              uniqueMeshData=len(linked), materials=len(bpy.data.materials), selectedTriangles=tris,
              maxMatrixError=worst, coordinates="metres (x,y,z) -> (x,-z,y)", source=payload["sources"],
              localSHA256=hashlib.sha256(dest.read_bytes()).hexdigest(), localBytes=dest.stat().st_size,
              scope="Private linked study only. Swatches use source maps, vertex colours and tints. No live shaders, render or game content export.")
with receipt.open("x") as f:
    json.dump(result, f, indent=2)
    f.write("\n")
print(result["status"], plants, "placements,", instances, "parts,", len(linked), "mesh datablocks")
