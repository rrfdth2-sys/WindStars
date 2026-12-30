"""Build a new editable mine-wall study from the actual M04-B source or archive."""
from pathlib import Path
import os
import runpy
import sys
import bpy
from mathutils import Vector

if not __debug__:
    raise RuntimeError('Assertions required')
phase, = sys.argv[sys.argv.index('--')+1:]
mode = os.environ['WS_CU_MODE']
assert mode in ('native','blender')
job = Path(os.environ['WS_JOB'])
assert job.resolve(strict=True)==job and job==Path.cwd()
work = runpy.run_path(str(job/'tools/workshop.py'))
source = work['TEMPLATE']
assert source.is_file() and source.resolve(strict=True)==source
before = work['sha'](source)
assert work['sha'](job/'assembly.json')==work['read'](job/'support.json')['assemblySHA256']
data = work['read'](job/'assembly.json')
assert data['template']=='95c242ba7035550ed67638f76fde6c634a11f58144b9d778b91df635f89a9b7e'
if mode=='native':
    assert before==data['template']
else:
    assert before==os.environ['WS_CU_BANK_SHA256']
target = work['TARGET']
assert target.parent==job


def bank(d):
    # Recover original mesh datablocks, pivots and shader only. Never copy an old
    # scene or accept a shipped file as a successful rebuild.
    keys = set()
    for case in d['cases']:
        keys.add(case['wall']['key'])
        for group in case['levels']:
            keys.update(row['key'] for row in group['rows'])
    with bpy.data.libraries.load(str(source),link=False) as (pool, take):
        take.objects = sorted(pool.objects)
    models = {}
    paints = set()
    for o in take.objects:
        if o.type!='MESH':
            continue
        m = o.data
        k = m['ws_key']
        assert k in keys and not m.library and not o.modifiers
        pivot = Vector(o['ws_pivot'])
        if k in models:
            first,offset = models[k]
            assert first==m and (offset-pivot).length<.000001
        else:
            work['validate_mesh'](m,d['models'][k],pivot)
            models[k] = (m,pivot)
        mat, = m.materials
        paints.add(mat)
    assert set(models)==keys
    mat, = paints
    assert mat.is_editable and mat.use_nodes and not mat.library
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o,do_unlink=True)
    print('VERIFIED MESH BANK',len(keys))
    return models, mat


if phase=='build':
    if mode=='blender':
        work['construct'].__globals__['prepare'] = bank
    work['construct'](data)
elif phase=='audit':
    assert target.is_file() and target.resolve(strict=True)==target
    assert 'FINISHED' in bpy.ops.wm.open_mainfile(filepath=str(target),load_ui=True,use_scripts=False)
    work['verify'](data)
    assert bpy.context.screen
    view, = [a.spaces.active for a in bpy.context.screen.areas if a.type=='VIEW_3D']
    assert view.region_3d.view_perspective=='CAMERA' and view.shading.color_type=='VERTEX'
    for sc in bpy.data.scenes:
        assert sc.camera and not sc.rigidbody_world and sc['ws_status']=='visual only • NEEDS_GAME'
        assert sc.camera.data.type=='ORTHO'
        assert not any(o.rigid_body for o in sc.objects)
else:
    raise ValueError(phase)
assert work['sha'](source)==before
