"""Prove editability and recipe binding inside the unpacked private kit, without saving."""
from pathlib import Path
import hashlib
import json
import os
import bpy

if not __debug__:
    raise RuntimeError('Assertions required')
os.umask(0o077)
root=Path(__file__).resolve(strict=True).parent.parent
example=root/'Examples'
def sha(p):
    assert p.resolve(strict=True)==p and p.is_file()
    return hashlib.sha256(p.read_bytes()).hexdigest()

doc=json.loads((root/'checks/catalog-copper-changed.json').read_bytes())
assert doc['catalogSHA256']==sha(root/'tools/catalog.json') and not doc['approved'] and not doc['publish']
row,=doc['result']
assert row['id']=='copper' and row['custom'] and row['blender']==bpy.app.version_string
study=example/'WindStars-Copper-Wall.blend'
assert sha(study)==row['blendSHA256']
assert 'FINISHED' in bpy.ops.wm.open_mainfile(filepath=str(study),load_ui=True,use_scripts=False)
assert not bpy.data.libraries and not bpy.data.movieclips and not bpy.data.sounds
assert not any(i.source=='FILE' for i in bpy.data.images)
views=[a.spaces.active for a in bpy.context.screen.areas if a.type=='VIEW_3D']
assert views and all(v.region_3d.view_perspective=='CAMERA' for v in views)
mat,=bpy.data.materials
assert mat.is_editable and mat.use_nodes and list(mat['ws_runtime_ramp'])==[84,161,239]
assert sum(bool(c.asset_data) for c in bpy.data.collections)==4
edits=instances=0
for sc,case in zip(bpy.data.scenes,row['groups'],strict=True):
    assert sc['ws_seed']==case['seed'] and sc['ws_name']==case['name'] and sc['ws_density']==case['density']
    assert sc.camera and not sc.rigidbody_world and sc['ws_status']=='visual only • NEEDS_GAME'
    for field in ('project','recipe'):
        filename=case['name']+'.'+field+'.json'
        file=example/'Recipes'/filename
        assert sha(file)==case[field+'SHA256']
        assert json.loads(bpy.data.texts[filename].as_string())==json.loads(file.read_bytes())
    bpy.context.window.scene=sc
    for layer,q in zip(sc.view_layers,case['exports'],strict=True):
        bpy.context.window.view_layer=layer
        layer.update()
        objects=[o for o in layer.objects if o.type=='MESH' and o.visible_get(view_layer=layer)]
        wall,=[o for o in objects if o['ws_lod']=='reference']
        assert wall.hide_select and len(wall.data.polygons)==335
        selected=[o for o in objects if o!=wall]
        assert len(selected)==q['nodes'] and sum(len(o.data.polygons) for o in selected)==q['triangles']
        assert all(o['ws_lod']==q['level'] and o.data.materials[0]==mat and o['ws_support']
                   and not o.rigid_body and not o.hide_select for o in selected)
        assert sha(example/'GLB'/f"{case['name']}-{q['level']}.glb")==q['sha256']
        target=max((o.data for o in selected),key=lambda m:m.users)
        linked=[o for o in bpy.data.objects if o.type=='MESH' and o.data==target]
        assert len(linked)>1 and target.is_editable and target!=wall.data
        assert target.attributes['mineralLift'].domain==target.color_attributes['Lamina'].domain=='CORNER'
        # Test a mesh edit while preserving the surveyed wall, then restore the original floats.
        fixed=wall.data.vertices[0].co.copy()
        initial=target.vertices[0].co.copy()
        target.vertices[0].co.x+=.001
        target.update()
        assert all(abs(o.data.vertices[0].co.x-initial.x-.001)<1e-6 for o in linked)
        assert wall.data.vertices[0].co==fixed
        target.vertices[0].co=initial
        target.update()
        assert initial==target.vertices[0].co
        edits+=1
        instances+=len(selected)
paint=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
value=paint.inputs['Roughness'].default_value
paint.inputs['Roughness'].default_value=.72
assert all(abs(o.data.materials[0].node_tree.nodes[paint.name].inputs['Roughness'].default_value-.72)<1e-6
           for o in bpy.data.objects if o.type=='MESH')
paint.inputs['Roughness'].default_value=value
assert paint.inputs['Roughness'].default_value==value
assert sha(study)==row['blendSHA256']
print('COPPER_EDIT_OK',json.dumps(dict(scenes=len(bpy.data.scenes),checkedInstances=instances,
    checkedLayers=edits,linkedMeshEdits=edits,sharedMaterialEdit=True,restoredInMemory=True,
    unchangedSurvey=True,matchedGLBs=edits,reopened=True,savedChanges=False)))
