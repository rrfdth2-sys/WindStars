"""Build an editable M04 Kestrel in Blender 4.3, then reopen and export exact float streams."""
from pathlib import Path
import hashlib
import json
import math
import os
import struct
import sys
import bpy
from mathutils import Matrix, Vector

if not __debug__:
    raise RuntimeError('Checks require assertions')
job = Path(os.environ['WS_JOB']).resolve(strict=True)
source = job/'input'
target = job/'WindStars-Kestrel.blend'
read = lambda p:json.loads(p.read_bytes())
sha = lambda b:hashlib.sha256(b).hexdigest()
ref = read(source/'ref.json')
site = read(source/'aerie-forge.json')
batch = read(job/'Recipes/batch.json')
C = Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
keys = {'position':3,'color':3,'fire':1,'normal':3}
detail = ('near','far')
assert len(ref['matrices'])==144 and ref['triangles']==194 and ref['fps']==60
assert batch['scope']=='review-only'
bank = (source/'geometry.bin').read_bytes()


def game_to_blender(x,y,z):
    return x,-z,y


def blender_to_game(x,y,z):
    return x,z,-y


def streams(lod):
    p = 0
    result = {}
    for key,w in keys.items():
        n = 194*3*w*4
        buf = bank[p:p+n]
        p += n
        assert len(buf)==ref['attrs'][key]['bytes'] and sha(buf)==ref['attrs'][key]['sha256']
        if lod=='far':
            # Single source mesh. Only the paired 20-face eye discs are omitted in this optional LOD.
            stride = 3*w*4
            buf = buf[:126*stride]+buf[146*stride:174*stride]
        result[key] = list(struct.iter_unpack('<'+'f'*w,buf))
    assert p==len(bank)
    return result


def pose(frame,offset=0):
    m = ref['matrices'][frame-1]
    g = Matrix([m[i::4] for i in range(4)])
    # Subtract the ring centre in double precision before converting to local Blender units.
    g.translation = [m[12+i]-v for i,v in enumerate(site['centre'])]
    return C @ g @ Matrix.Rotation(math.radians(offset),4,'Z') @ C.transposed()


def paint():
    mat = bpy.data.materials.new(ref['material'])
    mat.use_nodes = True
    mat.use_backface_culling = False
    mat['ws_origin'] = 'M04-D enamel, linear vertex colour with fire. Review lighting only.'
    nodes,links = mat.node_tree.nodes,mat.node_tree.links
    nodes.clear()
    def node(kind,x,y,label):
        n = nodes.new('ShaderNode'+kind)
        n.location=(x,y)
        n.name=n.label=label
        return n
    rgb = node('VertexColor',-760,330,'原色 · COLOR_0')
    rgb.layer_name = 'Color'
    fire = node('Attribute',-760,-160,'发光权重 · _FIRE')
    fire.attribute_name = '_FIRE'
    ember = node('Value',-760,50,'Ember')
    ember.outputs[0].default_value = 0
    gain = node('Math',-530,60,'0.49 + 0.78 × Ember')
    gain.operation = 'MULTIPLY_ADD'
    gain.inputs[1].default_value = .78
    gain.inputs[2].default_value = .49
    links.new(ember.outputs[0],gain.inputs[0])
    scaled = node('Math',-310,-65,'权重 × 强度')
    scaled.operation = 'MULTIPLY'
    links.new(gain.outputs[0],scaled.inputs[0])
    links.new(fire.outputs['Fac'],scaled.inputs[1])
    diffuse = node('BsdfDiffuse',-80,330,'漫反射 · 原顶点色')
    links.new(rgb.outputs[0],diffuse.inputs['Color'])
    emission = node('Emission',-80,60,'珐琅 · 原发光项')
    links.new(rgb.outputs[0],emission.inputs['Color'])
    links.new(scaled.outputs[0],emission.inputs['Strength'])
    add = node('AddShader',180,250,'漫反射 + 发光')
    links.new(diffuse.outputs[0],add.inputs[0])
    links.new(emission.outputs[0],add.inputs[1])
    links.new(add.outputs[0],node('OutputMaterial',400,250,'输出').inputs[0])
    return mat


def mesh(lod,mat):
    data = streams(lod)
    n = len(data['position'])
    m = bpy.data.meshes.new('金隼 • '+lod)
    m.from_pydata([game_to_blender(*v) for v in data['position']],[],
                  [(i,i+1,i+2) for i in range(0,n,3)])
    assert not m.validate()
    m.materials.append(mat)
    m.color_attributes.new('Color','FLOAT_COLOR','POINT')
    m.attributes.new('_FIRE','FLOAT','POINT')
    m.attributes.new('WS_SourceNormal','FLOAT_VECTOR','POINT')
    for i in range(n):
        m.color_attributes['Color'].data[i].color = (*data['color'][i],1)
        m.attributes['_FIRE'].data[i].value = data['fire'][i][0]
        m.attributes['WS_SourceNormal'].data[i].vector = game_to_blender(*data['normal'][i])
    m.color_attributes.active_color_index=0
    m['ws_lod']=lod
    m['ws_usage']='original' if lod=='near' else 'optional author study only, source hides the far bird'
    m.update()
    return m


def attach(sc,collection,name,data=None,parent=None):
    obj = bpy.data.objects.new(name,data)
    collection.objects.link(obj)
    if parent:
        obj.parent=parent
    if not data:
        obj.empty_display_type='PLAIN_AXES'
        obj.empty_display_size=.23
    return obj


def build():
    assert not target.exists() and not target.is_symlink()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mat = paint()
    meshes = {level:mesh(level,mat) for level in detail}
    scenes = []
    action = None
    for number,row in enumerate(batch['variants']):
        label=row['id']
        sc = bpy.data.scenes.new(label) if number else bpy.context.scene
        sc.name=label
        scenes.append(sc)
        bpy.context.window.scene=sc
        sc.unit_settings.system='METRIC'
        sc.unit_settings.scale_length=1
        sc.render.fps=ref['fps']
        sc.frame_start,sc.frame_end=1,144
        sc['ws_id']=label
        sc['ws_source']=ref['patchCommit']
        sc['ws_scope']='review-only'
        sc['ws_recipe']=json.dumps(row,sort_keys=True)
        sc['ws_ring_xyz_m']=site['centre']
        sc['ws_original_far']='hidden'
        sc['ws_meter_axis']='game XYZ to Blender X,-Z,Y, relative to ring'
        motion=attach(sc,sc.collection,label+' • 飞行轨迹')
        motion['ws_role']='motion'
        motion.rotation_mode='QUATERNION'
        if not action:
            last=None
            for frame in range(1,145):
                transform=pose(frame)
                rotation=transform.to_quaternion()
                if last and rotation.dot(last)<0:
                    rotation.negate()
                last=rotation.copy()
                motion.location=transform.translation
                motion.rotation_quaternion=rotation
                for name in ('location','rotation_quaternion'):
                    motion.keyframe_insert(data_path=name,frame=frame)
            action=motion.animation_data.action
            action.name='M04 • 云环逐隼 | 144 samples · 60 fps'
            for curve in action.fcurves:
                for k in curve.keyframe_points:
                    k.interpolation='LINEAR'
        else:
            motion.animation_data_create().action=action
        bank_control=attach(sc,sc.collection,label+' • 侧倾修正 | −Y',None,motion)
        bank_control['ws_role']='bank'
        bank_control.rotation_euler.y=-math.radians(row['bankDeltaDeg'])
        bank_control.lock_rotation=(True,False,True)
        bank_control.lock_location=(True,True,True)
        bank_control.lock_scale=(True,True,True)
        layers = [sc.view_layers[0],sc.view_layers.new('02 • 远景预研 | Far')]
        layers[0].name='01 • 近景原模 | Near'
        layers[1].use=False
        groups=[]
        for i,lod in enumerate(detail):
            c=bpy.data.collections.new(label+(' • 原版 | Near' if not i else ' • 可选 | Far'))
            sc.collection.children.link(c)
            groups.append(c)
            obj=attach(sc,c,label+' • 金隼 '+lod,meshes[lod],bank_control)
            obj['ws_role']=lod
            obj['ws_bank_delta_deg']=row['bankDeltaDeg']
            obj['ws_runtime_approved']=False
            obj['ws_orig_material']=ref['material']
        for i,vl in enumerate(layers):
            vl.layer_collection.children[groups[1-i].name].exclude=True
        for name,at in (('滑入',1),('穿环',51),('转向',103),('飞离',144)):
            sc.timeline_markers.new(name,frame=at)
        sc.frame_set(row['frame'])
    bpy.context.window.scene=scenes[0]
    bpy.context.window.view_layer=scenes[0].view_layers[0]
    scenes[0].frame_set(batch['variants'][0]['frame'])
    sc=scenes[0]
    bpy.context.view_layer.update()
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type!='VIEW_3D':
                continue
            space=area.spaces.active
            space.overlay.show_floor=False
            space.overlay.show_axis_x=space.overlay.show_axis_y=False
            space.overlay.show_extras=False
            space.shading.type='SOLID'
            space.shading.light='STUDIO'
            space.shading.color_type='VERTEX'
            space.shading.show_object_outline=False
            space.shading.show_specular_highlight=False
            view=space.region_3d
            view.view_perspective='ORTHO'
            view.view_distance=3.85
            view.view_location=pose(batch['variants'][0]['frame']).translation
            view.view_rotation=Vector((2.5,4.3,-4.4)).to_track_quat('-Z','Y')
    bpy.data.texts.new('00 • 使用说明').write(
        '云环逐隼  |  金隼单体  |  离线审阅\n'
        '空格播放原滑翔，帧 51 穿环。数字键盘句点可聚焦所选网格。\n'
        '视图层 01 为原版，02 仅供远模审阅。原游戏远处隐藏金隼。\n'
        '在大纲中选择侧倾修正，绕本地负 Y 轴旋转。动作和网格跨场景共享。\n'
        '材质预览可调整 Ember。网格由原独立三角形组成，不要按距离合并不同颜色。\n'
        '工坊参数在 batch.json，手工修改请先另存。此工程以云环中心为局部原点。')
    bpy.data.texts.new('batch.json').write((job/'Recipes/batch.json').read_text())
    bpy.context.preferences.filepaths.save_version=0
    assert bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True,check_existing=True)=={'FINISHED'}



def evaluated_streams(m,lod):
    """Verify the reopened mesh, including face order, then encode its actual Blender data."""
    expected=streams(lod)
    assert m.is_editable and m.library is None and len(m.polygons)==(194 if lod=='near' else 154)
    assert all(tuple(f.vertices)==(3*i,3*i+1,3*i+2) for i,f in enumerate(m.polygons))
    assert len(m.vertices)==3*len(m.polygons)
    value={'position':[blender_to_game(*v.co) for v in m.vertices],
           'color':[tuple(v.color[:3]) for v in m.color_attributes['Color'].data],
           'fire':[(v.value,) for v in m.attributes['_FIRE'].data],
           'normal':[blender_to_game(*v.vector) for v in m.attributes['WS_SourceNormal'].data]}
    packed={}
    for key,w in keys.items():
        assert value[key]==expected[key],(key,lod)
        # Blender may normalize negative zero. Restore only the original sign of a zero.
        fmt='<'+w*'f'
        packed[key]=b''.join(struct.pack(fmt,*(a if a!=0 else orig for a,orig in zip(x,y,strict=True)))
                              for x,y in zip(value[key],expected[key],strict=True))
        if lod=='near':
            assert sha(packed[key])==ref['attrs'][key]['sha256']
    for i,p in enumerate(m.polygons):
        assert max(abs(a-b) for a,b in zip(p.normal,game_to_blender(*value['normal'][i*3])))<2e-5
    return packed


def glb(name,lod,raw,world):
    """One sample, local Y-up transform. glTF colour stays linear F32. _FIRE is a custom attribute."""
    world=C.transposed() @ world @ C
    rotation=world.to_quaternion().normalized()
    node=dict(name=name+'-'+lod,mesh=0,translation=list(world.translation),
              rotation=[rotation.x,rotation.y,rotation.z,rotation.w],
              extras=dict(source=ref['patchCommit'],scope='review-only',lod=lod,origin='ring centre',runtime=False))
    attributes={}
    views=[]
    accessors=[]
    buffer=bytearray()
    for key,semantic in (('position','POSITION'),('normal','NORMAL'),('color','COLOR_0'),('fire','_FIRE')):
        i=len(views)
        attributes[semantic]=i
        buf=raw[key]
        w=keys[key]
        views.append(dict(buffer=0,byteOffset=len(buffer),byteLength=len(buf),target=34962))
        accessor=dict(bufferView=i,componentType=5126,count=len(buf)//(w*4),type='SCALAR' if w==1 else 'VEC3')
        if key=='position':
            coords=list(zip(*struct.iter_unpack('<fff',buf)))
            accessor.update(min=list(map(min,coords)),max=list(map(max,coords)))
        accessors.append(accessor)
        buffer.extend(buf)
    material=dict(name=ref['material'],doubleSided=True,
                  pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=1,baseColorFactor=[1,1,1,1]),
                  extras=dict(sourceShader='M04-D Lambert enamel',attribute='_FIRE',emberDefault=0))
    doc=dict(asset=dict(version='2.0',generator='WindStars Forge Kestrel 1'),scene=0,scenes=[dict(nodes=[0])],
         nodes=[node],meshes=[dict(primitives=[dict(attributes=attributes,mode=4,material=0)])],
         materials=[material],buffers=[dict(byteLength=len(buffer))],bufferViews=views,accessors=accessors)
    j=json.dumps(doc,sort_keys=True,separators=(',',':'),allow_nan=False).encode()
    j+=b' '*(-len(j)%4)
    assert len(buffer)%4==0
    return (struct.pack('<4sII',b'glTF',2,28+len(j)+len(buffer))+struct.pack('<I4s',len(j),b'JSON')+j+
            struct.pack('<I4s',len(buffer),b'BIN\x00')+buffer)


def inspect():
    assert Path(bpy.data.filepath).resolve()==target and not target.is_symlink()
    before=sha(target.read_bytes())
    assert not bpy.data.libraries and not bpy.data.lights and not bpy.data.sounds
    assert not bpy.data.movieclips and not any(bpy.utils.blend_paths(absolute=False,packed=False))
    assert all(not t.use_module and not t.filepath for t in bpy.data.texts)
    assert json.loads(bpy.data.texts['batch.json'].as_string())==batch
    assert len(bpy.data.scenes)==len(batch['variants']) and len(bpy.data.meshes)==2
    assert len(bpy.data.materials)==1 and len(bpy.data.actions)==1
    action=bpy.data.actions[0]
    assert len(action.fcurves)==7 and all(len(curve.keyframe_points)==144 for curve in action.fcurves)
    mat=bpy.data.materials[0]
    assert mat.name==ref['material'] and mat.use_nodes and mat.is_editable and not mat.use_backface_culling
    assert any(n.type=='ATTRIBUTE' and n.attribute_name=='_FIRE' for n in mat.node_tree.nodes)
    assert any(n.type=='VERTEX_COLOR' and n.layer_name=='Color' for n in mat.node_tree.nodes)
    assert not any(o.rigid_body or o.modifiers or o.library or not o.is_editable for o in bpy.data.objects)
    pieces,raw={},{}
    for m in bpy.data.meshes:
        lod=m['ws_lod']
        assert len(m.materials)==1 and m.materials[0]==mat
        pieces[lod]=m
        raw[lod]=evaluated_streams(m,lod)
    def limits(blob):
        p=list(zip(*struct.iter_unpack('<fff',blob)))
        return [list(map(min,p)),list(map(max,p))]
    box=limits(raw['near']['position'])
    assert box==limits(raw['far']['position'])
    # Outermost primary feathers extend beyond the triangular wing panels.
    assert box==limits(bank[:ref['attrs']['position']['bytes']])
    span=box[1][0]-box[0][0]
    # Editing probes are intentionally not saved.
    vert=pieces['near'].vertices[0]
    old=vert.co.copy()
    vert.co.x+=.001
    assert abs(vert.co.x-old.x)>.0009
    vert.co=old
    socket=mat.node_tree.nodes['Ember'].outputs[0]
    assert socket.default_value==0
    socket.default_value=.5
    assert socket.default_value==.5
    socket.default_value=0
    assert evaluated_streams(pieces['near'],'near')==raw['near']
    variants=[]
    exports=job/'Export'
    exports.mkdir()
    def err(a,b):
        return max(abs(x-y) for r,s in zip(a,b) for x,y in zip(r,s))
    for row in batch['variants']:
        scene=bpy.data.scenes[row['id']]
        assert json.loads(scene['ws_recipe'])==row and scene['ws_scope']=='review-only'
        assert scene.unit_settings.scale_length==1 and scene.unit_settings.system=='METRIC'
        assert scene.render.fps==ref['fps'] and scene.frame_current==row['frame']
        assert len(scene.view_layers)==2 and len(scene.objects)==4
        bpy.context.window.scene=scene
        roles={o['ws_role']:o for o in scene.objects}
        assert roles['motion'].animation_data.action==action and roles['bank'].parent==roles['motion']
        outcome=dict(**row,glb={},maxPoseDelta=0)
        for lod,layer in zip(detail,scene.view_layers,strict=True):
            bpy.context.window.view_layer=layer
            layer.update()
            active=[o for o in layer.objects if o.type=='MESH' and o.visible_get(view_layer=layer)]
            assert active==[roles[lod]] and roles[lod].parent==roles['bank'] and roles[lod].data==pieces[lod]
            for frame in range(1,145):
                scene.frame_set(frame)
                obj=roles[lod].evaluated_get(bpy.context.evaluated_depsgraph_get())
                outcome['maxPoseDelta']=max(outcome['maxPoseDelta'],err(obj.matrix_world,pose(frame,row['bankDeltaDeg'])))
            assert outcome['maxPoseDelta']<3e-6,outcome
            scene.frame_set(row['frame'])
            world=roles[lod].evaluated_get(bpy.context.evaluated_depsgraph_get()).matrix_world.copy()
            ctrl=roles['bank']
            old=ctrl.rotation_euler.y
            ctrl.rotation_euler.y+=.03
            layer.update()
            assert err(roles[lod].matrix_world,world)>.01
            ctrl.rotation_euler.y=old
            layer.update()
            assert err(roles[lod].matrix_world,world)<2e-6
            packet=glb(row['id'],lod,raw[lod],world)
            with (exports/(row['id']+'-'+lod+'.glb')).open('xb') as f:
                f.write(packet)
            outcome['glb'][lod]=sha(packet)
        variants.append(outcome)
    assert before==sha(target.read_bytes())
    summary=dict(blender=bpy.app.version_string,blendSHA256=before,reopened=True,editable=True,externalLibraries=0,
       nearTriangles=194,farTriangles=154,spanM=round(span,6),identicalBounds=True,sharedMaterial=True,
       nearSHA256={k:sha(b) for k,b in raw['near'].items()},actionFrames=144,
       materialMeshAndPoseUndo=True,variants=variants)
    with (job/'inspection.json').open('x') as f:
        json.dump(summary,f,indent=2)
        f.write('\n')


if __name__=='__main__':
    stage,=sys.argv[sys.argv.index('--')+1:]
    {'build':build,'inspect':inspect}[stage]()
