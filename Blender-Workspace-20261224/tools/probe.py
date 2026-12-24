import bpy, sys, pathlib, json
p = pathlib.Path(__file__).resolve().parents[1]
print('BUILD', bpy.app.version_string, bpy.app.build_hash, bpy.context.scene.render.threads)
for op in (bpy.ops.import_scene.gltf,bpy.ops.export_scene.gltf):
    print(op.idname(),{k:getattr(v,'default',None) for k,v in op.get_rna_type().properties.items() if k not in ('rna_type','files','filepath')})
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.fps=100
print(bpy.ops.import_scene.gltf(filepath=str(p/'private/liora.glb'),bone_heuristic='BLENDER',merge_vertices=False,import_pack_images=True))
for o in bpy.context.scene.objects:
    print(o.name,o.type,o.parent and o.parent.name,o.scale[:],len(o.vertex_groups),o.matrix_world)
    if o.type=='ARMATURE':
        print('armature',len(o.data.bones),o.data.bones['palm-1'].items(),o.data.bones['blade'].parent.name)
        print([(t.name,t.mute,[(u.action.name,u.frame_start,u.frame_end) for u in t.strips]) for t in o.animation_data.nla_tracks][:4])
        print('active',o.animation_data.action)
    if o.type=='MESH':
        print('mesh',len(o.data.vertices),len(o.data.polygons),[a.name for a in o.data.attributes],o.dimensions[:],[(m.name,m.type) for m in o.modifiers])
for mat in bpy.data.materials:
    print(mat.name,[(n.bl_idname,n.name) for n in mat.node_tree.nodes] if mat.node_tree else '-')
for a in list(bpy.data.actions)[:3]:
    print('action',a.name,a.frame_range[:],[(s.name_display,s.identifier) for s in a.slots],a.layers[0].strips[0].channelbags[0].fcurves[0].data_path)
print('images',[(i.name,list(i.size),bool(i.packed_file)) for i in bpy.data.images])
