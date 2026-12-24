"""Build a private, editable model file in metres. No world or licensed source assets."""
import sys, json, os
import bpy
from mathutils import Vector

source, dest, *render = sys.argv[sys.argv.index("--")+1:]
doc=json.load(open(source,encoding="utf8"))
assert doc["schema"] == 1 and doc["units"]=="m"
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system="METRIC"
scene["source_sha256"]=doc["source"]
scene["origin_game_xyz_m"]=doc["origin"]
scene["scope"]="M04-D / art only / no gameplay terrain"
scene.render.engine="CYCLES"
scene.cycles.samples=8
scene.cycles.use_denoising=False
scene.render.threads_mode="FIXED"
scene.render.threads=1
scene.render.resolution_x=980
scene.render.resolution_y=800
scene.render.resolution_percentage=100
scene.view_settings.view_transform="Standard"
scene.world=bpy.data.worlds.new("Studio")
scene.world.use_nodes=True
bg=scene.world.node_tree.nodes.get("Background")
bg.inputs["Color"].default_value=(.22,.315,.41,1)
bg.inputs["Strength"].default_value=.83

def space(p,origin=None):
    x,y,z=Vector(p)-Vector(origin if origin is not None else doc["origin"])
    return Vector((x,-z,y))

mat=bpy.data.materials.new("M04-D  ·  indigo enamel")
mat.use_nodes=True
nodes=mat.node_tree.nodes
bs=nodes.get("Principled BSDF")
pigment=nodes.new("ShaderNodeVertexColor")
pigment.layer_name="Pigment"
pigment.location=(-520,120)
glow=nodes.new("ShaderNodeAttribute")
glow.attribute_name="Lustre"
glow.location=(-520,-160)
mat.node_tree.links.new(pigment.outputs["Color"],bs.inputs["Base Color"])
mat.node_tree.links.new(pigment.outputs["Color"],bs.inputs["Emission Color"])
mat.node_tree.links.new(glow.outputs["Fac"],bs.inputs["Emission Strength"])
bs.inputs["Roughness"].default_value=.63
bs.inputs["Metallic"].default_value=.14
triangles=0
counts={}
for obj in doc["objects"]:
    group=bpy.data.collections.new(obj["name"])
    scene.collection.children.link(group)
    coarse=obj["name"].endswith(".LOD1")
    group.hide_render=coarse
    group.hide_viewport=coarse
    pivot=bpy.data.objects.new(obj["name"],None)
    pivot.empty_display_type="PLAIN_AXES"
    pivot.empty_display_size=.11
    group.objects.link(pivot)
    pivot.location=space(obj["pivot"])
    pivot["original_xyz_m"]=obj["pivot"]
    pivot["collision_owner"]="visual only"
    count=0
    for part in obj["parts"]:
        p=part["vertices"]
        vertices=[]
        indices={}
        loops=[]
        for i in range(0,len(p),3):
            pt=tuple(p[i:i+3])
            if pt not in indices:
                indices[pt]=len(vertices)
                vertices.append(space(pt,obj["pivot"]))
            loops.append(indices[pt])
        faces=[loops[i:i+3] for i in range(0,len(loops),3)]
        assert all(len(set(f))==3 for f in faces),part["name"]
        mesh=bpy.data.meshes.new(part["name"])
        mesh.from_pydata(vertices,[],faces)
        assert not mesh.validate(verbose=True),part["name"]
        mesh.materials.append(mat)
        color=mesh.color_attributes.new(name="Pigment",type="FLOAT_COLOR",domain="CORNER")
        energy=mesh.attributes.new(name="Lustre",type="FLOAT",domain="CORNER")
        color=mesh.color_attributes["Pigment"]
        for i,l in enumerate(mesh.loops):
            color.data[i].color=(*part["colors"][3*i:3*i+3],1)
            energy.data[i].value=part["fire"][i]*.49
        mesh.update()
        item=bpy.data.objects.new(part["name"],mesh)
        group.objects.link(item)
        item.parent=pivot
        count+=len(faces)
    assert count==obj["tris"]
    counts[obj["name"]]=count
    triangles+=count

rig=bpy.data.collections.new("QA · neutral studio")
scene.collection.children.link(rig)
camera=bpy.data.objects.new("Proof",bpy.data.cameras.new("Proof"))
rig.objects.link(camera)
camera.location=space(doc["camera"])
camera.rotation_euler=(space(doc["target"])-camera.location).to_track_quat("-Z","Y").to_euler()
camera.data.lens=84
scene.camera=camera
for name,offset,energy in [("Fill",(-2,2,3),190),("Key",(3,1,4),480),("Rim",(-1,-4,2),230)]:
    light=bpy.data.lights.new(name,"AREA")
    light.energy=energy
    light.size=4
    lamp=bpy.data.objects.new(name,light)
    lamp.location=space(doc["target"])+Vector(offset)
    lamp.rotation_euler=(space(doc["target"])-lamp.location).to_track_quat("-Z","Y").to_euler()
    rig.objects.link(lamp)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(dest),compress=True)
bpy.ops.wm.open_mainfile(filepath=os.path.abspath(dest))
scene=bpy.context.scene
assert sum(len(mesh.polygons) for mesh in bpy.data.meshes)==triangles
assert all("Pigment" in mesh.color_attributes and "Lustre" in mesh.attributes for mesh in bpy.data.meshes)
print("M04D_REOPEN",json.dumps({"blender":bpy.app.version_string,"meshParts":len(bpy.data.meshes),
       "tris":counts,"artSource":scene["source_sha256"]},ensure_ascii=False))
if render:
    scene.render.filepath=os.path.abspath(render[0])
    bpy.ops.render.render(write_still=True)
