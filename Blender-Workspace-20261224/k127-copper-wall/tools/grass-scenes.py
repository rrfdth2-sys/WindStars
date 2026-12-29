"""Independent Blender view of a verified E10-B developer export laid out with Forge."""
from pathlib import Path
import bpy
import importlib.util
import math
import os
import sys
from mathutils import Vector,Euler
from mathutils.bvhtree import BVHTree

entry=importlib.util.spec_from_file_location('editing',Path(__file__).with_name('grass-blender.py'))
edit=importlib.util.module_from_spec(entry)
entry.loader.exec_module(edit)
ROOT,read,sha,dump=edit.ROOT,edit.read,edit.sha,edit.dump
phase,key=sys.argv[sys.argv.index('--')+1:]
assert key in ('brook','glade')
FOLDER=ROOT/key
doc=read(FOLDER/'review-only.json')
source=read(ROOT/'registered.json')['candidate']
proof=read(ROOT/'edit.json')
OUTPUT=FOLDER/('WindStars-Grass-'+str(doc['hostSeed'])+'.blend')
MODEL=FOLDER/'from-e10b.glb'
assert doc['entry']==key and doc['technicalOnly'] and not doc['gameExport']
assert doc['fingerprint']==source['fingerprint'] and doc['source']==source['id']
assert doc['geometrySHA256']==source['geometry'] and sha(MODEL.read_bytes())==doc['modelSHA256']
assert doc['productionRegistryBlocked'] and doc['unmodifiedNativeProject']
assert all(p['model']==source['id'] and not p['solid'] for p in doc['placements'])

def xyz(point):
    x,y,z=point[:3]
    return Vector((x,-z,y))

def add(where,name,data):
    obj=bpy.data.objects.new(name,data)
    where.objects.link(obj)
    return obj

def category(scene,name,marker):
    c=bpy.data.collections.new(name)
    scene.collection.children.link(c)
    c['ws_role']=marker
    return c

def swatch(c):
    def linear(n):
        x=n/255
        return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
    return [linear((c>>shift)&255) for shift in (16,8,0)]+[1.0]

def survey():
    ref=doc['reference']
    w,h=ref['nx'],ref['nz']
    verts=[xyz(row) for row in ref['rows']]
    assert len(verts)==w*h
    faces=[]
    for j in range(h-1):
        for i in range(w-1):
            a=j*w+i
            # Same diagonal as src/cartography/region.ts sample(), after Y-up conversion.
            faces.extend([(a,a+w,a+1),(a+1,a+w,a+w+1)])
    return verts,faces

def floor_object(coll):
    verts,faces=survey()
    data=bpy.data.meshes.new('G04 • 测绘三角面')
    data.from_pydata(verts,[],faces)
    data.update()
    colors=data.color_attributes.new(name='ForgeSurface',type='FLOAT_COLOR',domain='POINT')
    for p,row in zip(colors.data,doc['reference']['rows'],strict=True):
        p.color=swatch(row[3])
    mat=bpy.data.materials.new('G04 • 原配方地表色')
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    attr=nodes.new('ShaderNodeVertexColor')
    attr.layer_name=colors.name
    attr.location=(-510,210)
    mat.node_tree.links.new(attr.outputs['Color'],nodes['Principled BSDF'].inputs['Base Color'])
    nodes['Principled BSDF'].inputs['Roughness'].default_value=.92
    mat.diffuse_color=swatch(doc['reference']['rows'][0][3])
    data.materials.append(mat)
    obj=add(coll,'G04 • 原测绘地形局部',data)
    obj['ws_survey_reference']=True
    obj['ws_solid']=False
    obj['ws_district_digest']=doc['districtHash']
    return obj

def presentation(sc,coll,objects):
    pts=[obj.matrix_world @ p.co for obj in objects for p in obj.data.vertices]
    lo=Vector(min(p[j] for p in pts) for j in range(3))
    hi=Vector(max(p[j] for p in pts) for j in range(3))
    aim=(lo+hi)*.5
    cam=bpy.data.cameras.new('审阅相机')
    sc.camera=eye=add(coll,'林径 • 审阅相机',cam)
    cam.type='ORTHO'
    direction=Vector((.43,1,-.58) if key=='brook' else (-.2,1,-.56)).normalized()
    eye.location=aim-direction*12
    rot=direction.to_track_quat('-Z','Y')
    eye.rotation_euler=rot.to_euler()
    framed=[rot.inverted()@(point-aim) for point in pts]
    cam.ortho_scale=max(max(abs(p.x)*2,abs(p.y)*3) for p in framed)*1.25
    for screen in bpy.data.screens:
        for section in screen.areas:
            if section.type=='VIEW_3D':
                space=section.spaces.active
                space.shading.type='SOLID'
                space.shading.color_type='TEXTURE'
                space.overlay.show_floor=False
                space.overlay.show_axis_x=False
                space.overlay.show_axis_y=False
                space.region_3d.view_location=aim
                space.region_3d.view_distance=cam.ortho_scale*1.08
                space.region_3d.view_perspective='ORTHO'
                space.region_3d.view_rotation=rot
    sc.render.engine='CYCLES'
    sc.cycles.device='CPU'
    sc.cycles.samples=12
    sc.cycles.max_bounces=3
    sc.cycles.use_denoising=False
    sc.render.threads_mode='FIXED'
    sc.render.threads=1
    sc.render.resolution_x=624
    sc.render.resolution_y=416
    sc.render.resolution_percentage=100
    sc.render.image_settings.file_format='PNG'
    sc.render.filepath='//review/'+key
    sc.view_settings.view_transform='AgX'
    sc.view_settings.look='AgX - Medium High Contrast'
    world=sc.world=bpy.data.worlds.new('审阅天光')
    world.use_nodes=True
    bg=world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value=(.55,.71,.88,1)
    bg.inputs['Strength'].default_value=.6
    sun=bpy.data.lights.new('仅供审阅 • 林间日照','SUN')
    sun.energy=3.2
    sun.color=(1,.88,.72)
    sun.angle=math.radians(9.5)
    light=add(coll,'仅供审阅 • 斜阳',sun)
    light.location=aim+Vector((-3.0,-1.4,3.6))
    light.rotation_euler=(aim-light.location).to_track_quat('-Z','Y').to_euler()
    light.hide_set(True)
    eye.hide_set(True)

def build():
    assert not OUTPUT.exists() and not OUTPUT.is_symlink()
    edit.clean()
    model=edit.import_single(MODEL)
    assert edit.packed(model)==source['texture']
    assert edit.signature(model)==proof['after']
    sc=bpy.context.scene
    sc.name='技术审阅 • 林径 '+str(doc['hostSeed'])
    sc['ws_seed']=doc['hostSeed']
    sc['ws_asset_id']=source['id']
    sc['ws_fingerprint']=source['fingerprint']
    sc['ws_approval']='HOLD • E10-B developer only'
    sc['ws_model_hash']=doc['modelSHA256']
    group=category(sc,'01　风梢 • 共享网格','candidate')
    group.asset_mark()
    group.asset_data.description='待审草簇。按当前种子测绘位置摆放，移到新地点须重验叶根。'
    ground=category(sc,'02　原测绘面 • 仅供贴地','reference')
    views=category(sc,'03　审阅相机与日光','presentation')
    floor_object(ground)
    group.objects.link(model)
    for c in list(model.users_collection):
        if c!=group:
            c.objects.unlink(model)
    model.data.name='E10-B • 风梢单株'
    model.data['ws_geometry']=source['geometry']
    model.data['ws_dependency']=source['texture']
    objects=[]
    for i,(pose,seat) in enumerate(zip(doc['placements'],doc['rootContact'],strict=True)):
        obj=model if i==0 else add(group,pose['id'],model.data)
        obj.name=pose['id']
        obj['ws_asset_id']=source['id']
        obj['ws_fingerprint']=source['fingerprint']
        obj['ws_source_mesh']=doc['modelSHA256']
        obj['ws_ground_inset_m']=seat['inset']
        obj['ws_solid']=False
        obj['ws_prefab']=doc['prefab']
        obj['ws_group']=pose['group']
        obj.location=xyz(pose['at'])
        obj.rotation_mode='XYZ'
        obj.rotation_euler=(0,0,math.radians(pose['yaw']))
        obj.scale=(pose['scale'],)*3
        objects.append(obj)
    bpy.context.view_layer.update()
    group.instance_offset=sum((o.location for o in objects),Vector((0,0,0)))/len(objects)
    presentation(sc,views,objects)
    bpy.data.texts.new('01 • 来源与编辑').write(
        '工坊 G04 林径局部送审 • '+str(doc['hostSeed'])+'\n原生命令按开发候选 ID 导出。仅送审，禁止当作游戏工程导入。\n'
        +source['id']+'\n同组对象共享一个网格。单独编辑前可先 Make Single User。\n'
        +'地形是原生林径模板的真实测绘参考，使用原地表色。未加载完整地图。\n')
    bpy.data.texts.new('02 • CC0 原始许可').write((ROOT/'original'/'License_Standard.txt').read_text())
    assert 'FINISHED' in bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUT),compress=True)
    print('REVIEW BUILT',key,len(objects),sha(OUTPUT.read_bytes()))

def groups(mesh):
    parts=[{i} for i in range(len(mesh.vertices))]
    for f in mesh.polygons:
        union=set().union(*(parts[i] for i in f.vertices))
        for i in union:
            parts[i]=union
    result=set(tuple(sorted(q)) for q in parts)
    assert len(result)==9
    return result

def audit():
    sc=bpy.context.scene
    assert Path(bpy.data.filepath).resolve()==OUTPUT
    assert not bpy.data.libraries and not sc.rigidbody_world
    before=sha(OUTPUT.read_bytes())
    assert sc['ws_seed']==doc['hostSeed'] and sc['ws_asset_id']==source['id']
    assert sc['ws_model_hash']==doc['modelSHA256'] and sc['ws_fingerprint']==source['fingerprint']
    assert sc.unit_settings.system=='METRIC' and sc.unit_settings.scale_length==1
    assert len([o for o in sc.objects if o.type=='MESH'])==len(doc['placements'])+1
    assert not any(o.type=='LIGHT' and o.data.type!='SUN' for o in sc.objects)
    holder,=[c for c in sc.collection.children if c.get('ws_role')=='candidate']
    assert holder.asset_data and len(holder.objects)==len(doc['placements'])
    ref,=[o for o in sc.objects if o.get('ws_survey_reference')]
    verts,faces=survey()
    assert len(verts)==len(ref.data.vertices) and len(faces)==len(ref.data.polygons)
    for v,b in zip(verts,ref.data.vertices,strict=True):
        assert (v-(ref.matrix_world@b.co)).length<.00002
    assert [tuple(f.vertices) for f in ref.data.polygons]==faces
    bvh=BVHTree.FromPolygons([ref.matrix_world@v.co for v in ref.data.vertices],faces,all_triangles=True)
    mesh,={o.data for o in holder.objects}
    assert mesh.users==len(holder.objects) and len(mesh.materials)==1
    assert mesh.is_editable and mesh['ws_geometry']==source['geometry']
    assert edit.packed(holder.objects[0])==source['texture']
    assert edit.signature(holder.objects[0])==proof['after']
    islands=groups(mesh)
    offsets=[]
    errors=[]
    for p,seat in zip(doc['placements'],doc['rootContact'],strict=True):
        obj=holder.objects[p['id']]
        assert obj['ws_asset_id']==source['id'] and obj['ws_fingerprint']==source['fingerprint']
        assert obj['ws_source_mesh']==doc['modelSHA256'] and not obj['ws_solid']
        assert obj['ws_group']==p['group'] and obj['ws_prefab']==doc['prefab']
        assert not obj.rigid_body and not obj.modifiers
        angle=Euler((0,0,math.radians(p['yaw']))).to_matrix()
        def gap(i):
            pos=obj.matrix_world@mesh.vertices[i].co
            expected=xyz(p['at'])+angle@(mesh.vertices[i].co*p['scale'])
            errors.append((expected-pos).length)
            hit=bvh.ray_cast(pos+Vector((0,0,3)),Vector((0,0,-1)),6)[0]
            assert hit is not None
            return pos.z-hit.z
        dips=[]
        for group in islands:
            gaps=[gap(i) for i in group]
            assert min(gaps)<-.001 and max(gaps)>.08, (obj.name,min(gaps),max(gaps))
            dips.append(-min(gaps))
        assert abs(min(dips)-seat['nearest'])<.00055 and abs(max(dips)-seat['below'])<.00055
        offsets.extend(dips)
    assert max(errors)<.000025 and max(offsets)<.076
    assert before==sha(OUTPUT.read_bytes())
    r=dict(schema=1,blender=bpy.app.version_string,seed=doc['hostSeed'],id=source['id'],
        fingerprint=source['fingerprint'],geometrySHA256=source['geometry'],modelSHA256=doc['modelSHA256'],
        approval='HOLD',runtimeApproved=False,independentReopen=True,
        instanceCount=len(holder.objects),linkedMeshes=1,sharedMaterials=1,
        submittedTriangles=len(mesh.polygons)*len(holder.objects),referenceTriangles=len(faces),
        rootIntersections=len(offsets),floatingIslands=0,minBurialM=min(offsets),maxBurialM=max(offsets),
        maxPlacementErrorM=max(errors),texture=source['texture'],editorOnly=True,blendSHA256=before)
    dump(FOLDER/'reopened.json',r)
    print('COLD PASS',key,r['instanceCount'],r['rootIntersections'],r['maxPlacementErrorM'],r['blendSHA256'])

def still():
    sc=bpy.context.scene
    first=sha(OUTPUT.read_bytes())
    assert Path(bpy.data.filepath).resolve()==OUTPUT and read(FOLDER/'reopened.json')['blendSHA256']==first
    assert sc.render.threads==1 and sc.cycles.device=='CPU'
    path=FOLDER/'study.png'
    assert not path.exists() and not path.is_symlink()
    sc.render.filepath=str(path)
    assert bpy.ops.render.render(write_still=True,scene=sc.name)=={'FINISHED'}
    assert sha(OUTPUT.read_bytes())==first
    print('REVIEW STILL',key,sha(path.read_bytes()))

{'build':build,'audit':audit,'still':still}[phase]()
