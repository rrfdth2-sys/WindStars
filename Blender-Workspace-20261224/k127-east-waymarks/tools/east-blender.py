"""Blender 4.3+ headless build, independent reopen and original-geometry checks."""
import bpy
import json
import math
import hashlib
import os
import sys
from pathlib import Path
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

if not __debug__:
    raise RuntimeError('Assertions required')
os.umask(0o077)
arg=sys.argv[sys.argv.index('--')+1:]
mode=arg[0]
job=Path(os.environ['WS_JOB'])
assert job.is_absolute() and job.resolve(strict=True)==job
src=Path(os.environ['WS_EAST_INPUT']) if 'WS_EAST_INPUT' in os.environ else job
assert src.resolve(strict=True)==src
for key in ('WS_FOUR','WS_STUDIO','WS_WEB'):
    if key in os.environ:
        formal=Path(os.environ[key]).resolve(strict=True)
        assert formal!=job and formal not in job.parents
folder=job/arg[1]
assert arg[1].isascii() and arg[1].isalnum()
if mode=='build':
    folder.mkdir(mode=0o700)
assert folder.resolve(strict=True)==folder
def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()
def load(name):
    p=src/name
    assert p.resolve(strict=True)==p
    return json.loads(p.read_bytes())
def receipt(name,data):
    p=folder/name
    with p.open('x',encoding='utf-8') as out:
        json.dump(data,out,indent=2,ensure_ascii=False)
        out.write('\n')
    assert json.loads(p.read_bytes())==data
model=load('east-geometry.json')
site=load('east-site.json')
proof=load('east-build.json')
survey=load('east-survey.json')
labels=src/'east-labels.png'
assert sha(src/'east-geometry.json')==proof['geometrySHA256']
assert sha(src/'east-site.json')==survey['privateSurveySHA256']==model['surveySHA256']==proof['surveySHA256']
assert sha(labels)==model['atlasSHA256']==proof['atlasSHA256']
assert model['configSHA256']==proof['configSHA256']
assert model['scope']=='isolated-review-only' and model['approved'] is False
assert model['base']==site['base']==survey['source']['four']=='63de75b59f15aaf1cebbc80daa60313360e010ab'
assert not model['collision'] and not model['lights'] and len(model['anchors'])==2
blend=folder/'WindStars-East-Walk.blend'
C=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
def matrix(a):
    return Matrix([a[i:i+4] for i in range(0,16,4)]).transposed()
def convert(a):
    return C @ matrix(a) @ C.transposed()
def point(v):
    return Vector((v[0],-v[2],v[1]))
def unpoint(v):
    return (v.x,v.z,-v.y)
def rgb(n):
    def lin(q):
        t=q/255
        return t/12.92 if t<=.04045 else ((t+.055)/1.055)**2.4
    return tuple(lin(n>>k & 255) for k in (16,8,0))+(1.,)
def chunks(a,n):
    return [a[i:i+n] for i in range(0,len(a),n)]
def object_name(r):
    return r['site']+' / '+r['id']
def collection_name(key,lod):
    return ('A · 银岭站外' if key=='join' else 'B · 东坡北弯')+' | '+lod
def choose(scene,lod):
    for key in model['anchors']:
        for level in ('near','far'):
            c=bpy.data.collections[collection_name(key,level)]
            c.hide_viewport=c.hide_render=level!=lod
    scene['LOD']=lod
    bpy.context.view_layer.update()
def geo_mesh(key,data):
    # Weld identical positions while preserving split normals and UV seams.
    points=chunks(data['positions'],3)
    index,coords={},[]
    used={}
    for j in data['indices']:
        p=tuple(round(x,7) for x in points[j])
        if p not in index:
            index[p]=len(coords)
            coords.append(point(points[j]))
        used[j]=index[p]
    faces=[tuple(used[k] for k in f) for f in chunks(data['indices'],3)]
    assert all(len(set(f))==3 for f in faces),key
    m=bpy.data.meshes.new('East | '+key)
    m.from_pydata(coords,[],faces)
    m.update(calc_edges=True)
    assert not m.validate(verbose=False),key
    normals=[point(p).normalized() for p in chunks(data['normals'],3)]
    m.normals_split_custom_set([normals[i] for i in data['indices']])
    if 'uv' in data:
        tex=chunks(data['uv'],2)
        uv=m.uv_layers.new(name='UVMap')
        for loop,idx in enumerate(data['indices']):uv.data[loop].uv=tex[idx]
    if 'colors' in data:
        color=m.color_attributes.new(name='ground',type='FLOAT_COLOR',domain='POINT')
        for i,j in used.items():color.data[j].color=(*data['colors'][i*3:i*3+3],1.)
    return m
def paint(name,d,image=None):
    mat=bpy.data.materials.new('East | '+name)
    mat['palette']=name
    mat.diffuse_color=rgb(d['rgb'])
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    links=mat.node_tree.links
    bs=nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=mat.diffuse_color
    bs.inputs['Roughness'].default_value=.68
    if name in {'edge','ribs'}:
        bs.inputs['Metallic'].default_value=.33
        bs.inputs['Roughness'].default_value=.39
    if name=='ground':
        layer=nodes.new('ShaderNodeVertexColor')
        layer.layer_name='ground'
        layer.location=(-355,120)
        links.new(layer.outputs['Color'],bs.inputs['Base Color'])
    if d.get('atlas'):
        sprite=nodes.new('ShaderNodeTexImage')
        sprite.image=image
        sprite.location=(-400,180)
        emission=nodes.new('ShaderNodeEmission')
        emission.location=(-70,150)
        links.new(sprite.outputs['Color'],emission.inputs['Color'])
        links.new(emission.outputs[0],nodes.get('Material Output').inputs['Surface'])
        nodes.remove(bs)
    return mat
def camera(sc,anchor,col,name,where,target,scale):
    camera=bpy.data.cameras.new(name)
    camera.type='ORTHO'
    camera.ortho_scale=scale
    camera.clip_start=.01
    camera.clip_end=100.
    cam=bpy.data.objects.new(name,camera)
    col.objects.link(cam)
    cam.parent=anchor
    cam.location=point(where)
    cam.rotation_euler=(point(target)-cam.location).to_track_quat('-Z','Y').to_euler()
    return cam

def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    sc.name='银岭站外 · 东坡北弯 | 审阅'
    sc.unit_settings.system='METRIC'
    sc.unit_settings.scale_length=1
    sc.render.threads_mode='FIXED'
    sc.render.threads=1
    sc['scope']='Review only | zero new collision, rail, or service authority'
    sc['axes']='game X Y Z maps to Blender X -Z Y'
    sc['recipe']=model['configSHA256']
    sc['survey']=model['surveySHA256']
    sc['base']=model['base']
    def create(name,locked=False):
        col=bpy.data.collections.new(name)
        col.hide_select=locked
        sc.collection.children.link(col)
        return col
    positions=create('00 | 原挂点与审阅相机',True)
    floor=create('01 | 原近景地表 · 仅作参照',True)
    station=create('02 | 原站台踏步局部 · 仅作参照',True)
    tracks=create('03 | 实走轨迹 · 默认隐藏',True)
    tracks.hide_viewport=tracks.hide_render=True
    sites={}
    for label,mat in model['anchors'].items():
        root=bpy.data.objects.new('East / '+label,None)
        root.matrix_world=convert(mat)
        root.empty_display_type='PLAIN_AXES'
        root.empty_display_size=.045
        root['site']=label
        root['frameSHA256']=next(v for v in survey['links'] if v['id']==label)['frameSHA256']
        positions.objects.link(root)
        sites[label]=root
        for lod in ('near','far'):
            c=create(collection_name(label,lod))
            c['site']=label
            c['lod']=lod
    texture=bpy.data.images.load(str(labels))
    texture.name='East / 双路标共用中文字'
    texture.pack()
    texture.filepath='//east-labels.png'
    mats={n:paint(n,d,texture) for n,d in model['materials'].items()}
    meshes={k:geo_mesh(k,d) for k,d in model['geometry'].items()}
    def add(collection,name,geo,material,kind):
        ob=bpy.data.objects.new(name,geo)
        collection.objects.link(ob)
        if not len(geo.materials):geo.materials.append(material)
        ob.material_slots[0].link='OBJECT'
        ob.material_slots[0].material=material
        ob['kind']=kind
        return ob
    add(floor,'Four / 原地形三角面',geo_mesh('ground',site['terrain']),paint('ground',{'rgb':0x879453}),'ground')
    timber=geo_mesh('structure',model['geometry']['beam'])
    ref={}
    for i,r in enumerate(site['existingStructure']):
        if r['rgb'] not in ref:ref[r['rgb']]=paint('M02 / '+r['kind'],r)
        ob=add(station,'M02 / '+r['kind']+' '+str(i),timber,ref[r['rgb']],'structure')
        ob.matrix_world=convert(r['matrix'])
    for i,walk in enumerate(site['guideTracks']):
        line=bpy.data.curves.new('Steps '+str(i+1),'CURVE')
        line.dimensions='3D'
        spline=line.splines.new('POLY')
        spline.points.add(len(walk)-1)
        for item,p in zip(spline.points,walk):item.co=(*point(p),1.)
        ob=bpy.data.objects.new(['银岭步行换乘','第二次步行','M03 东坡引导'][i],line)
        tracks.objects.link(ob)
        ob.show_in_front=True
        ob.color=[(.91,.36,.07,1),(.92,.7,.1,1),(.03,.68,.61,1)][i]
    for r in model['items']:
        col=bpy.data.collections[collection_name(r['site'],r['lod'])]
        ob=add(col,object_name(r),meshes[r['mesh']],mats[r['paint']],r['lod'])
        ob.parent=sites[r['site']]
        ob.matrix_basis=convert(r['local'])
        for key in ('site','mesh','paint','id','lod'):ob[key]=r[key]
    sc.camera=camera(sc,sites['join'],positions,'A | 接入点',(-1.58,3.94,-5.25),(.53,1.10,0),3.72)
    camera(sc,sites['bend'],positions,'B | 北弯',(.94,5.37,-5.0),(.11,1.11,0),3.10)
    middle=bpy.data.objects.new('原地表 / 双点参照',None)
    positions.objects.link(middle)
    raw=site['terrain']['positions']
    middle.location=point([(max(raw[i::3])+min(raw[i::3]))*.5 for i in range(3)])
    camera(sc,middle,positions,'C | 双点俯瞰',(0,45,.001),(0,0,0),37)
    choose(sc,'near')
    sc.render.resolution_x=660
    sc.render.resolution_y=510
    sc.render.resolution_percentage=100
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type!='VIEW_3D':continue
            space=area.spaces.active
            space.clip_start=.01
            space.clip_end=800.
            space.shading.type='SOLID'
            space.shading.color_type='TEXTURE'
            space.overlay.show_floor=False
            space.region_3d.view_location=sites['join'].matrix_world@point([.56,1.12,0])
            space.region_3d.view_distance=3.9
            space.region_3d.view_rotation=sc.camera.matrix_world.to_quaternion()
            space.region_3d.view_perspective='ORTHO'
    bpy.data.texts.new('开始 | 使用说明').write("""银岭站外与东坡北弯 · 视觉候选
每处只显示一组 near 或 far。切换时同时设置集合的显示器和相机图标。
A 含歇脚木凳，B 位于轨端外，朝西。两块牌都瞄准下一段实测路点。
双面中文字已内嵌。网格与材质跨点共享，单件改形前请使相应数据单用户化。
00 至 03 为定位、原地表、站台和实走折线参照。不可作为新几何装入游戏。
仅作审阅，未添加碰撞、交互与行车权限。修改后须重新验证净空和指向。
""")
    bpy.context.preferences.filepaths.save_version=0
    assert bpy.ops.wm.save_as_mainfile(filepath=str(blend),compress=True,check_existing=False)=={'FINISHED'}
    print('BUILT',len(bpy.data.objects),len(bpy.data.meshes),blend.stat().st_size,flush=True)
def reopen():
    assert blend.is_file() and blend.resolve()==blend
    assert bpy.ops.wm.open_mainfile(filepath=str(blend),load_ui=False)=={'FINISHED'}
    sc=bpy.context.scene
    assert not bpy.data.libraries and len(bpy.data.lights)==0
    assert not any(ob.rigid_body for ob in bpy.data.objects)
    assert sc['recipe']==proof['configSHA256'] and sc['survey']==proof['surveySHA256']
    assert sc.unit_settings.scale_length==1.
    img=next(i for i in bpy.data.images if i.name.startswith('East /'))
    assert img.packed_file and tuple(img.size)==(1024,640)
    assert hashlib.sha256(img.packed_file.data).hexdigest()==proof['atlasSHA256']
    assert len([ob for ob in bpy.data.objects if ob.get('kind')=='structure'])==len(site['existingStructure'])
    assert len([ob for ob in bpy.data.objects if ob.type=='CURVE'])==3
    for key in model['anchors']:
        near,far=(bpy.data.collections[collection_name(key,d)] for d in ['near','far'])
        assert near.hide_viewport==near.hide_render==False and far.hide_viewport==far.hide_render==True
    return sc
def tree(ob,epsilon=0.):
    vs=[ob.matrix_world@v.co for v in ob.data.vertices]
    return BVHTree.FromPolygons(vs,[tuple(f.vertices) for f in ob.data.polygons],all_triangles=True,epsilon=epsilon)
def check(sc):
    ground=next(ob for ob in bpy.data.objects if ob.get('kind')=='ground')
    assert len(ground.data.polygons)==survey['referenceTriangles']
    terrain=tree(ground)
    # Never use a contact tolerance on metrology rays.
    checks=[]
    shapes={}
    mats={}
    for lod in ('near','far'):
        choose(sc,lod)
        for link in site['links']:
            key=link['id']
            col=bpy.data.collections[collection_name(key,lod)]
            group={ob['id']:ob for ob in col.objects}
            assert not col.hide_select and not col.hide_viewport
            ref=next(r for r in proof['forms'] if r['site']==key and r['lod']==lod)
            assert len(group)==ref['parts']
            tri=0
            error=0.
            for row in model['items']:
                if row['site']!=key or row['lod']!=lod:continue
                ob=group[row['id']]
                assert ob.data.is_editable and ob.type=='MESH' and not ob.hide_select
                assert ob.data==shapes.setdefault(row['mesh'],ob.data)
                mat=ob.material_slots[0].material
                assert mat==mats.setdefault(row['paint'],mat) and mat['palette']==row['paint']
                assert ob.parent['site']==key and len(ob.data.uv_layers)==1
                expected=convert(link['matrix'])@convert(row['local'])
                error=max(error,max(abs(x-y) for a,b in zip(expected,ob.matrix_world) for x,y in zip(a,b)))
                assert len(ob.data.polygons)*3==len(model['geometry'][row['mesh']]['indices'])
                tri+=len(ob.data.polygons)
            assert error<.00008 and tri==ref['triangles']
            meshes={'terrain':terrain,**{q:tree(ob,.00002) for q,ob in group.items()}}
            edges={i:set() for i in meshes}
            for n,a in enumerate(meshes):
                for b in list(meshes)[n+1:]:
                    if meshes[a].overlap(meshes[b]):
                        edges[a].add(b)
                        edges[b].add(a)
            grounded={'foot.'+p['name'] for p in link['pads']}
            assert edges['terrain']==grounded,(key,edges['terrain'])
            reached={'terrain'}
            while True:
                nxt=reached.union(*(edges[n] for n in reached))
                if reached==nxt:break
                reached=nxt
            missing=set(meshes)-reached
            if missing:print('ISOLATED',key,{n:sorted(edges[n]) for n in missing},flush=True)
            assert not missing
            assert 'mast' in edges['foot.mast'] and 'arrow' in edges['mast']
            for sign in ('1','-1'):
                assert 'panel' in edges['legend.'+sign]
            # Check direction of the physical extremity after all basis changes.
            arrow=group['arrow']
            extent=max(v.co.x for v in arrow.data.vertices)
            ends=[v.co for v in arrow.data.vertices if abs(v.co.x-extent)<1e-6]
            assert len(ends)==2 and abs(ends[0].y+ends[1].y)<1e-6
            tip=arrow.matrix_world@((ends[0]+ends[1])*.5)
            origin=arrow.parent.matrix_world.translation
            goal=point(link['destination'])
            pointing=tip-origin
            wanted=goal-origin
            pointing.z=wanted.z=0.
            assert pointing.normalized().dot(wanted.normalized())>.99998
            # Stone soles are cut to the actual ground profile with 10 mm embedment.
            delta=0.
            samples=0
            for p in link['pads']:
                foot=group['foot.'+p['name']]
                for r in p['sample']:
                    q=point(r['point'])
                    hit=terrain.ray_cast(q+Vector((0,0,.4)),Vector((0,0,-1)),.8)[0]
                    assert hit is not None
                    delta=max(delta,abs(hit.z-q.z))
                    samples+=1
                for tri_row in p['bottom']:
                    for x,y,z in tri_row:
                        local=point((x,y-link['matrix'][13]-.01,z))
                        assert min((v.co-local).length for v in foot.data.vertices)<.00005
            assert delta<.00008,(key,delta)
            checks.append({'site':key,'lod':lod,'parts':len(group),'triangles':tri,'groundedPads':len(grounded),
               'meshContacts':sum(len(v) for v in edges.values())//2,'disconnected':len(missing),
               'maxMatrixError':round(error,9),'groundRays':samples,'maxSurfaceErrorM':round(delta,9),'tipAligned':True})
            print('CONTACTS PASS',checks[-1],flush=True)
    assert len(shapes)==len(model['geometry'])
    receipt('reopen.json',{'sha256':sha(blend),'bytes':blend.stat().st_size,'blender':bpy.app.version_string,
       'geometrySHA256':proof['geometrySHA256'],'surveySHA256':proof['surveySHA256'],'checks':checks,
       'sourceMeshes':len(shapes),'sourceMaterials':len(mats),'linkedAcrossSites':True,'sharedAtlasPacked':True,
       'sceneCameras':len(bpy.data.cameras),'recordedPaths':3,'worldScaleM':1,'gameLights':0,'newCollision':False})
    print('REOPEN PASS',len(checks),len(shapes),len(mats),flush=True)
def export(sc):
    assert (folder/'reopen.json').is_file()
    outputs=[]
    for lod in ('near','far'):
        choose(sc,lod)
        bpy.ops.object.select_all(action='DESELECT')
        parts=[]
        for key in model['anchors']:
            for orig in bpy.data.collections[collection_name(key,lod)].objects:
                # Detach the reference parent. Each instance retains its
                # actual transform in the shared world frame.
                m=orig.matrix_world.copy()
                other=orig.copy()
                other.parent=None
                other.matrix_world=m
                other.name='east_'+key+'_'+orig['id']
                sc.collection.objects.link(other)
                parts.append(other)
                other.select_set(True)
        bpy.context.view_layer.update()
        assert set(parts)==set(bpy.context.selected_objects)
        bpy.context.view_layer.objects.active=parts[0]
        dst=folder/('waymarks-'+lod+'.glb')
        assert not dst.exists()
        check=bpy.ops.export_scene.gltf(filepath=str(dst),export_format='GLB',use_selection=True,
            check_existing=False,export_yup=True,export_extras=True,export_animations=False,export_cameras=False,
            export_lights=False,export_apply=False,export_texcoords=True,export_normals=True,export_materials='EXPORT')
        assert check=={'FINISHED'} and dst.read_bytes()[:4]==b'glTF'
        outputs.append({'lod':lod,'sha256':sha(dst),'bytes':dst.stat().st_size,'parts':len(parts)})
        print('EXPORT',lod,dst.stat().st_size,flush=True)
        for ob in parts:bpy.data.objects.remove(ob,do_unlink=True)
    receipt('export.json',{'blendSHA256':sha(blend),'space':'original world, metres, +Y up','referencesIncluded':False,'outputs':outputs})
def images(sc):
    assert (folder/'reopen.json').is_file()
    sc.render.engine='CYCLES'
    sc.cycles.device='CPU'
    sc.cycles.samples=20
    sc.cycles.use_denoising=False
    sc.cycles.use_adaptive_sampling=True
    sc.cycles.adaptive_threshold=.036
    sc.cycles.sample_clamp_indirect=1.7
    sc.cycles.max_bounces=2
    sc.cycles.seed=2921
    sc.render.threads_mode='FIXED'
    sc.render.threads=1
    sc.render.resolution_percentage=100
    sc.render.film_transparent=False
    sc.render.image_settings.file_format='PNG'
    sc.render.image_settings.color_mode='RGB'
    sc.view_settings.view_transform='Standard'
    sc.world=bpy.data.worlds.new('Temporary review daylight')
    sc.world.use_nodes=True
    sc.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.51,.65,.74,1)
    sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.86
    lum=bpy.data.lights.new('Temporary review sun','SUN')
    lum.energy=3.4
    lum.angle=.28
    lum.color=(1,.92,.78)
    ob=bpy.data.objects.new('Review sun / render only',lum)
    sc.collection.objects.link(ob)
    results=[]
    choose(sc,'near')
    for key,cam,w,h in [('join','A | 接入点',660,510),('bend','B | 北弯',540,540),('trace','C | 双点俯瞰',314,660)]:
        if key=='trace':
            # The amber curve is the measured Four transfer track only. It
            # is an unsaved camera aid and never a replacement road.
            col=bpy.data.collections['03 | 实走轨迹 · 默认隐藏']
            col.hide_viewport=False
            col.hide_render=False
            for o in col.objects:o.hide_render=o.name!='银岭步行换乘'
            guide=bpy.data.objects['银岭步行换乘']
            guide.data.bevel_depth=.054
            guide.data.bevel_resolution=1
            guide.location.z=.067
            ink=bpy.data.materials.new('Temporary / recorded walk')
            ink.use_nodes=True
            nodes=ink.node_tree.nodes
            em=nodes.new('ShaderNodeEmission')
            em.inputs['Color'].default_value=(1,.49,.055,1)
            em.inputs['Strength'].default_value=1.6
            ink.node_tree.links.new(em.outputs[0],nodes.get('Material Output').inputs['Surface'])
            guide.data.materials.append(ink)
            sc.cycles.samples=9
            bpy.context.view_layer.update()
        root=bpy.data.objects['East / '+('join' if key=='trace' else key)]
        beam=(root.matrix_world.to_3x3() @ point([-2.9,5.6,-4.2])).normalized()
        ob.rotation_euler=(-beam).to_track_quat('-Z','Y').to_euler()
        sc.camera=bpy.data.objects[cam]
        sc.render.resolution_x,sc.render.resolution_y=w,h
        dst=folder/('review-'+key+'.png')
        assert not dst.exists()
        sc.render.filepath=str(dst)
        assert bpy.ops.render.render(write_still=True)=={'FINISHED'}
        assert dst.stat().st_size>6000
        results.append({'key':key,'sha256':sha(dst),'bytes':dst.stat().st_size})
        print('PREVIEW',key,dst.stat().st_size,flush=True)
    assert sha(blend)==json.loads((folder/'reopen.json').read_bytes())['sha256']
    receipt('views.json',{'view':'Blender Cycles CPU per-camera daylight, review only',
      'blendSHA256':sha(blend),'images':results,'amberTrace':'recorded transfer only, temporary visibility offset 0.067 m','browser':'NOT RUN','artReview':'HOLD'})

if mode=='build':build()
elif mode=='reopen':check(reopen())
elif mode=='glb':export(reopen())
elif mode=='views':images(reopen())
else:raise ValueError(mode)
