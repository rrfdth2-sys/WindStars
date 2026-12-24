"""Build and independently reopen the original Liora skeleton and motion library."""
import sys, pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from common import *
from toon import preview_material

FILE=BLENDS/'01_Liora_R20.blend'
GLTF=PRIVATE/'liora.glb'
DOC=GLB(GLTF)
INFO=read(PRIVATE/'inputs.json')['liora']
FPS=100

def choose_action(rig,action):
    d=rig.animation_data
    d.action=None
    for p in rig.pose.bones: p.matrix_basis=Matrix.Identity(4)
    d.action=action
    d.action_slot=action.slots[0]
    bpy.context.scene.frame_set(0)

def restore_authoring_layers(hero):
    # Blender normally imports a byte loop color layer. Preserve the source's
    # full linear range, including highlights > 1, as an editable point layer.
    m=hero.data
    primitive=DOC.prim('Liora')[0]; attributes=primitive['attributes']
    p=DOC.read(attributes['POSITION'])
    assert np.max(np.abs(coords_game(verts(m))-p))<1e-6
    loops=np.empty(len(m.loops),np.int32)
    m.loops.foreach_get('vertex_index',loops)
    assert np.array_equal(loops,DOC.read(primitive['indices']).flatten())
    old=m.color_attributes.active_color
    name=old.name
    m.color_attributes.remove(old)
    col=m.color_attributes.new(name=name,type='FLOAT_COLOR',domain='POINT')
    rgb=DOC.read(attributes['COLOR_0'])
    rgba=np.column_stack((rgb,np.ones(len(rgb)))).astype(np.float32)
    col.data.foreach_set('color',rgba.ravel())
    m.color_attributes.active_color=col
    # Split normals can be recalculated for viewing in Blender. Keep the
    # original game vectors independently editable for topology-safe export.
    normal=DOC.read(attributes['NORMAL'])
    b=(normal[:,[0,2,1]]*[1,-1,1]).astype(np.float32)
    na=m.attributes.new(name='WS_GameNormal',type='FLOAT_VECTOR',domain='POINT')
    na.data.foreach_set('vector',b.ravel())
    m.update()

def begin():
    s=init('Liora • R20 | 原始动作')
    import_file(GLTF)
    hero,rig=bpy.data.objects['Liora'],bpy.data.objects['Silver']
    cast=newcol('01  Liora • R20')
    move(hero,cast);move(rig,cast)
    rig.data.display_type='STICK'
    rig.show_in_front=False
    rig.data.show_names=False
    rig['source_sha256']=INFO['original']
    rig['motion_layer']='GLB only | no locomotion/skill code baked'
    rig['runtime_socket_source']='src/animation/sword.ts'
    rig['grip_source']='GLB node.extras + src/animation/powerGrip.ts'
    groups={name:rig.data.collections.new(name) for name in ('01 Body','02 Hands · L','03 Hands · R','04 Tail + wings','05 Sword','06 Flex')}
    for b in rig.data.bones:
        n=b.name
        k=1 if n.endswith('_L') or n=='palm-1' else 2 if n.endswith('_R') or n=='palm1' else 3 if n.startswith(('tail','wing','ribbon','fin')) else 4 if n in ['blade','scabbard'] else 5 if n.startswith('flex') else 0
        list(groups.values())[k].assign(b)
        for prop,val in DOC.nodes[n].get('extras',{}).items():b[prop]=val
    for row in INFO['clips']:
        a=bpy.data.actions[row['name']]
        a.use_fake_user=True
        a['source_clip']=row['name']
        a['seconds']=float(row['seconds'])
        a['origin']='GLB'
        a.asset_mark()
        a.asset_data.description='R20 / %s / %.2f s / %d source tracks'%(a.name,row['seconds'],len(row['tracks']))
    restore_authoring_layers(hero)
    preview=preview_material(hero.data.materials[0])
    hero.data.materials[0]=preview
    hero.data.name='Liora • original skin'
    s.frame_start=0
    s.frame_end=400
    choose_action(rig,bpy.data.actions['idle'])
    # glTF eyes face -Z in game, +Y in Blender.
    cameras=newcol('02  Review • 正侧背与细节')
    for name,eye,focus,span in [
        ('01 Front • 正面',(0,8,1.15),(0,0,1.15),4.65),
        ('02 Side • 右侧',(8,-.36,1.15),(0,-.36,1.15),4.65),
        ('03 Back • 背面',(0,-8,1.15),(0,0,1.15),4.65),
        ('04 Portrait • 面部',(.32,4,1.72),(0,0,1.64),1.05),
        ('05 Hip • 剑与鞘',(3,3,1.06),(.24,0,.98),1.8)]:
        o=camera(cameras,name,eye,focus,span)
        if not s.camera:s.camera=o
    lighting=newcol('03  Lighting • 预览')
    world=bpy.data.worlds.new('Soft daylight');world.color=(.45,.48,.54);s.world=world
    for name,loc,power,radius,rgb in [('Key',(3.4,3.1,5.6),480,4.2,(1,.9,.82)),('Fill',(-2.4,2.1,2.0),135,3.5,(.76,.89,1)),('Edge',(-1.3,-2.8,3.4),290,3,(.7,.88,1))]:
        data=bpy.data.lights.new(name,'AREA');data.energy=power;data.shape='DISK';data.size=radius;data.color=rgb
        o=bpy.data.objects.new(name,data);lighting.objects.link(o)
        o.location=loc;o.rotation_euler=(Vector((0,0,1.17))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    s.render.resolution_x=640;s.render.resolution_y=384;s.render.resolution_percentage=100
    s.render.engine='CYCLES'
    s.cycles.device='CPU';s.cycles.samples=8;s.cycles.use_denoising=False
    s.cycles.max_bounces=2;s.cycles.transparent_max_bounces=6
    note('00 · 使用说明',"""角色原件保存在 originals/liora.glb。工程与游戏的单位都是米。正面朝 Blender +Y。
选中 Silver 骨架，在动画摄影表的动作编辑器中切换动作。原动作均从 0 帧开始，每秒 100 帧。
检查时按当前动作的长度设置结束帧，或在动作编辑器中框选全部关键帧并设置预览区间。
默认 idle。动作资源已标记，可在本文件的资产浏览器筛选。原 NLA 轨道已静音，勿同时叠加。
Blade 对应 hand1 下的 blade，剑鞘为 pelvis 下的 scabbard。收剑、握拳、地面适配、眼神、眨眼和发丝由游戏实时计算。
原始动作可能显示未握剑、剑未归鞘或翅膀展开的中间姿态。这里不烘焙游戏逻辑，不把这些状态冒充原动画。
G01 预览节点组按角色源码重建日光三阶过渡和轮廓光。Silk 是保留的导出材质。
相机 01/02/03 为正面、侧面、背面。04/05 分别查验面部和剑挂点。摄像机与灯光均不参与导出。
顶点颜色保留为 FLOAT_COLOR。WS_GameNormal 为导出用游戏法线，编辑拓扑后需重新制作法线并重新验收。\n原版设备预览请在游戏隔离候选中查看。此处没有实时的技能、碰撞、角色控制或存档逻辑。
"""+'\n'.join('%-12s %5.2f s   0–%d'%(r['name'],r['seconds'],round(FPS*r['seconds'])) for r in INFO['clips']))
    view((0,-.15,1.10),3.8,(.8,8,1.4),True)
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.shading.color_type='VERTEX'
            area.spaces.active.overlay.show_bones=False
    select([rig])
    packed()
    save(FILE)

def audit():
    assert Path(bpy.data.filepath).resolve()==FILE
    s=bpy.context.scene
    hero,rig=bpy.data.objects['Liora'],bpy.data.objects['Silver']
    m=hero.data
    assert hero.parent==rig and any(x.type=='ARMATURE' and x.object==rig for x in hero.modifiers)
    assert len(m.vertices)==INFO['nodes'][0]['vertices'] and len(m.polygons)==INFO['nodes'][0]['triangles']
    assert len(m.uv_layers) and len(m.color_attributes)
    assert len(s.objects)==10 and len([x for x in s.objects if x.type=='CAMERA'])==5
    assert s.unit_settings.scale_length==1 and s.render.fps==FPS and s.render.fps_base==1
    assert set(DOC.bones())==set(rig.data.bones.keys())==set(hero.vertex_groups.keys())
    assert all(t.mute for t in rig.animation_data.nla_tracks)
    bind=aabb(coords_game(verts(m)))
    assert np.max(np.abs(np.asarray(bind)-INFO['nodes'][0]['aabb']))<1e-5
    assert rig.data.bones['blade'].parent.name=='hand1' and rig.data.bones['scabbard'].parent.name=='pelvis'
    assert np.allclose(DOC.nodes['scabbard']['translation'],[.296,-.002,-.135])
    extras=[n for n in DOC.d['nodes'] if n.get('extras')]
    for n in extras:
        for k,v in n['extras'].items():assert np.allclose(rig.data.bones[n['name']][k],v),n['name']
    error=0.; counts={n:0 for n in DOC.bones()};max_influences=0
    for v in m.vertices:
        weights=[(hero.vertex_groups[x.group].name,x.weight) for x in v.groups if x.weight>0]
        error=max(error,abs(sum(w for n,w in weights)-1))
        max_influences=max(max_influences,len(weights))
        for n,w in weights:counts[n]+=1
    assert error<1e-5 and max_influences<=4
    assert counts['blade']>0 and counts['scabbard']>0
    assert len(bpy.data.actions)==len(INFO['clips'])
    clips=[]
    for r in INFO['clips']:
        a=bpy.data.actions[r['name']]
        choose_action(rig,a)
        seconds=(a.frame_range[1]-a.frame_range[0])/FPS
        assert abs(seconds-r['seconds'])<.00001 and abs(a.frame_range[0])<1e-4
        fcs=a.layers[0].strips[0].channelbags[0].fcurves
        channels={(f.data_path.split('"')[1],f.data_path.split('.')[-1]) for f in fcs}
        expected={(n,{'rotation':'rotation_quaternion','translation':'location','scale':'scale'}[k]) for n,k in r['tracks']}
        assert channels==expected,(a.name,channels^expected)
        for f in fcs:assert f.is_valid and rig.path_resolve(f.data_path) is not None
        bounds=[]
        for t in (0,.5,1):
            f=seconds*t*FPS
            s.frame_set(int(f),subframe=f-int(f))
            ev=hero.evaluated_get(bpy.context.evaluated_depsgraph_get())
            bounds.append(aabb(coords_game(verts(ev.data))))
            assert all(np.isfinite(np.array(p.matrix)).all() for p in rig.pose.bones)
        clips.append({'clip':a.name,'seconds':round(seconds,5),'tracks':len(channels),'keyframes':sum(len(f.keyframe_points) for f in fcs),'samples':3,'heightRangeM':[round(fn(dimensions(b)[1] for b in bounds),5) for fn in [min,max]]})
    choose_action(rig,bpy.data.actions['idle'])
    data={'version':bpy.app.version_string,'source':INFO['original'],'fileSHA256':sha(FILE),'reopened':True,
         'vertices':len(m.vertices),'triangles':len(m.polygons),'joints':len(rig.data.bones),'weightGroups':len(hero.vertex_groups),
         'maxWeightSumError':error,'maxInfluences':max_influences,'gripExtras':len(extras),
         'bladeVertices':counts['blade'],'scabbardVertices':counts['scabbard'],'bindXYZmeters':dimensions(bind),
         'packed':packed(),'cameras':5,'clips':clips,'realTimeProceduresBaked':False}
    write(CHECKS/'character.json',data)
    print('REOPEN',data['vertices'],data['joints'],len(clips),data['bindXYZmeters'],error,flush=True)
    # Change only in memory. Do not save on top of the artist file.
    hero.data.materials[0]=bpy.data.materials['Silk']
    export_file(EXPORTS/'Liora_R20.blender.glb',[rig,hero],True,True)
    print('BLENDER_EXPORT',sha(EXPORTS/'Liora_R20.blender.glb'))

if __name__=='__main__':
    if 'build' in ARGS:begin()
    elif 'audit' in ARGS:audit()
    else:raise ValueError('build | audit')
