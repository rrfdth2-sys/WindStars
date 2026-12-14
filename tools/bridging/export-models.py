"""Adapt the pinned CC0 Bridging.blend to mesh-only WindStars GLBs.

Usage: blender --background --factory-startup --disable-autoexec Bridging.blend --python-exit-code 1 --python export_bridging.py -- normalized-dir
Run only on an isolated copy of the verified Blender source.
"""
import bpy
import hashlib
import json
import sys
from pathlib import Path
from mathutils import Vector

out = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
out.mkdir(parents=True, exist_ok=True)
source = Path(bpy.data.filepath)
if hashlib.sha256(source.read_bytes()).hexdigest() != "65fc7cbc4ba54cf46312297f16a7349b82c07e914de582648914ab905f332376":
    raise RuntimeError("unexpected source blend")
# Uniform geometry scaling preserves UV aspect and tread proportions.
# Compass and obstacle envelopes are evaluated in the isolated game,
# never inferred solely from the visual asset's AABB.
scale = {"Bridge": .58, "Ladder": .25, "Pier": .48, "Stairs": .52, "WoodBridge": .58}
tint = {"Stone": (.72,.78,.85,1), "Wood": (.73,.69,.64,1), "Metal": (.65,.70,.78,1)}
roughness = {"Stone": .91, "Wood": .87, "Metal": .59}
metal = {"Stone": 0, "Wood": 0, "Metal": .34}
records=[]
for role in sorted(scale):
    obj=bpy.context.scene.objects.get(role)
    if not obj or obj.type != 'MESH' or len(obj.data.materials)!=1 or not obj.data.uv_layers.active or obj.modifiers:
        raise RuntimeError(f"{role}: unsupported input layout")
    mat_name=obj.data.materials[0].name
    if mat_name not in tint:
        raise RuntimeError(f"{role}: unreviewed material")
    v=[obj.matrix_world@v.co for v in obj.data.vertices]
    lo=[min(p[i] for p in v) for i in range(3)]; hi=[max(p[i] for p in v) for i in range(3)]
    pivot=Vector(((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2]))
    mesh=obj.data.copy()
    for vert, world in zip(mesh.vertices,v):
        vert.co=(world-pivot)*scale[role]
    mesh.update(); mesh.calc_loop_triangles()
    uv=[tuple(u.uv) for u in mesh.uv_layers.active.data]
    if not uv or not all(abs(x) < 32 for u in uv for x in u):
        raise RuntimeError(f"{role}: unexpected UV")
    im_path=(source.parent/f"{mat_name}.png").resolve()
    if not im_path.is_file() or im_path.parent != source.parent:
        raise RuntimeError(f"{role}: missing declared texture")
    m=bpy.data.materials.get(f"WindStars-{mat_name}")
    if m is None:
        m=bpy.data.materials.new(f"WindStars-{mat_name}")
        m.use_nodes=True
        tr=m.node_tree
        bsdf=tr.nodes.get("Principled BSDF")
        bsdf.inputs["Roughness"].default_value=roughness[mat_name]
        bsdf.inputs["Metallic"].default_value=metal[mat_name]
        # Use the independently baked alpha-preserving, color-managed
        # texture rather than an exporter-dependent Blender node factor.
        baked = out.parent/f"windstars-{mat_name.lower()}-baked.png"
        if not baked.is_file():
            raise RuntimeError(f"{role}: adapted texture missing")
        tex=tr.nodes.new('ShaderNodeTexImage')
        tex.image=bpy.data.images.load(str(baked),check_existing=True)
        tex.extension='REPEAT'
        tr.links.new(tex.outputs["Color"],bsdf.inputs["Base Color"])
    mesh.materials.clear(); mesh.materials.append(m)
    adapted=bpy.data.objects.new(f"bridging-{role.lower()}",mesh)
    bpy.context.collection.objects.link(adapted)
    bpy.ops.object.select_all(action="DESELECT")
    adapted.select_set(True); bpy.context.view_layer.objects.active=adapted
    file=out/f"{adapted.name}.glb"
    result=bpy.ops.export_scene.gltf(filepath=str(file),export_format='GLB',use_selection=True,
        export_cameras=False,export_lights=False,export_animations=False,export_extras=False,
        export_yup=True,export_apply=False,export_texcoords=True,export_materials='EXPORT')
    if 'FINISHED' not in result or not file.is_file():
        raise RuntimeError(f"{role}: export failed")
    records.append(dict(role=role,file=file.name,sha256=hashlib.sha256(file.read_bytes()).hexdigest(),
        metersGLTF=[round((hi[i]-lo[i])*scale[role],6) for i in (0,2,1)],
        scale=scale[role],tris=len(mesh.loop_triangles),uvRange=[[min(u[i] for u in uv),max(u[i] for u in uv)] for i in (0,1)],
        material=mat_name,textureSha256=hashlib.sha256(im_path.read_bytes()).hexdigest()))
    bpy.data.objects.remove(adapted,do_unlink=True)
(out.parent/'conversion-receipt.json').write_text(json.dumps(records,indent=2)+'\n')
