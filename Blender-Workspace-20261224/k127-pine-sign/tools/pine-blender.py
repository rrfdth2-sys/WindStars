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
src=Path(os.environ['WS_PINE_INPUT']) if 'WS_PINE_INPUT' in os.environ else job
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
bundle=load('pine-geometry.json')
ref=load('pine-native-reference.json')
proof=load('pine-build.json')
board=src/'station-label.png'
assert sha(src/'pine-geometry.json')==proof['geometrySHA256']
assert sha(src/'pine-native-reference.json')==proof['referenceSHA256']
assert sha(board)==ref['textureSHA256'] and ref['anchor']==bundle['anchor']
assert bundle['base']=='63de75b59f15aaf1cebbc80daa60313360e010ab'
assert bundle['scope']=='isolated-visual-only' and bundle['approved'] is False
assert not bundle['pointLights'] and not bundle['collision']
blend=folder/'WindStars-Pine-South.blend'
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
def token(study):
    return study['key']+'-'+study['lod']
def coll_id(study):
    return 'Pine | '+token(study)+' | '+str(study['triangles'])+' tris'
def selected(scene,choice):
    for row in bundle['studies']:
        c=bpy.data.collections[coll_id(row)]
        c.hide_viewport=c.hide_render=token(row)!=choice
    scene['display_choice']=choice
    bpy.context.view_layer.update()
def master_matrix():
    return convert(ref['anchor']['matrix'])
def normal_errors(mesh,normals):
    # Measure in double precision. mathutils.angle uses floats near cos(0).
    def error(a,b):
        a,b=tuple(a),tuple(b)
        cosine=sum(x*y for x,y in zip(a,b))/(math.hypot(*a)*math.hypot(*b))
        return math.degrees(math.acos(max(-1.,min(1.,cosine))))
    return [error(normals[l.vertex_index],mesh.corner_normals[l.index].vector) for l in mesh.loops]

def set_pine_normals(mesh,normals,faces):
    # A nearly flat roof can fall inside the quantization range of a flat
    # corner's normal frame. Choose a better frame by joining only adjacent
    # triangles at that corner. Do not change the source normal or topology.
    def trial(smooth):
        copy=mesh.copy()
        try:
            for f in smooth:copy.polygons[f].use_smooth=True
            copy.normals_split_custom_set_from_vertices(normals)
            return normal_errors(copy,normals)
        finally:
            bpy.data.meshes.remove(copy)
    errors=trial(set())
    best,chosen=max(errors),set()
    if best>.04:
        adjacent={}
        for i,face in enumerate(faces):
            for a,b in zip(face,face[1:]+face[:1]):
                adjacent.setdefault(tuple(sorted((a,b))),set()).add(i)
        for delta in (1,2):
            group=set()
            for loop,d in enumerate(errors):
                if d<=.04:continue
                f,v=divmod(loop,3)
                a,b=faces[f][v],faces[f][(v+delta)%3]
                group.update(adjacent[tuple(sorted((a,b)))])
            angle=max(trial(group))
            if angle<best:
                best,chosen=angle,group
    for i in chosen:mesh.polygons[i].use_smooth=True
    mesh.normals_split_custom_set_from_vertices(normals)
    assert max(normal_errors(mesh,normals))<.1,mesh.name

def mesh_data(name,geo):
    points=[point(v) for v in chunks(geo['positions'],3)]
    faces=chunks(geo['indices'],3)
    m=bpy.data.meshes.new(name)
    m.from_pydata(points,[],faces)
    m.update(calc_edges=True)
    assert not m.validate(verbose=False),name
    if geo['uv']:
        uv=chunks(geo['uv'],2)
        layer=m.uv_layers.new(name='UVMap')
        for loop in m.loops:
            layer.data[loop.index].uv=uv[loop.vertex_index]
    if geo['normals']:
        norms=[point(a).normalized() for a in chunks(geo['normals'],3)]
        if name in {'Pine | '+k for k in bundle['geometry']}:set_pine_normals(m,norms,faces)
        else:m.normals_split_custom_set_from_vertices(norms)
    return m
def material(name,d,texture):
    palette={'603a2b':'R4 Cedar','9b422f':'R4 Cinnabar','c38144':'R4 Copper','294c61':'R4 Ridge',
     '35596a':'R4 Enamel','2a5365':'R4 Tile','443a29':'V2 Cage','ffc478':'V2 Amber',
     'b2eddd':'V2 Jade','ffffff':'M02 Station sign'}
    code=name.split('-')[-1]
    mat=bpy.data.materials.new(palette.get(code,'M02 original')+' | '+code)
    mat['pine_material']=name
    mat.diffuse_color=rgb(d['rgb'])
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    edges=mat.node_tree.links
    bs=nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=mat.diffuse_color
    bs.inputs['Roughness'].default_value=.58
    if code=='443a29' or code=='c38144':
        bs.inputs['Metallic'].default_value=.32
        bs.inputs['Roughness'].default_value=.39
    if d['basic']:
        lamp=nodes.new('ShaderNodeEmission')
        lamp.location=(-30,255)
        lamp.inputs['Color'].default_value=mat.diffuse_color
        lamp.inputs['Strength'].default_value=1.0
        if d['texture']:
            tex=nodes.new('ShaderNodeTexImage')
            tex.location=(-345,255)
            tex.image=texture
            edges.new(tex.outputs['Color'],lamp.inputs['Color'])
        edges.new(lamp.outputs[0],nodes.get('Material Output').inputs['Surface'])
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

def counts():
    return {'meshObjects':sum(o.type=='MESH' for o in bpy.data.objects),
        'meshes':len(bpy.data.meshes),'materials':len(bpy.data.materials),
        'lamps':sum(o.type=='LIGHT' for o in bpy.data.objects),'references':sum(o.get('kind')=='context' for o in bpy.data.objects)}

def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    sc.name='松岭南站 | Sign review'
    sc.unit_settings.system='METRIC'
    sc.unit_settings.scale_length=1.
    sc['scope']='ISOLATED ONLY / No new collision, runtime light, rail or authority'
    sc['base']=bundle['base']
    sc['input_sha256']=proof['geometrySHA256']
    sc['mapping']='game X Y Z -> Blender X -Z Y | 1 m per unit'
    sc['LOD']='one collection at a time'
    sc['original_sign']=ref['anchor']['id']
    sc.render.threads_mode='FIXED'
    sc.render.threads=1
    def collection(name,lock=False):
        c=bpy.data.collections.new(name)
        sc.collection.children.link(c)
        c.hide_select=lock
        return c
    host=collection('00 | 原牌挂点与相机',True)
    orig=collection('01 | 原牌与文字 · 仅供参照',True)
    intact=collection('01a | 原柱 · 未开槽对照',True)
    intact.hide_render=True
    intact.hide_viewport=True
    revised=collection('01b | 展示副本 · 柱顶开槽')
    floor=collection('02 | 原站台 · 仅供参照',True)
    rail=collection('03 | 原正线局部 · 仅供参照',True)
    mount=bpy.data.objects.new('M02 / 松岭南站 · 原站牌定位',None)
    host.objects.link(mount)
    mount.empty_display_type='PLAIN_AXES'
    mount.empty_display_size=.09
    mount.matrix_world=master_matrix()
    mount['nativeId']=ref['anchor']['id']
    mount['sourceHash']=proof['source']['poseSHA256']
    texture=bpy.data.images.load(str(board))
    texture.name='M02 / 松岭南站 · CPU canvas'
    texture.pack()
    texture.filepath='//station-label.png'
    assert texture.packed_file
    library={**ref['geometry'],**bundle['geometry']}
    materials={key:material(key,spec,texture) for key,spec in {**ref['materials'],**bundle['materials']}.items()}
    shapes={}
    def add(col,r,prefix,kind):
        key=r['geo']
        if key not in shapes:
            mesh=mesh_data('Pine | '+key,library[key])
            mesh.materials.append(materials[r['paint']])
            shapes[key]=mesh
        o=bpy.data.objects.new(prefix+' / '+r['name'],shapes[key])
        col.objects.link(o)
        o.parent=mount
        o.matrix_basis=convert(r['matrix'])
        o.material_slots[0].link='OBJECT'
        o.material_slots[0].material=materials[r['paint']]
        o['kind']=kind
        o['part']=r['name']
        o['meshID']=key
        o['nativePaint']=r['paint']
        return o
    for cat,col in [('sign',orig),('deck',floor),('track',rail),('joinery',revised)]:
        for r in ref['parts'][cat]:
            add(intact if r['name']=='original.post' else col,r,'M02','context')
    for row in bundle['studies']:
        k=token(row)
        col=collection(coll_id(row))
        col['recipe']=k
        col['review_only']=True
        for r in row['items']:
            add(col,r,k,k)
    sc.camera=camera(sc,mount,host,'View | Station',(-2.4,3.15,-6.4),(0,1.58,0),3.78)
    camera(sc,mount,host,'View | Lanterns',(-1.1,3.1,-3.6),(0,2.46,0),2.05)
    camera(sc,mount,host,'View | Approach',(4.7,6.1,-5.5),(-1.2,.81,-1.0),7.7)
    selected(sc,token(bundle['studies'][0]))
    sc.render.resolution_x=560
    sc.render.resolution_y=700
    sc.render.resolution_percentage=100
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type!='VIEW_3D': continue
            space=area.spaces.active
            space.clip_start=.01
            space.clip_end=800.
            space.shading.type='SOLID'
            space.shading.color_type='TEXTURE'
            space.overlay.show_floor=False
            space.region_3d.view_location=mount.matrix_world@point([0,1.57,0])
            space.region_3d.view_distance=3.25
            space.region_3d.view_rotation=sc.camera.matrix_world.to_quaternion()
            space.region_3d.view_perspective='ORTHO'
    note=bpy.data.texts.new('使用说明 | START')
    note.write("""松岭南站 · 仅供美术审阅
每次只显示一种 Pine 集合。参考物件与原站牌影像已内嵌。
默认显示独立的开槽柱顶副本。查看原柱时先关闭 01b，再开启 01a。
原始挂点为世界坐标，单位为米。切换近远层级时，请先隐藏当前版本。
相同网格为链接副本，单件改形前请先执行「使其单用户化」。
不要把原站牌、站台和正线参照再次导入游戏。
""")
    assert counts()['lamps']==0
    bpy.context.preferences.filepaths.save_version=0
    assert bpy.ops.wm.save_as_mainfile(filepath=str(blend),compress=True,check_existing=False)=={'FINISHED'}
    print('BLEND BUILD',counts(),blend.stat().st_size,flush=True)

def contacts(objects):
    # Evaluate actual triangles, not just overlapping bounding boxes. Every
    # prop must have a connected chain of contacts back to the old post.
    all_objects=[o for o in bpy.data.objects if o.get('part') in {'review.post','original.board'}]+list(objects)
    edges={}
    tree={}
    for ob in all_objects:
        key=ob['part']
        vs=[ob.matrix_basis@v.co for v in ob.data.vertices]
        tri=[tuple(f.vertices) for f in ob.data.polygons]
        assert all(len(t)==3 for t in tri)
        tree[key]=BVHTree.FromPolygons(vs,tri,all_triangles=True,epsilon=.00012)
        edges[key]=set()
    for i,name in enumerate(tree):
        for other in list(tree)[i+1:]:
            if tree[name].overlap(tree[other]):
                edges[name].add(other)
                edges[other].add(name)
    connected={'review.post'}
    while True:
        next_nodes=connected.union(*(edges[n] for n in connected))
        if connected==next_nodes:break
        connected=next_nodes
    left=set(tree)-connected
    if left:
        print('DISCONNECTED',[(k,sorted(edges[k])) for k in sorted(left)])
        raise RuntimeError('Unattached parts detected')
    assert 'mast.tenon' in edges['review.post']
    assert 'sill.bearing' in edges['mast.tenon']
    assert 'roof.timber' in edges['lintel']
    for k in edges:
        if k.startswith('lamp.lens.'):
            assert any(x.startswith('lamp.base.') for x in edges[k])
            assert any(x.startswith('lamp.hood.') for x in edges[k])
    return sum(len(e) for e in edges.values())//2

def reopen():
    assert blend.is_file() and blend.resolve()==blend
    assert bpy.ops.wm.open_mainfile(filepath=str(blend),load_ui=False)=={'FINISHED'}
    sc=bpy.context.scene
    assert sc.unit_settings.scale_length==1 and sc['input_sha256']==proof['geometrySHA256']
    assert counts()['lamps']==0 and not bpy.data.libraries
    assert counts()['references']==sum(map(len,ref['parts'].values()))
    assert not any(o.rigid_body for o in bpy.data.objects)
    img=next(i for i in bpy.data.images if i.name.startswith('M02 /'))
    assert tuple(img.size)==(256,96) and img.packed_file
    assert hashlib.sha256(img.packed_file.data).hexdigest()==ref['textureSHA256']
    anchor=next(o for o in bpy.data.objects if o.get('nativeId')==bundle['anchor']['id'])
    assert max(abs(a-b) for u,v in zip(anchor.matrix_world,master_matrix()) for a,b in zip(u,v))<.00004
    assert sum(not bpy.data.collections[coll_id(s)].hide_viewport for s in bundle['studies'])==1
    assert all(bpy.data.collections[coll_id(s)].hide_viewport==bpy.data.collections[coll_id(s)].hide_render for s in bundle['studies'])
    return sc

def inspect(sc):
    observed=[]
    for study in bundle['studies']:
        name=token(study)
        selected(sc,name)
        col=bpy.data.collections[coll_id(study)]
        pieces={o['part']:o for o in col.objects}
        assert len(pieces)==len(study['items']) and not col.hide_select
        tris=0
        xyz=[]
        shared={}
        normal_error=0.
        for r in study['items']:
            o=pieces[r['name']]
            assert o.get('kind')==name and o.type=='MESH'
            assert o.data.is_editable and not o.library and not o.hide_select
            assert o.material_slots[0].material['pine_material']==r['paint']
            if r['geo'] not in shared:
                src_norms=bundle['geometry'][r['geo']]['normals']
                normals=[point(a).normalized() for a in chunks(src_norms,3)]
                normal_error=max(normal_error,max(normal_errors(o.data,normals)))
                assert normal_error<.1,(name,normal_error)
            assert o.data==shared.setdefault(r['geo'],o.data)
            assert all(abs(x-y)<.000005 for a,b in zip(o.matrix_basis,convert(r['matrix'])) for x,y in zip(a,b))
            assert len(o.data.vertices)==len(bundle['geometry'][r['geo']]['positions'])//3
            assert len(o.data.uv_layers)
            tris+=len(o.data.polygons)
            xyz.extend(unpoint(o.matrix_world@v.co) for v in o.data.vertices)
        assert tris==study['triangles']
        world=[op(a[k] for a in xyz) for op in (min,max) for k in range(3)]
        err=max(abs(x-y) for x,y in zip(world,study['worldAABB']))
        assert err<.00008,(err,name)
        links=contacts(col.objects)
        observed.append({'choice':name,'pieces':len(pieces),'triangleCount':tris,'meshTypes':len(shared),
          'componentContacts':links,'maxNormalAngleDeg':round(normal_error,7),'detachedPieces':0,'maxWorldErrorM':round(err,9)})
        print('REOPEN',name,tris,'links',links,'err',err,flush=True)
    report={'blender':bpy.app.version_string,'sha256':sha(blend),'bytes':blend.stat().st_size,
            'sourcesPreserved':True,'geometrySHA256':proof['geometrySHA256'],'nativeFrameKept':True,'scaleM':1,
            'packedTextVerified':True,'linkedMeshData':True,'newCollision':False,'choices':observed,**counts()}
    receipt('reopen.json',report)
    print('REOPEN PASS',counts(),flush=True)

def export_glb(sc):
    assert (folder/'reopen.json').is_file()
    rows=[]
    for d in bundle['studies']:
        name=token(d)
        selected(sc,name)
        col=bpy.data.collections[coll_id(d)]
        bpy.ops.object.select_all(action='DESELECT')
        clones=[]
        for orig in col.objects:
            local=orig.matrix_basis.copy()
            ob=orig.copy()
            ob.parent=None
            ob.matrix_world=local
            ob.name='part_'+orig['part']
            sc.collection.objects.link(ob)
            clones.append(ob)
            ob.select_set(True)
        bpy.context.view_layer.update()
        bpy.context.view_layer.objects.active=clones[0]
        assert set(clones)==set(bpy.context.selected_objects)
        dst=folder/(name+'.glb')
        assert not dst.exists()
        ok=bpy.ops.export_scene.gltf(filepath=str(dst),export_format='GLB',use_selection=True,
          check_existing=False,export_yup=True,export_extras=True,export_animations=False,export_cameras=False,
          export_lights=False,export_apply=False,export_texcoords=True,export_normals=True,export_materials='EXPORT')
        assert ok=={'FINISHED'} and dst.read_bytes()[:4]==b'glTF'
        rows.append({'choice':name,'sha256':sha(dst),'bytes':dst.stat().st_size})
        for ob in clones:bpy.data.objects.remove(ob,do_unlink=True)
        print('EXPORT',name,dst.stat().st_size,flush=True)
    receipt('export.json',{'blendSHA256':sha(blend),'glb':rows,'space':'stock sign local, +Y up','referencesIncluded':False})
    print('EXPORT PASS',len(rows),flush=True)

def images(sc):
    assert (folder/'reopen.json').is_file()
    sc.render.engine='CYCLES'
    sc.cycles.device='CPU'
    sc.cycles.samples=32
    sc.cycles.use_denoising=False
    sc.cycles.use_adaptive_sampling=True
    sc.cycles.adaptive_threshold=.025
    sc.cycles.sample_clamp_indirect=1.7
    sc.cycles.max_bounces=3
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
    lum.energy=3.15
    lum.angle=.21
    lum.color=(1,.92,.78)
    ob=bpy.data.objects.new('Review sun / render only',lum)
    sc.collection.objects.link(ob)
    beam=(master_matrix().to_3x3() @ point([2.9,4.2,-3.5])).normalized()
    ob.rotation_euler=(-beam).to_track_quat('-Z','Y').to_euler()
    results=[]
    for row in bundle['studies']:
        if row['lod']!='near':continue
        selected(sc,token(row))
        use_detail=row['key']=='single'
        sc.camera=bpy.data.objects['View | Lanterns' if use_detail else 'View | Station']
        sc.render.resolution_x,sc.render.resolution_y=((620,508) if use_detail else (520,650))
        dst=folder/('view-'+row['key']+'.png')
        assert not dst.exists()
        sc.render.filepath=str(dst)
        assert bpy.ops.render.render(write_still=True)=={'FINISHED'}
        assert dst.stat().st_size>3000
        results.append({'choice':token(row),'sha256':sha(dst),'bytes':dst.stat().st_size})
        print('VIEW ',row['key'],dst.stat().st_size,flush=True)
    assert sha(blend)==json.loads((folder/'reopen.json').read_bytes())['sha256']
    receipt('views.json',{'view':'Blender Cycles CPU, single thread, review lighting only',
      'sha256':sha(blend),'images':results,'browser':'NOT RUN','artReview':'HOLD'})

if mode=='build':build()
elif mode=='reopen':inspect(reopen())
elif mode=='glb':export_glb(reopen())
elif mode=='views':images(reopen())
else:raise ValueError(mode)
