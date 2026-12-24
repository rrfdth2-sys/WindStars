"""Reusable artist assets from measured M02/M03 fixtures. No placement in the permanent world."""
import sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from common import *
from visual import *
from world_check import world_extent,attrs_checked,source_matrices
from world import free_mb

FILE=BLENDS/'06_Forge_Candidates.blend'
MARKS={'m02.mine':'矿车 • 车场座凳版','m02.passenger':'机车与客车 • 车场版',
       'm03.fork.near':'溪崖岔口灯石 • 近景','m03.fork.middle':'溪崖岔口灯石 • 中景',
       'm03.arc.near':'镜湖北岸 • 近景','m03.arc.middle':'镜湖北岸 • 中景'}
SHELF={'m02.mine':(-7,4,0),'m02.passenger':(4,5,0),
       'm03.fork.near':(-7,-4,0),'m03.fork.middle':(0,-4,0),'m03.arc.near':(5,-4,0),'m03.arc.middle':(9,-4,0)}
def allpacks():
    for name in ('m02','m03'):
        folder=PRIVATE/name
        receipt=ap.audit(folder);assert not receipt['production'] and not receipt['routeGrant']
        assert receipt==read(CHECKS/('forge-'+name+'.json'))
        p=ap.Pack(folder)
        try:yield p,list(ap.rows('rows',folder)),read(folder/'manifest.json')
        finally:p.close()
def xyz(v):return C.to_3x3()@Vector(v)
def reference(name,col,target,location):
    o=bpy.data.objects.new(name,None);target.objects.link(o)
    o.instance_type='COLLECTION';o.instance_collection=col;o.empty_display_size=.09
    o.location=location
    return o
def setup_color(mesh,mat):
    if 'color' not in mesh.color_attributes:return
    mesh.color_attributes.active_color=mesh.color_attributes['color']
    mesh.color_attributes.render_color_index=0
    n=mat.node_tree
    if any(v.type=='VERTEX_COLOR' for v in n.nodes):return
    v=n.nodes.new('ShaderNodeVertexColor');v.layer_name='color';v.location=(-110,370)
    bsdf=next(b for b in n.nodes if b.type=='BSDF_PRINCIPLED')
    assert not mat['ws_unlit']
    n.links.new(v.outputs['Color'],bsdf.inputs['Base Color'])
    for old in list(n.nodes):
        if old.type in ('ATTRIBUTE','MIX_RGB'):n.nodes.remove(old)

def build():
    s=init('WindStars • M02 与 M03 候选原件')
    base=newcol('01  源件 • 锚点原点');native=newcol('02  原始测量位置 • 仅近景')
    shelf=newcol('03  陈列架 • 不进入游戏')
    cameras=newcol('04  检查相机')
    registry=[]
    for p,rows,manifest in allpacks():
        meshes=Meshes(p,rows)
        for entry in manifest:
            k=entry['id']
            col=newcol('WS_'+k,base);col.asset_mark()
            col.asset_data.description=MARKS[k]+' | '+entry['recipe']+' | isolated'
            col.asset_data.tags.new('WindStars');col.asset_data.tags.new(k[:3].upper())
            col.asset_data.tags.new('候选')
            pivot=xyz(entry['anchor'])
            col['ws_id']=k;col['ws_source']=entry['source'];col['ws_version']=entry['version']
            col['ws_recipe']=entry['recipe'];col['ws_anchorGameM']=entry['anchor']
            col['ws_lod']=entry['lod'];col['ws_placement']=entry['boundaries'];col['ws_collision']=entry['collision']
            col['ws_routeGrant']=False
            for r in rows:
                if r['phase']!=k:continue
                r['label']=r['name']
                geo=meshes.get(r)
                setup_color(geo,geo.materials[0])
                for i,m in enumerate(batch(p,r)):
                    m[:3,3]-=pivot
                    o=bpy.data.objects.new('%02d • '%len(col.objects)+r['name'],geo);col.objects.link(o)
                    o.rotation_mode='QUATERNION';o.matrix_world=Matrix(m.tolist())
                    o['ws_role']=r['name'];o['ws_slot']=i;o['ws_draw']=r['id'];o['ws_partOf']=k
                    o['ws_path']='/'.join(a['name'] for a in r['ancestors'] if a['name'])
            if entry['lod']!='middle':reference('Native • '+k,col,native,pivot)
            reference('Shelf • '+k,col,shelf,SHELF[k])
            registry.append({**entry,'blend':FILE.name,'collection':col.name,'gameToBlender':'x,-z,y',
                'editable':True,'isolated':True,'instances':len(col.objects),'materials':sorted({m.name for o in col.objects for m in o.data.materials})})
    assert len(registry)==len(MARKS)
    bpy.context.view_layer.layer_collection.children[base.name].exclude=True
    bpy.context.view_layer.layer_collection.children[native.name].exclude=True
    s.camera=camera(cameras,'01 • 候选原件',(14,-31,23),(0,0,.65),30)
    camera(cameras,'02 • 原车组',(11,-7,9),(0,5,1),21)
    camera(cameras,'03 • 路口灯石',(-4,-10,4),(-7,-4,.6),6.8)
    camera(cameras,'04 • 观景弧',(6,-7,1.9),(5,-4,.62),2.44)
    view((0,0,.7),29,(12,-30,20),True)
    note('00 • 使用说明','''这些构件只从并行开发树的原生车场与实测场地导入，未装入 00 大世界。
01 源件使用原始轨道基准或真实测量锚点作为局部原点。相对朝向与世界相同。近中景独立。
02 查看原测量位置，03 陈列架便于浏览。资产浏览器中可按标签 M02 或 M03 检索。
主工程的正式列车和封闭轨道保持不变。本文件不接管碰撞、角色、车门、权限或存档。
车体、转向架、轮轴、门片、灯石与观景弧可直接编辑。请保留原件，编辑时另存。''')
    write(PRIVATE/'candidate-index.json',registry)
    save(FILE)

def audit():
    assert Path(bpy.data.filepath).resolve()==FILE
    path=EXPORTS/'candidates'
    path.mkdir(exist_ok=True)
    s=bpy.context.scene;layer=bpy.context.view_layer.layer_collection
    layer.children['01  源件 • 锚点原点'].exclude=False
    layer.children['03  陈列架 • 不进入游戏'].exclude=True
    bpy.context.view_layer.update()
    results=[]
    for p,rows,manifest in allpacks():
        for entry in manifest:
            k=entry['id'];counts=p.meta['summary']['stats'][k]
            col=bpy.data.collections['WS_'+k]
            assert col.asset_data and col['ws_id']==k and not col['ws_routeGrant']
            objects=list(col.objects)
            wanted={(o['ws_draw'],o['ws_slot']):o for o in objects}
            assert len(objects)==len(wanted)==counts['instances']
            peak=extent=0;tri=0;bounds=[]
            for r in rows:
                if r['phase']!=k:continue
                geom=p.geometries[r['geometry']]
                attrs,idx,_,_=native_data(p,geom)
                for i,m in enumerate(source_matrices(p,r)):
                    o=wanted[(r['id'],i)]
                    local=AXIS.T@np.asarray(o.matrix_world)@AXIS
                    local=local.copy();local[:3,3]+=np.array(entry['anchor'])
                    peak=max(peak,float(np.abs(local-m).max()))
                    attrs_checked(p,r,attrs,o.data,idx)
                    expected=world_extent(attrs['position'],m[None,:,:])
                    found=world_extent(coords_game(verts(o.data)),local[None,:,:])
                    extent=max(extent,float(np.max(abs(expected-found))))
                    bounds.append(found)
                    tri+=len(o.data.polygons)
            allbounds=aabb(bounds)
            # Three's InstancedMesh reports a conservative transformed box, so
            # verify containment as well as exact source vertex extrema above.
            assert np.all(np.array(allbounds[0])>=np.array(entry['gameAABB'][0])-.0001)
            assert np.all(np.array(allbounds[1])<=np.array(entry['gameAABB'][1])+.0001)
            assert tri==counts['triangles'] and peak<.0001 and extent<.0001,(k,tri,peak,extent)
            dest=path/(k+'.glb')
            export_file(dest,objects,extras=True)
            g=GLB(dest)
            assert len([n for n in g.d['nodes'] if 'mesh' in n])==counts['instances']
            actual=sum(len(g.read(part['indices']))//3 for n in g.d['nodes'] if 'mesh' in n for part in g.d['meshes'][n['mesh']]['primitives'])
            colors=sum('COLOR_0' in p['attributes'] for m in g.d['meshes'] for p in m['primitives'])
            assert actual==tri
            if k!='m02.passenger':assert colors
            results.append({'id':k,'triangles':tri,'sourceDraws':counts['draws'],'instances':len(objects),'sharedMeshCount':len(set(o.data for o in objects)),
                  'colorPrimitives':colors,'materials':len(g.d.get('materials',[])),'maxTransformDelta':peak,'maxWorldBoundsDeltaM':extent,
                  'exportSHA256':sha(dest)})
    assert len(results)==6
    write(CHECKS/'candidate-blender.json',{'reopened':True,'fileSHA256':sha(FILE),'assets':results,'routeGrant':False,'localOnly':True})
    print('CANDIDATE CHECK',len(results),sum(r['instances'] for r in results),sum(r['triangles'] for r in results))
if __name__=='__main__':
    if ARGS==['build']:build()
    elif ARGS==['audit']:audit()
    else:raise ValueError('build | audit')
