"""Read and edit the four private examples in memory, without saving changes.
Run inside Blender 4.3.2 with --factory-startup --disable-autoexec --offline-mode.
"""
import hashlib
import json
from pathlib import Path
import bpy
from mathutils import Vector

if not __debug__:
    raise RuntimeError('Verification requires assertions')
root = Path(__file__).resolve(strict=True).parent.parent
catalog = json.loads((root/'tools/catalog.json').read_bytes())
assert bpy.app.version_string==catalog['blender']
def digest(p):
    assert p.resolve(strict=True)==p and p.is_file()
    return hashlib.sha256(p.read_bytes()).hexdigest()

def inspect(group):
    seed = group['seed']
    folder = root/'Examples'/str(seed)
    blend = folder/f'WindStars-Grass-{seed}.blend'
    assert digest(blend)==group['blendSHA256']
    assert 'FINISHED' in bpy.ops.wm.open_mainfile(filepath=str(blend),load_ui=True,use_scripts=False)
    sc = bpy.context.scene
    assert sc['ws_scope']=='review-only' and not sc['ws_game_export'] and not sc['ws_registered_far']
    assert sc['ws_fingerprint']==catalog['grassBinding']['fingerprint']
    assert not (bpy.data.libraries or bpy.data.lights or sc.rigidbody_world)
    assert any('CC0 1.0 Universal' in t.as_string() for t in bpy.data.texts)
    cols = {c['ws_role']:c for c in sc.collection.children}
    near,far = cols['candidate'],cols['reduced']
    assert not near.hide_viewport and far.hide_viewport and not near.hide_render and far.hide_render
    main = next(a.spaces.active for a in bpy.context.screen.areas if a.type=='VIEW_3D')
    panel = next(a.spaces.active for a in bpy.context.screen.areas if a.type=='OUTLINER'
                 and a.spaces.active.display_mode=='VIEW_LAYER')
    assert panel.show_restrict_column_viewport and panel.show_restrict_column_render
    assert main.shading.color_type=='TEXTURE' and main.region_3d.view_perspective=='ORTHO'
    points = [o.matrix_world@v.co for o in near.objects for v in o.data.vertices]
    center = sum((Vector(f(p[i] for p in points) for i in range(3)) for f in (min,max)),Vector((0,0,0)))*.5
    assert (main.region_3d.view_location-center).length<.0001
    paints = set()
    for coll,other,row in zip((near,far),(far,near),group['levels'],strict=True):
        assert coll.asset_data and not coll.hide_select
        other.hide_viewport = other.hide_render = True
        coll.hide_viewport = coll.hide_render = False
        bpy.context.view_layer.update()
        assert all(o.visible_get() and not o.hide_select for o in coll.objects)
        assert all(not o.visible_get() for o in other.objects)
        mesh, = {o.data for o in coll.objects}
        assert mesh.is_editable and mesh.users==row['instances']==group['count']
        assert len(mesh.vertices)==row['vertexCount'] and len(mesh.polygons)==row['triangles']
        mat, = mesh.materials
        assert mat.is_editable and mat.use_nodes
        image, = [n.image for n in mat.node_tree.nodes if n.type=='TEX_IMAGE']
        assert hashlib.sha256(image.packed_file.data).hexdigest()==catalog['grassBinding']['textureSHA256']
        paints.add(mat)
        # A linked edit must propagate within its own level and leave the other untouched.
        other_initial = other.objects[0].data.vertices[0].co.copy()
        initial = mesh.vertices[0].co.copy()
        mesh.vertices[0].co.z += .002
        mesh.update()
        assert all(abs(o.data.vertices[0].co.z-initial.z-.002)<1e-6 for o in coll.objects)
        assert other.objects[0].data.vertices[0].co==other_initial
        mesh.vertices[0].co = initial
        mesh.update()
        assert mesh.vertices[0].co==initial
        assert digest(folder/f"grass-{seed}-{row['lod']}.glb")==row['glbSHA256']
    assert len(paints)==1 and digest(blend)==group['blendSHA256']
    return seed

results = []
for label in ('default','varied'):
    doc = json.loads((root/f'checks/catalog-grass-{label}.json').read_bytes())
    assert doc['catalogSHA256']==digest(root/'tools/catalog.json')
    for group in doc['result'][0]['groups']:
        results.append(inspect(group))
assert results==[4101,4307,4102,4119]
print('PORTABLE_OK',json.dumps(dict(seeds=results, independentFiles=4, inMemoryEdits=8,
    toggledLevels=8, linkedPropagation=True, verifiedEmbeddedTextures=True,
    checkedOrthographicFocus=True, fileWrites=0, studioImport='HOLD', art='HOLD')))
