"""Build an editable M04 Stag in Blender 4.3, then reopen and export exact float streams."""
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
target = job/'WindStars-Stag.blend'
read = lambda p:json.loads(p.read_bytes())
sha = lambda b:hashlib.sha256(b).hexdigest()
ref = read(source/'ref.json')
site = read(source/'brook-forge.json')
batch = read(job/'Recipes/batch.json')
C = Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
keys = {'position':3,'color':3,'fire':1,'normal':3}
detail = ('near','far')
info = read(source/'poses.json')
proof = read(source/'probe.json')
origin = info['origin']
sizes = dict(body=388, neck=34, head=204, far=250)
labels = dict(body='鹿身', neck='颈 · 肩关节', head='鹿首 · 枕关节', far='饮水远模')
assert len(info['motion'])==114 and len(info['feet'])==4 and batch['scope']=='review-only'
bank = (source/'geometry.bin').read_bytes()
assert sha(bank)==proof['sha256']


def game_to_blender(x,y,z):
    return x,-z,y


def blender_to_game(x,y,z):
    return x,z,-y


def streams(role):
    # The source body and far silhouette were in world coordinates. An integer
    # origin keeps all original float32 coordinates reversible, including hooves.
    p=0
    for label,count in sizes.items():
        result={}
        for key,w in keys.items():
            n=count*3*w*4
            buf=bank[p:p+n]
            p+=n
            if label!=role:
                continue
            assert sha(buf)==proof['partStreams'][label][key]
            values=list(struct.iter_unpack('<'+'f'*w,buf))
            if key=='position' and role in ('body','far'):
                values=[tuple(a-b for a,b in zip(pt,origin)) for pt in values]
            result[key]=values
        if label==role:
            return result
    raise ValueError(role)


def pose(frame,role):
    if role in ('body','far'):
        return Matrix.Identity(4)
    mat=info['motion'][frame-1][int(role=='head')]
    g=Matrix([mat[i::4] for i in range(4)])
    g.translation=[mat[12+i]-v for i,v in enumerate(origin)]
    return C @ g @ C.transposed()


def paint():
    mat = bpy.data.materials.new(proof['material'])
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
    m = bpy.data.meshes.new('溪鹿 • '+labels[lod])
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
    m['ws_part']=lod
    m['ws_usage']='original static drink' if lod=='far' else 'original near'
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


def animate(obj,role,actions):
    obj.rotation_mode='QUATERNION'
    if role=='neck':
        obj.location=pose(1,role).translation
    else:
        obj.location=game_to_blender(-.49,.61,0)
    if role in actions:
        obj.animation_data_create().action=actions[role]
        return
    last=None
    for frame in range(1,115):
        q=pose(frame,role).to_quaternion()
        if role=='head':
            q=pose(frame,'neck').to_quaternion().inverted() @ q
        if last and q.dot(last)<0:
            q.negate()
        last=q.copy()
        obj.rotation_quaternion=q
        obj.keyframe_insert(data_path='rotation_quaternion',frame=frame)
    action=obj.animation_data.action
    action.name=labels[role]+' | 60 fps'
    actions[role]=action
    for fc in action.fcurves:
        for k in fc.keyframe_points:
            k.interpolation='LINEAR'


def build():
    assert not target.exists() and not target.is_symlink()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mat=paint()
    meshes={key:mesh(key,mat) for key in sizes}
    scenes,actions=[],{}
    for i,row in enumerate(batch['variants']):
        label=row['id']
        sc=bpy.data.scenes.new(label) if i else bpy.context.scene
        sc.name=label
        scenes.append(sc)
        bpy.context.window.scene=sc
        sc.unit_settings.system='METRIC'
        sc.unit_settings.scale_length=1
        sc.render.fps=60
        sc.frame_start,sc.frame_end=1,114
        sc['ws_id']=label
        sc['ws_source']=ref['commit']
        sc['ws_scope']='review-only'
        sc['ws_recipe']=json.dumps(row,sort_keys=True)
        sc['ws_origin_xyz_m']=origin
        sc['ws_axis']='Game (X,Y,Z) minus local origin, then Blender (X,-Z,Y)'
        sc['ws_shoulder_xyz_m']=site['shoulder']
        root=attach(sc,sc.collection,label+' • 溪鹿')
        root['ws_role']='root'
        layers=[sc.view_layers[0],sc.view_layers.new('02 • 远景 | 静态饮水')]
        layers[0].name='01 • 近景 | 颈首动作'
        layers[1].use=False
        groups=[]
        for j,level in enumerate(detail):
            coll=bpy.data.collections.new(label+(' • 近景' if not j else ' • 远景'))
            sc.collection.children.link(coll)
            groups.append(coll)
            parent=root
            for role in (('body','neck','head') if not j else ('far',)):
                if role=='neck':
                    parent=body
                if role=='head':
                    parent=neck
                obj=attach(sc,coll,label+' • '+labels[role],meshes[role],parent)
                obj['ws_role']=role
                obj['ws_runtime_approved']=False
                if role=='body':
                    body=obj
                if role=='neck':
                    neck=obj
                if role in ('neck','head'):
                    animate(obj,role,actions)
        for j,vl in enumerate(layers):
            vl.layer_collection.children[groups[1-j].name].exclude=True
        for mark,at in [('饮水',1),('抬头起始',24),('原记录 · 途中',65),('抬头完成',93),('静候结束',114)]:
            sc.timeline_markers.new(mark,frame=at)
        sc.frame_set(row['frame'])
    bpy.context.window.scene=scenes[0]
    bpy.context.window.view_layer=scenes[0].view_layers[0]
    scenes[0].frame_set(batch['variants'][0]['frame'])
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
            view.view_distance=4.65
            view.view_location=Vector((0,-.5,.46))
            view.view_rotation=Vector((2.8,-5,-1.35)).to_track_quat('-Z','Y')
    bpy.data.texts.new('00 • 使用说明').write(
        '芦汀见鹿  |  原创鹿单体  |  离线审阅\n'
        '第 1 帧饮水，第 65 帧抬头途中，第 114 帧抬头完成。空格播放。\n'
        '01 近景可编辑鹿身、颈和鹿首。02 为原游戏的静态远景饮水轮廓。\n'
        '颈绕肩转，鹿首跟随颈端。动作与网格跨场景共享，单独编辑请先转为独立数据。\n'
        '原溪岸高差已反映到四蹄，另作放置需重新检查承托。没有生成地面或碰撞。\n'
        '顶点色和发光权重在网格属性中。材质节点 Ember 可调，原始工坊配方在 batch.json。')
    bpy.data.texts.new('batch.json').write((job/'Recipes/batch.json').read_text())
    bpy.context.preferences.filepaths.save_version=0
    assert bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True,check_existing=True)=={'FINISHED'}



def evaluated_streams(m,lod):
    """Verify the reopened mesh, including face order, then encode its actual Blender data."""
    expected=streams(lod)
    assert m.is_editable and m.library is None and len(m.polygons)==sizes[lod]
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
        back=packed[key]
        if lod in ('body','far') and key=='position':
            back=b''.join(struct.pack('<fff',*(x+o for x,o in zip(pt,origin))) for pt in value[key])
        assert sha(back)==proof['partStreams'][lod][key]
    for i,p in enumerate(m.polygons):
        assert max(abs(a-b) for a,b in zip(p.normal,game_to_blender(*value['normal'][i*3])))<2e-5
    return packed


def glb(row,level,raw,objects):
    """Export edited-space Y-up mesh streams, with body > neck > head parenting preserved."""
    parts=['body','neck','head'] if level=='near' else ['far']
    nodes,meshes,views,accessors=[],[],[],[]
    buffer=bytearray()
    for index,key in enumerate(parts):
        obj=objects[key]
        transform=C.transposed() @ obj.matrix_basis @ C
        q=transform.to_quaternion().normalized()
        node=dict(name=key,mesh=index,translation=list(transform.translation),rotation=[q.x,q.y,q.z,q.w],
                  extras=dict(source=ref['commit'],scope='review-only',lod=level,runtime=False))
        if index+1<len(parts):
            node['children']=[index+1]
        nodes.append(node)
        attributes={}
        for k,semantic in (('position','POSITION'),('normal','NORMAL'),('color','COLOR_0'),('fire','_FIRE')):
            i=len(views)
            attributes[semantic]=i
            buf=raw[key][k]
            w=keys[k]
            views.append(dict(buffer=0,byteOffset=len(buffer),byteLength=len(buf),target=34962))
            accessor=dict(bufferView=i,componentType=5126,count=len(buf)//(w*4),type='SCALAR' if w==1 else 'VEC3')
            if k=='position':
                coords=list(zip(*struct.iter_unpack('<fff',buf)))
                accessor.update(min=list(map(min,coords)),max=list(map(max,coords)))
            accessors.append(accessor)
            buffer.extend(buf)
        meshes.append(dict(primitives=[dict(attributes=attributes,mode=4,material=0)]))
    material=dict(name=proof['material'],doubleSided=True,
                  pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=1,baseColorFactor=[1,1,1,1]),
                  extras=dict(sourceShader='M04-D Lambert enamel',attribute='_FIRE',emberDefault=0))
    doc=dict(asset=dict(version='2.0',generator='WindStars Forge Stag 1'),scene=0,scenes=[dict(nodes=[0])],
         nodes=nodes,meshes=meshes,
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
    assert len(bpy.data.scenes)==len(batch['variants']) and len(bpy.data.meshes)==4
    assert len(bpy.data.materials)==1 and len(bpy.data.actions)==2
    for action in bpy.data.actions:
        assert len(action.fcurves)==4 and all(len(curve.keyframe_points)==114 for curve in action.fcurves)
    mat=bpy.data.materials[0]
    assert mat.name==proof['material'] and mat.use_nodes and mat.is_editable and not mat.use_backface_culling
    assert any(n.type=='ATTRIBUTE' and n.attribute_name=='_FIRE' for n in mat.node_tree.nodes)
    assert any(n.type=='VERTEX_COLOR' and n.layer_name=='Color' for n in mat.node_tree.nodes)
    assert not any(o.rigid_body or o.modifiers or o.library or not o.is_editable for o in bpy.data.objects)
    pieces,raw={},{}
    for m in bpy.data.meshes:
        lod=m['ws_part']
        assert len(m.materials)==1 and m.materials[0]==mat
        pieces[lod]=m
        raw[lod]=evaluated_streams(m,lod)
    feet=[]
    for x,y,z in info['feet']:
        foot=Vector(game_to_blender(x-origin[0],y-.018-origin[1],z-origin[2]))
        feet.append(min((v.co-foot).length for v in pieces['body'].vertices))
    assert len(feet)==4 and max(feet)<2e-5
    vert=pieces['body'].vertices[0]
    old=vert.co.copy()
    vert.co.x+=.001
    assert abs(vert.co.x-old.x)>.0009
    vert.co=old
    socket=mat.node_tree.nodes['Ember'].outputs[0]
    assert socket.default_value==0
    socket.default_value=.5
    assert socket.default_value==.5
    socket.default_value=0
    assert evaluated_streams(pieces['body'],'body')==raw['body']
    variants=[]
    exports=job/'Export'
    exports.mkdir()

    def err(a,b):
        return max(abs(x-y) for r,s in zip(a,b) for x,y in zip(r,s))
    for row in batch['variants']:
        scene=bpy.data.scenes[row['id']]
        assert json.loads(scene['ws_recipe'])==row and scene['ws_scope']=='review-only'
        assert scene.unit_settings.scale_length==1 and scene.unit_settings.system=='METRIC'
        assert scene.render.fps==60 and scene.frame_current==row['frame']
        assert len(scene.view_layers)==2 and len(scene.objects)==5
        bpy.context.window.scene=scene
        roles={o['ws_role']:o for o in scene.objects}
        for k,parent in [('neck','body'),('head','neck'),('body','root'),('far','root')]:
            assert roles[k].parent==roles[parent] and roles[k].data==pieces[k]
        outcome=dict(**row,glb={},maxPoseDelta=0)
        for level,layer in zip(detail,scene.view_layers,strict=True):
            bpy.context.window.view_layer=layer
            layer.update()
            active={o['ws_role'] for o in layer.objects if o.type=='MESH' and o.visible_get(view_layer=layer)}
            assert active==({'body','neck','head'} if level=='near' else {'far'})
            for frame in range(1,115):
                scene.frame_set(frame)
                dg=bpy.context.evaluated_depsgraph_get()
                for k in active:
                    delta=err(roles[k].evaluated_get(dg).matrix_world,pose(frame,k))
                    outcome['maxPoseDelta']=max(outcome['maxPoseDelta'],delta)
            assert outcome['maxPoseDelta']<3e-6,outcome
            scene.frame_set(row['frame'])
            if level=='near':
                layer.update()
                ctrl=roles['neck']
                for k in ('neck','head'):
                    assert roles[k].animation_data.action in list(bpy.data.actions)
                old=ctrl.rotation_quaternion.copy()
                head=roles['head'].matrix_world.copy()
                ctrl.rotation_quaternion=(old.to_matrix() @ Matrix.Rotation(.03,3,'Y')).to_quaternion()
                layer.update()
                assert err(roles['head'].matrix_world,head)>.01
                ctrl.rotation_quaternion=old
                layer.update()
                assert err(roles['head'].matrix_world,head)<2e-6
            packet=glb(row,level,raw,roles)
            with (exports/(row['id']+'-'+level+'.glb')).open('xb') as f:
                f.write(packet)
            outcome['glb'][level]=sha(packet)
        variants.append(outcome)
    assert before==sha(target.read_bytes())
    summary=dict(blender=bpy.app.version_string,blendSHA256=before,reopened=True,editable=True,externalLibraries=0,
       nearTriangles=626,farTriangles=250,farStatic=True,sharedMaterial=True,sourceStreamsVerified=16,
       hoofSamples=len(feet),maxHoofErrorM=max(feet),actionFrames=114,actionChannels=8,
       materialMeshAndPoseUndo=True,variants=variants)
    with (job/'inspection.json').open('x') as f:
        json.dump(summary,f,indent=2)
        f.write('\n')


if __name__=='__main__':
    stage,=sys.argv[sys.argv.index('--')+1:]
    {'build':build,'inspect':inspect}[stage]()
