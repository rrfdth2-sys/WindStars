"""Reopen the materialized Forge assemblies in isolated Blender scenes."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from common import *
FILE=BLENDS/'03_Forge_Batches.blend'
BATCHES=read(CHECKS/'forge-batch.json')['batches']

def begin():
    scene=init('Forge')
    first=None
    for i,b in enumerate(BATCHES):
        key=b['batch']['id']
        if i:
            scene=bpy.data.scenes.new(key)
            bpy.context.window.scene=scene
        scene.name=key
        scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1
        scene['ws_project']='//../forge/'+key+'.project.json'
        scene['ws_scope']='Isolated object assembly • no map activation'
        if first is None:first=scene
        file=ROOT/'forge'/(key+'.glb')
        assert sha(file)==b['assemblySHA256']
        rows=read(ROOT/'forge'/(key+'.instances.json'))['items']
        col=newcol('Assembly • '+key)
        normalized={r['id']:r for r in rows}
        objects=import_file(file)
        assert len(objects)==len(rows)
        for o in objects:
            uid=o.name
            if uid not in normalized:uid=uid.rsplit('.',1)[0]
            r=normalized[uid]
            o.name=key+' • '+uid
            o['ws_id']=uid;o['ws_model']=r['assetId'];o['ws_source']=b['projectSHA256']
            o['ws_gameXYZ']=r['at'][:3];o['ws_scale']=r['scale'];o['ws_yaw']=r['yaw']
            move(o,col)
        col.asset_mark();col.asset_data.description='Schema 2 / '+key+' / preserved world placement'
        t=Vector(np.mean([[r['at'][0],-r['at'][2],r['at'][1]+.45] for r in rows],axis=0))
        eye=t+Vector((-3,-9,6))
        scene.camera=camera(newcol('Inspection • '+key),'Review • '+key,eye,t,14.4)
    bpy.context.window.scene=first
    select([o for o in first.objects if o.type=='MESH'])
    view((113,-187,8.44),10,(-2,-10,7),True)
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':area.spaces.active.shading.color_type='TEXTURE'
    note('00 · 说明','两组独立工坊装配。用窗口右上角的场景列表切换。保持实际坐标，不为陈列而平移。\\n各组共享网格，编辑网格会同步到同组实例。按需将单件设为独立用户。\\n完整 schema 2 工程位于 forge 目录，试验范围仅限该工程副本。'.replace('\\n','\n'))
    save(FILE)
def audit():
    assert Path(bpy.data.filepath).resolve()==FILE
    results=[]
    for b in BATCHES:
        key=b['batch']['id']
        scenes=bpy.data.scenes[key]
        bpy.context.window.scene=scenes
        bpy.context.view_layer.update()
        rows=read(ROOT/'forge'/(key+'.instances.json'))['items']
        meshes={o['ws_id']:o for o in scenes.objects if o.type=='MESH'}
        assert len(meshes)==len(rows) and len({o.data for o in meshes.values()})==1
        error=0.
        for row in rows:
            o=meshes[row['id']]
            base=verts(o.data).astype(float)
            m=np.array(o.matrix_world)
            points=base@m[:3,:3].T+m[:3,3]
            measured=np.asarray(aabb(coords_game(points)))
            expected=np.array(row['matrix']).reshape(4,4).T
            err=max(np.max(np.abs(measured-row['aabb'])),np.max(np.abs(np.asarray(CI@o.matrix_world@C)-expected)))
            error=max(error,float(err))
            assert err<2e-5 and len(o.data.polygons)==row['triangles']
            assert o.data.materials[0].name.startswith(row['materials'][0])
        results.append({'batch':key,'count':len(meshes),'geometryUsers':len(meshes),'maxMatrixOrAABBError':error})
    data={'sha256':sha(FILE),'reopened':True,'scenes':results,'packedImages':len(packed())}
    write(CHECKS/'forge-blender.json',data);print(data)
if __name__=='__main__':
    if 'build' in ARGS:begin()
    elif 'audit' in ARGS:audit()
    else:raise ValueError('build | audit')
