"""Inspect an unpacked private Liora and round-trip a separate, non-shipping GLB."""
import bpy
import json
from pathlib import Path
import struct
import sys

source, output, report = [Path(p).resolve() for p in sys.argv[sys.argv.index("--")+1:]]
assert not output.exists() and not report.exists()

def read_metadata(path):
    with path.open("rb") as stream:
        magic,version,total,size,kind=struct.unpack("<4s4I",stream.read(20))
        assert magic==b"glTF" and version==2 and total==path.stat().st_size and kind==0x4e4f534a
        return json.loads(stream.read(size))

def review(meta):
    p=meta["meshes"][0]["primitives"][0]
    return dict(joints=[meta["nodes"][j]["name"] for j in meta["skins"][0]["joints"]],
                actions=sorted(a["name"] for a in meta["animations"]),
                vertices=meta["accessors"][p["attributes"]["POSITION"]]["count"],
                triangles=meta["accessors"][p["indices"]]["count"]//3,
                attributes=sorted(p["attributes"]),materials=len(meta["materials"]))

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.render.fps=60
start=review(read_metadata(source))
assert bpy.ops.import_scene.gltf(filepath=str(source),merge_vertices=False)=={"FINISHED"}
rig,=[o for o in bpy.context.scene.objects if o.type=="ARMATURE"]
mesh,=[o for o in bpy.context.scene.objects if o.type=="MESH" and o.find_armature()==rig]
bpy.ops.object.select_all(action="DESELECT")
mesh.select_set(True)
rig.select_set(True)
actions=sorted(a.name for a in rig.animation_data.nla_tracks)
assert set(b.name for b in rig.data.bones)==set(start["joints"])
assert len(bpy.data.actions)==28
assert len(mesh.data.polygons)==start["triangles"]
assert mesh.find_armature()==rig and mesh.data.color_attributes
assert all(name in rig.data.bones for name in ("blade","scabbard","palm1","palm-1","mane","tips"))
print("R20 imported",len(rig.data.bones),len(actions),len(mesh.data.vertices),len(mesh.data.polygons))
assert bpy.ops.export_scene.gltf(filepath=str(output),use_selection=True,export_format="GLB",export_animations=True,
    export_animation_mode="ACTIONS",export_force_sampling=False,export_extras=True,export_skins=True,
    export_vertex_color="MATERIAL",export_optimize_animation_size=False)=={"FINISHED"}
end=review(read_metadata(output))
result=dict(tool=bpy.app.version_string,bones=len(rig.data.bones),nla=actions,
            importedActions=len(bpy.data.actions),importedPolygons=len(mesh.data.polygons),
            importedVertices=len(mesh.data.vertices),reexport=end,
            retainedNames=set(end["joints"])==set(start["joints"]),retainedActions=end["actions"]==start["actions"],
            diagnosticOnly=True)
report.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n")
print("BLENDER REVIEW",result["retainedNames"],result["retainedActions"],len(end["actions"]),end["triangles"])
assert result["retainedNames"] and result["retainedActions"] and start["triangles"]==end["triangles"]
