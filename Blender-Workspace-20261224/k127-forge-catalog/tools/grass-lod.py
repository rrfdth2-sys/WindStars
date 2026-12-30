"""WindStars wind-grass LOD study. Blender 4.3.2, factory settings, one thread, offline."""
from pathlib import Path
import bpy
import hashlib
import json
import math
import os
import runpy
import struct
import sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree

if not __debug__:
    raise RuntimeError('Verification requires Python assertions')
os.umask(0o077)
root=Path(os.environ['WS_GRASS'])
assert root.resolve(strict=True)==root
out=root.parent/'Edit'
assert out.resolve(strict=True)==out
phase,label=sys.argv[sys.argv.index('--')+1:]
assert label in ('brook','glade')
folder=root/label
def read(p):
    assert p.is_file() and p.resolve()==p
    return json.loads(p.read_bytes())
def sha(b):
    return hashlib.sha256(b).hexdigest()
def record(p,doc):
    with p.open('x',encoding='utf8') as f:
        json.dump(doc,f,ensure_ascii=False,indent=2)
        f.write('\n')

doc=read(folder/'review-only.json')
source=read(root/'registered.json')['candidate']
proof=read(folder/'reopened.json')
seed=doc['hostSeed']
staged=folder/f'WindStars-Grass-{seed}.blend'
edited=out/staged.name
assert proof['blendSHA256']==sha(staged.read_bytes())
assert doc['entry']==label and proof['seed']==seed and doc['technicalOnly'] and not doc['gameExport']
assert proof['independentReopen'] and proof['approval']=='HOLD' and not proof['runtimeApproved']
assert proof['id']==source['id']==doc['source'] and proof['fingerprint']==source['fingerprint']==doc['fingerprint']
assert proof['texture']==source['texture'] and source['triangles']==155
assert proof['geometrySHA256']==doc['geometrySHA256']==source['geometry']
assert len({v['id'] for v in doc['placements']})==proof['instanceCount']==len(doc['placements'])
assert all(not p['solid'] and p['model']==source['id'] for p in doc['placements'])
prefix='grass-'+str(seed)
geom=runpy.run_path(str(Path(__file__).with_name('grass-reduce.py')))
def game_to_blender(p):
    return (p[0],-p[2],p[1])
def close(a,b,epsilon=1e-5):
    return len(a)==len(b) and max(abs(u-v) for u,v in zip(a,b))<epsilon
def open_file(p):
    assert p.resolve(strict=True)==p and p.is_file()
    assert 'FINISHED' in bpy.ops.wm.open_mainfile(filepath=str(p),load_ui=True,use_scripts=False)
    bpy.context.preferences.filepaths.save_version=0
    return bpy.context.scene

def source_mesh():
    # Restore linear source colors before deriving the second mesh. Blender defaults to
    # byte color on glTF import. Both levels must retain the exact original floating data.
    data=(folder/'from-e10b.glb').read_bytes()
    assert sha(data)==proof['modelSHA256']==doc['modelSHA256']
    size=struct.unpack_from('<I',data,12)[0]
    header=json.loads(data[20:20+size])
    assert len(header['meshes'])==len(header['images'])==1
    primitive,=header['meshes'][0]['primitives']
    def unpack(k,dim,fmt='f'):
        acc=header['accessors'][k]
        view=header['bufferViews'][acc['bufferView']]
        assert 'byteStride' not in view and view['buffer']==0
        assert acc['componentType']==(5126 if fmt=='f' else 5123)
        assert acc['type']==('VEC'+str(dim) if dim>1 else 'SCALAR')
        step=dim*struct.calcsize('<'+fmt)
        start=28+size+view.get('byteOffset',0)+acc.get('byteOffset',0)
        return [struct.unpack_from('<'+fmt*dim,data,start+i*step) for i in range(acc['count'])]
    attrs=primitive['attributes']
    pos=[game_to_blender(v) for v in unpack(attrs['POSITION'],3)]
    normal=[game_to_blender(v) for v in unpack(attrs['NORMAL'],3)]
    uv=[(u,1-v) for u,v in unpack(attrs['TEXCOORD_0'],2)]
    color=unpack(attrs['COLOR_0'],3)
    ids=[v[0] for v in unpack(primitive['indices'],1,'H')]
    assert len(pos)==len(normal)==len(uv)==len(color)==153 and len(ids)==465
    return pos,normal,uv,color,[tuple(ids[i:i+3]) for i in range(0,len(ids),3)]

pos,normal,uv,color,faces=source_mesh()
keep,tris,budget=geom['simplify'](pos,faces)
budget.update(geom['coverage'](pos,faces,[[keep[i] for i in f] for f in tris]))
assert len(tris)==80 and len(keep)==94 and budget['rootVertices']==22
assert budget['minIoU']>=.86 and budget['meanIoU']>=.91
assert budget['minBladeAreaRatio']>.89 and budget['maxBladeAreaRatio']<1.12
levels={'near':(list(range(153)),faces),'far':(keep,tris)}
def roles(sc):
    return {c['ws_role']:c for c in sc.collection.children if c.get('ws_role')}
def select_level(sc,lod):
    cols=roles(sc)
    for key,role in [('near','candidate'),('far','reduced')]:
        col=cols[role]
        col.hide_viewport=col.hide_render=lod!=key
    bpy.context.view_layer.update()
    return cols['candidate' if lod=='near' else 'reduced']
def material(mesh):
    mat,=mesh.materials
    assert mat.use_nodes and not mat.use_backface_culling and mat.is_editable
    image,=[q.image for q in mat.node_tree.nodes if q.type=='TEX_IMAGE']
    assert not mat.library and image.packed_file and sha(image.packed_file.data)==source['texture']
    assert tuple(image.size)==(512,512)
    return mat
def attrs(mesh,ids,name):
    if mesh.color_attributes:
        assert len(mesh.color_attributes)==1
        mesh.color_attributes.remove(mesh.color_attributes[0])
    attr=mesh.color_attributes.new(name=name,type='FLOAT_COLOR',domain='CORNER')
    mesh.color_attributes.active_color=attr
    tex=mesh.uv_layers.active
    if tex is None:
        tex=mesh.uv_layers.new(name='UVMap')
    for loop in mesh.loops:
        j=ids[loop.vertex_index]
        attr.data[loop.index].color=(*color[j],1.)
        tex.data[loop.index].uv=uv[j]
    mesh.normals_split_custom_set_from_vertices([normal[i] for i in ids])
    mesh.update()
def mesh_check(mesh,level):
    ids,tri=levels[level]
    assert len(mesh.vertices)==len(ids) and mesh.is_editable and mesh.has_custom_normals
    assert [tuple(p.vertices) for p in mesh.polygons]==tri
    assert all(close(v.co,pos[j],2e-6) for v,j in zip(mesh.vertices,ids,strict=True))
    assert all(p.area>1e-8 for p in mesh.polygons)
    a,=mesh.color_attributes
    assert a.domain=='CORNER' and a.data_type=='FLOAT_COLOR'
    for loop in mesh.loops:
        j=ids[loop.vertex_index]
        assert close(mesh.uv_layers.active.data[loop.index].uv,uv[j],1e-6)
        assert close(a.data[loop.index].color[:3],color[j],1e-6)
        assert Vector(normal[j]).normalized().dot(mesh.corner_normals[loop.index].vector)>.999
    material(mesh)

def view_check(sc, configure=False):
    # Work only with the freshly generated project. Preserve its authoring view on save,
    # otherwise a headless Blender can reset the opening view to a distant world origin.
    points=[o.matrix_world@v.co for o in roles(sc)['candidate'].objects for v in o.data.vertices]
    low=Vector(min(p[j] for p in points) for j in range(3))
    high=Vector(max(p[j] for p in points) for j in range(3))
    aim=(low+high)*.5
    cam=sc.camera
    assert cam.data.type=='ORTHO'
    active=bpy.context.screen
    assert active is not None
    views=[a.spaces.active for a in active.areas if a.type=='VIEW_3D']
    lists=[a.spaces.active for a in active.areas if a.type=='OUTLINER' and a.spaces.active.display_mode=='VIEW_LAYER']
    assert views and lists
    for panel in lists:
        if configure:
            panel.show_restrict_column_viewport=True
            panel.show_restrict_column_render=True
        assert panel.show_restrict_column_viewport and panel.show_restrict_column_render
    for space in views:
        region=space.region_3d
        assert region.view_perspective=='ORTHO'
        assert space.shading.type=='SOLID' and space.shading.color_type=='TEXTURE'
        assert (region.view_location-aim).length<.0001
        assert abs(region.view_distance-cam.data.ortho_scale*1.08)<.0001
        assert abs(region.view_rotation.dot(cam.rotation_euler.to_quaternion()))>.99999
        assert all((p-aim).length<region.view_distance for p in points)
    return dict(focused=True, ortho=True, textureView=True, visibilityControls=True)

def build():
    assert not edited.exists() and not edited.is_symlink()
    sc=open_file(staged)
    cols=roles(sc)
    near=cols['candidate']
    ref=cols['reference']
    ref.hide_select=True
    for light in list(bpy.data.lights):
        assert light.type=='SUN'
        for o in list(bpy.data.objects):
            if o.data==light:
                bpy.data.objects.remove(o,do_unlink=True)
        bpy.data.lights.remove(light)
    cols['presentation'].name='03 | 审阅相机'
    near.name='01 | 近景 · 原风梢草'
    original,={o.data for o in near.objects}
    assert all(close(v.co,pos[i]) for i,v in enumerate(original.vertices))
    assert [tuple(p.vertices) for p in original.polygons]==faces
    name=original.color_attributes[0].name
    paint=material(original)
    attrs(original,levels['near'][0],name)
    mesh_check(original,'near')
    reduced=bpy.data.meshes.new('风梢草 · 远景审阅')
    reduced.from_pydata([pos[i] for i in keep],[],tris)
    reduced.update()
    for f in reduced.polygons:
        f.use_smooth=True
    reduced.materials.append(paint)
    attrs(reduced,keep,name)
    mesh_check(reduced,'far')
    far=bpy.data.collections.new('04 | 远景 · 细节候选')
    sc.collection.children.link(far)
    far['ws_role']='reduced'
    far.asset_mark()
    far.asset_data.description='由同一待审风梢草网格简化，未登记。仅用于独立美术审阅。'
    far.instance_offset=near.instance_offset
    for j,pose in enumerate(doc['placements']):
        a=near.objects[pose['id']]
        b=bpy.data.objects.new(prefix+'.far.'+str(j),reduced)
        far.objects.link(b)
        b.matrix_world=a.matrix_world.copy()
        for level,o in [('near',a),('far',b)]:
            o.name=f'{prefix}.{level}.{j:02d}'
            o['ws_review_level']=level
            o['ws_placement']=pose['id']
            o['ws_parent_version']=source['fingerprint']
            o['ws_solid']=False
            o['ws_review_only']=True
            o['ws_member']=label
    sc['ws_scope']='review-only'
    sc['ws_near_triangles']=155
    sc['ws_far_triangles']=80
    sc['ws_registered_far']=False
    sc['ws_game_export']=False
    sc.render.threads_mode='FIXED'
    sc.render.threads=1
    bpy.data.texts.new('03 • 近远切换').write(
        '01 和 04 各显示一档。先关闭原档的显示器与相机开关，再开启另一档。\n'
        '同档共享网格，两档共用材质。远景由原网格减面，仅作审阅，未获准入。\n'
        '02 是测绘地面参照。两档导出均排除参照面和相机。修改前先另存。\n')
    select_level(sc,'near')
    bpy.ops.object.select_all(action='DESELECT')
    view_check(sc,configure=True)
    assert len(bpy.data.lights)==0 and not sc.rigidbody_world
    assert 'FINISHED' in bpy.ops.wm.save_as_mainfile(filepath=str(edited),compress=True)
    print('EDITABLE',label,len(near.objects),len(far.objects),budget,flush=True)


def evidence(sc):
    cols=roles(sc)
    assert set(cols)=={'candidate','reduced','reference','presentation'}
    assert not cols['candidate'].hide_viewport and cols['reduced'].hide_viewport
    assert not bpy.data.libraries and not len(bpy.data.lights) and not sc.rigidbody_world
    assert sc['ws_scope']=='review-only' and not sc['ws_registered_far'] and not sc['ws_game_export']
    assert sc.unit_settings.system=='METRIC' and sc.unit_settings.scale_length==1
    assert sc['ws_asset_id']==source['id'] and sc['ws_fingerprint']==source['fingerprint']
    assert sc['ws_seed']==seed and Path(bpy.data.filepath)==edited
    ground,=cols['reference'].objects
    assert ground['ws_survey_reference'] and not ground['ws_solid'] and not ground.rigid_body
    survey=doc['reference']
    ground_xyz=[ground.matrix_world@v.co for v in ground.data.vertices]
    assert all(close(a,game_to_blender(b),.00002) for a,b in zip(ground_xyz,survey['rows'],strict=True))
    w,h=survey['nx'],survey['nz']
    expected=[]
    for y in range(h-1):
        for x in range(w-1):
            i=y*w+x
            expected.extend([(i,i+w,i+1),(i+1,i+w,i+w+1)])
    assert [tuple(p.vertices) for p in ground.data.polygons]==expected
    bvh=BVHTree.FromPolygons(ground_xyz,expected,all_triangles=True)
    rows=[]
    materials=set()
    transforms={}
    for lod in levels:
        col=select_level(sc,lod)
        assert col.asset_data and not col.hide_select
        mesh,={o.data for o in col.objects}
        assert mesh.users==len(col.objects)==len(doc['placements'])
        mesh_check(mesh,lod)
        materials.add(material(mesh))
        parts=[{v.index} for v in mesh.vertices]
        for f in mesh.polygons:
            combined=set.union(*(parts[v] for v in f.vertices))
            for v in combined:
                parts[v]=combined
        parts=set(tuple(sorted(part)) for part in parts)
        assert len(parts)==9
        total=[]
        max_drift=0
        for j,(pose,seat) in enumerate(zip(doc['placements'],doc['rootContact'],strict=True)):
            obj=col.objects[f'{prefix}.{lod}.{j:02d}']
            assert obj['ws_placement']==pose['id'] and obj['ws_review_level']==lod
            assert not obj['ws_solid'] and obj['ws_review_only'] and obj['ws_parent_version']==source['fingerprint']
            assert not obj.rigid_body and not obj.modifiers and not obj.parent and not obj.hide_select
            assert not obj.hide_render and obj.visible_get()
            if lod=='near':
                transforms[j]=obj.matrix_world.copy()
            else:
                assert all(close(a,b,2e-6) for a,b in zip(obj.matrix_world,transforms[j]))
            angles=math.radians(pose['yaw'])
            c,s=math.cos(angles),math.sin(angles)
            def gap(i):
                sample=obj.matrix_world@mesh.vertices[i].co
                x,y,z=pos[levels[lod][0][i]]
                target=Vector(game_to_blender(pose['at']))+Vector((x*c-y*s,x*s+y*c,z))*pose['scale']
                nonlocal max_drift
                max_drift=max(max_drift,(sample-target).length)
                hit=bvh.ray_cast(sample+Vector((0,0,3)),Vector((0,0,-1)),6)[0]
                assert hit is not None
                return sample.z-hit.z
            burial=[]
            for island in parts:
                offsets=[gap(v) for v in island]
                assert min(offsets)<-.001 and max(offsets)>.08
                burial.append(-min(offsets))
            assert abs(min(burial)-seat['nearest'])<.00055 and abs(max(burial)-seat['below'])<.00055
            total.extend(burial)
        assert max_drift<.000025 and max(total)<.076
        rows.append(dict(lod=lod,vertexCount=len(mesh.vertices),triangles=len(mesh.polygons),
            instances=mesh.users,trianglesSubmitted=len(mesh.polygons)*mesh.users,rootHits=len(total),
            minInsetM=round(min(total),7),maxInsetM=round(max(total),7),maxPlacementErrorM=round(max_drift,8)))
    assert len(materials)==1
    assert rows[0]['rootHits']==rows[1]['rootHits']==9*proof['instanceCount']
    return rows


def export(sc,level,dest=out):
    group=select_level(sc,level)
    bpy.ops.object.select_all(action='DESELECT')
    for o in group.objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active=group.objects[0]
    assert set(bpy.context.selected_objects)==set(group.objects)
    target=dest/(prefix+'-'+level+'.glb')
    assert not target.exists() and not target.is_symlink()
    result=bpy.ops.export_scene.gltf(filepath=str(target),check_existing=False,export_format='GLB',
        use_selection=True,export_yup=True,export_texcoords=True,export_normals=True,
        export_vertex_color='MATERIAL',export_image_format='AUTO',export_materials='EXPORT',
        export_animations=False,export_cameras=False,export_lights=False,export_extras=True,
        export_skins=False,export_morph=False,export_apply=False,export_draco_mesh_compression_enable=False)
    assert 'FINISHED' in result
    return target


def audit():
    before=sha(edited.read_bytes())
    sc=open_file(edited)
    details=evidence(sc)
    for row in details:
        file=export(sc,row['lod'])
        row.update(glbSHA256=sha(file.read_bytes()),glbBytes=file.stat().st_size)
    assert sha(edited.read_bytes())==before
    record(out/(prefix+'.json'),dict(seed=seed,entry=label,blender=bpy.app.version_string,
        sourceGLB=doc['modelSHA256'],sourceFingerprint=source['fingerprint'],packedTexture=source['texture'],
        editedSHA256=before,budget=budget,output=details,openingView=view_check(sc),sharedMaterial=True,sharedMeshPerLevel=True,
        gameLights=0,collision=0,surveyExport=False,art='HOLD',studio='HOLD'))
    print('AUDIT',label,[(d['lod'],d['trianglesSubmitted'],d['rootHits']) for d in details],flush=True)

def inspect_glb(file, level):
    buf=file.read_bytes()
    assert struct.unpack_from('<4sII',buf,0)==(b'glTF',2,len(buf))
    n=struct.unpack_from('<I',buf,12)[0]
    j=json.loads(buf[20:20+n])
    assert 'uri' not in j['buffers'][0] and len(j['buffers'])==1 and len(j['images'])==1
    assert not any(k in j for k in ('extensions','animations','cameras','skins','lights'))
    assert len(j['scenes'])==len(j['materials'])==len(j['meshes'])==len(j['textures'])==1
    assert len(j['scenes'][0]['nodes'])==len(j['nodes'])==proof['instanceCount']
    assert all(node['mesh']==0 and not node.get('children') for node in j['nodes'])
    image,=j['images']
    assert image['mimeType']=='image/png' and 'uri' not in image
    descriptors=j['bufferViews']
    tex=descriptors[image['bufferView']]
    start=28+n+tex.get('byteOffset',0)
    assert sha(buf[start:start+tex['byteLength']])==source['texture']
    paint=j['materials'][0]
    assert paint['doubleSided'] and paint['pbrMetallicRoughness']['baseColorTexture']['index']==0
    primitive,=j['meshes'][0]['primitives']
    assert primitive.get('mode',4)==4 and primitive['material']==0
    fmt={'VEC2':2,'VEC3':3,'SCALAR':1}
    def array(k):
        a=j['accessors'][k]
        view=descriptors[a['bufferView']]
        assert not view.get('byteStride') and view['buffer']==0
        code={5126:'f',5123:'H'}[a['componentType']]
        row=struct.Struct('<'+code*fmt[a['type']])
        p=28+n+view.get('byteOffset',0)+a.get('byteOffset',0)
        return [row.unpack_from(buf,p+i*row.size) for i in range(a['count'])]
    attr=primitive['attributes']
    assert set(attr)=={'POSITION','NORMAL','COLOR_0','TEXCOORD_0'}
    idx,tri=levels[level]
    source_index={p:i for i,p in enumerate(pos)}
    assert len(source_index)==153
    ids=[source_index[game_to_blender(p)] for p in array(attr['POSITION'])]
    assert sorted(ids)==idx
    flat=[ids[q[0]] for q in array(primitive['indices'])]
    assert flat==[idx[j] for f in tri for j in f]
    for vertex,q,t in zip(ids,array(attr['TEXCOORD_0']),array(attr['COLOR_0']),strict=True):
        assert close(uv[vertex],(q[0],1-q[1]),.000001) and tuple(t)==tuple(color[vertex])
    drift=max(math.dist(normal[j],game_to_blender(q)) for j,q in zip(ids,array(attr['NORMAL']),strict=True))
    assert drift<.018
    expected={f'{prefix}.{level}.{i:02d}':v for i,v in enumerate(doc['placements'])}
    assert {n['name'] for n in j['nodes']}==set(expected)
    for node in j['nodes']:
        tag=node['extras']
        assert tag['ws_placement']==expected[node['name']]['id'] and tag['ws_review_level']==level
        assert tag['ws_parent_version']==source['fingerprint'] and tag['ws_review_only'] and not tag['ws_solid']
        assert ('ws_asset_id' in tag)==(level=='near')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    assert 'FINISHED' in bpy.ops.import_scene.gltf(filepath=str(file),merge_vertices=False,import_pack_images=True)
    objects=list(bpy.context.scene.objects)
    assert {o.name for o in objects}==set(expected) and len(objects)==proof['instanceCount']
    assert all(o.type=='MESH' and o.parent is None and not o.rigid_body for o in objects)
    mesh,={o.data for o in objects}
    assert len(mesh.polygons)==len(tri) and len(mesh.vertices)==len(ids)
    material(mesh)
    max_error=0
    for o in objects:
        p=expected[o.name]
        a=math.radians(p['yaw'])
        for v,i in zip(mesh.vertices,ids,strict=True):
            x,y,z=pos[i]
            target=Vector(game_to_blender(p['at']))+Vector((x*math.cos(a)-y*math.sin(a),
                x*math.sin(a)+y*math.cos(a),z))*p['scale']
            max_error=max(max_error,(o.matrix_world@v.co-target).length)
    assert max_error<.000035
    return dict(lod=level,independentImport=True,oneGeometry=True,oneTexture=True,vertexColorsExact=True,
        triangles=len(tri)*len(objects),triangleOrderExact=True,maxNormalVectorError=round(drift,8),
        maxWorldErrorM=round(max_error,8),externalFiles=0,onlyCandidate=True)

def readback():
    result=read(out/(prefix+'.json'))
    before=sha(edited.read_bytes())
    assert before==result['editedSHA256']
    scene=open_file(edited)
    assert view_check(scene)==result['openingView']
    # Repeat export in another process, from the on-disk file, before testing actual GLB import.
    cache=folder/'export-check'
    cache.mkdir(exist_ok=False)
    for row in result['output']:
        level=row['lod']
        check=export(scene,level,cache)
        live=out/check.name
        assert sha(check.read_bytes())==row['glbSHA256'] and check.read_bytes()==live.read_bytes()
    checks=[]
    for row in result['output']:
        file=out/(prefix+'-'+row['lod']+'.glb')
        checks.append(inspect_glb(file,row['lod']))
    assert sha(edited.read_bytes())==before
    record(out/(prefix+'-readback.json'),dict(seed=seed,identicalRepeatExports=2,checks=checks))
    print('GLB',label,'PASS',checks,flush=True)

def previews():
    before=sha(edited.read_bytes())
    sc=open_file(edited)
    # The sun is temporary and exists exclusively in this CPU review process.
    sun=bpy.data.lights.new('斜阳 • 离线审阅','SUN')
    sun.energy=3.2
    sun.color=(1,.88,.72)
    sun.angle=math.radians(9.5)
    o=bpy.data.objects.new('Camera light',sun)
    sc.collection.objects.link(o)
    o.rotation_euler=Vector((3,1.4,-3.6)).to_track_quat('-Z','Y').to_euler()
    sc.cycles.samples=24
    sc.cycles.device='CPU'
    sc.render.threads=1
    sc.render.threads_mode='FIXED'
    sc.render.resolution_x=600
    sc.render.resolution_y=400
    for level in levels:
        select_level(sc,level)
        img=out/(prefix+'-'+level+'.png')
        assert not img.exists()
        sc.render.filepath=str(img)
        assert 'FINISHED' in bpy.ops.render.render(write_still=True)
    assert sha(edited.read_bytes())==before

{'build':build,'audit':audit,'readback':readback,'previews':previews}[phase]()
