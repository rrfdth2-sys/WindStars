"""Optional CPU check. Compare the original and imported GLBs under identical lighting."""
from pathlib import Path
import bpy
import hashlib
import json
import os
import re
import sys
import numpy as np

if not __debug__:
    raise RuntimeError('Assertions required')
os.umask(0o077)
root=Path(__file__).resolve().parent.parent
batch,output=sys.argv[sys.argv.index('--')+1:]
assert all(re.fullmatch('review-[a-z0-9][a-z0-9-]{0,29}',n) for n in (batch,output))
assert not {'public','runtime','release','dist','studio','web','android','registry','assets'}.intersection(root.parts)
jobs=root/'review-jobs'
assert jobs.resolve(strict=True)==jobs and root==Path.cwd()
job=jobs/batch/'copper'
dest=jobs/output
assert job.resolve(strict=True)==job
assert not dest.exists() and not dest.is_symlink()
def sha(p):
    assert p.resolve(strict=True)==p and p.is_file()
    return hashlib.sha256(p.read_bytes()).hexdigest()

report=json.loads((job.parent/'receipt.json').read_bytes())
assert report['scope']=='review-only' and not report['approved'] and not report['publish']
assert report['batch']==batch and report['catalogSHA256']==sha(root/'tools/catalog.json')
result,=[x for x in report['result'] if x['id']=='copper']
study=job/'WindStars-Copper-Wall.blend'
assert sha(study)==result['blendSHA256']
assert result['blender']==bpy.app.version_string
dest.mkdir()

def capture(scene,view,path,context=False):
    assert not path.exists() and not path.is_symlink()
    scene.render.filepath=str(path)
    scene.render.film_transparent=not context
    scene.render.resolution_x=512
    scene.render.resolution_y=256
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGBA'
    scene.render.threads_mode='FIXED'
    scene.render.threads=1
    scene.render.engine='CYCLES'
    scene.cycles.samples=32
    scene.cycles.use_adaptive_sampling=False
    scene.cycles.use_denoising=False
    scene.cycles.device='CPU'
    scene.cycles.max_bounces=2 if context else 0
    scene.cycles.seed=7
    assert 'FINISHED' in bpy.ops.render.render(write_still=True,scene=scene.name,layer=view.name)
    im=bpy.data.images.load(str(path),check_existing=False)
    assert tuple(im.size)==(512,256)
    pixels=np.empty(512*256*4,dtype=np.float32)
    im.pixels.foreach_get(pixels)
    bpy.data.images.remove(im)
    return pixels.reshape(-1,4)

def compare(group,i):
    assert 'FINISHED' in bpy.ops.wm.open_mainfile(filepath=str(study),load_ui=True,use_scripts=False)
    sc,=[s for s in bpy.data.scenes if s['ws_seed']==group['seed']]
    view=sc.view_layers[i]
    bpy.context.window.scene=sc
    bpy.context.window.view_layer=view
    for c in sc.view_layers:
        c.use=c==view
    view.update()
    entry=group['exports'][i]
    lod=entry['level']
    assert lod==('near','far')[i]
    key=group['name']
    assert re.fullmatch('[a-z][a-z0-9-]{1,23}',key)
    prefix=f'{key}-{lod}'
    glb=job/'GLB'/(prefix+'.glb')
    assert sha(glb)==entry['sha256']
    mesh=[o for o in view.objects if o.type=='MESH' and o['ws_lod']==lod]
    rock,=[o for o in view.objects if o.type=='MESH' and o['ws_lod']=='reference']
    assert len(mesh)==entry['nodes'] and sc.camera and sc.camera.data.type=='ORTHO'
    lamps=[o for o in view.objects if o.type=='LIGHT']
    assert len(lamps)==2 and all(o.data.type=='SUN' and o['ws_review_only'] for o in lamps)
    if i==0:
        capture(sc,view,dest/(key+'.png'),True)
    rock.hide_render=True
    a=capture(sc,view,dest/(prefix+'-original.png'))
    for o in mesh:
        o.hide_render=True
    previous=set(bpy.data.objects)
    view.active_layer_collection=view.layer_collection
    assert 'FINISHED' in bpy.ops.import_scene.gltf(filepath=str(glb),merge_vertices=False,import_pack_images=True)
    view.update()
    added=set(bpy.data.objects)-previous
    assert len(added)==len(mesh) and all(o.type=='MESH' and not o.hide_render for o in added)
    b=capture(sc,view,dest/(prefix+'-import.png'))
    # Exclude the original survey rock and compare only the rendered asset.
    aa,bb=a[:,3],b[:,3]
    union=np.maximum(aa,bb).sum()
    assert union>1000
    iou=float(np.minimum(aa,bb).sum()/union)
    diff=a[:,:3]*aa[:,None]-b[:,:3]*bb[:,None]
    ma=float(np.abs(diff).sum()/(3*union))
    bias=float(np.abs(diff.sum(axis=0)/union).max())
    print('COMPARE',prefix,iou,ma,flush=True)
    assert sha(study)==result['blendSHA256'] and sha(glb)==entry['sha256']
    return dict(seed=group['seed'],level=lod,alphaIoU=round(iou,7),meanLinearRGBDifference=round(ma,7),maxChannelBias=round(bias,7))

stats=[compare(g,k) for g in result['groups'] for k in range(2)]
assert all(s['alphaIoU']>.995 and s['meanLinearRGBDifference']<.015 and s['maxChannelBias']<.003 for s in stats)
images={g['name']+'.png':sha(dest/(g['name']+'.png')) for g in result['groups']}
with (dest/'report.json').open('x') as f:
    json.dump(dict(blender=bpy.app.version_string,mode='CPU',threads=1,resolution=[512,256],
        samples=32,contextSamples=32,originalCamera=True,referenceExcludedFromComparison=True,
        levels=stats,reviewImages=images,game='NOT RUN',art='HOLD'),f,indent=2)
    f.write('\n')
