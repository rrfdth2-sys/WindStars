"""Build an editable, local-only derivative of the verified M04-B Blender source."""
import bpy
from mathutils import Matrix, Vector
from pathlib import Path
from hashlib import sha256
import json
import math
import os
import re
import sys

if not __debug__:
    raise RuntimeError('Assertions required')
JOB = Path(os.environ['WS_JOB']).resolve(strict=True)
TEMPLATE = Path(os.environ['WS_MINE_TEMPLATE']).resolve(strict=True)
NAME = os.environ.get('WS_EDITION','WindStars-Copper-Wall')
assert re.fullmatch('[A-Za-z0-9-]{1,55}',NAME)
TARGET = JOB/(NAME+'.blend')
AXIS = Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
CATS = {'bearing':'承岩与矿脉','timber':'木排架','lantern':'壁灯','ore':'晶簇与碎石'}
GUIDE = """WindStars    •    矿道东壁    /    M04-B

Scene 选择种子版本。各版同址，请分开查看。
View Layer 的 01 为近景，02 为远景。默认仅渲染 01。
集合中的「原岩面」来自游戏可见三角面，可单独隐藏。原地形与碰撞均不变。
资产浏览器 Current File 可复用每档组装。原点为该矿壁配方的锚点。
网格为本地共享数据。单独修改一个副本时先 Make Single User。
原始 Lamina 与 mineralLift 是逐角属性。Object Color 控制晶体色调。
场景相机与平行光只供静帧审阅。游戏灯色由原顶点数据决定，无新增点光。
游戏 XYZ 米映射到 Blender (X,−Z,Y) 米。对象保留角色、模型索引与承托。
项目和配方在文本编辑器中。工坊导入 *.project.json 后选 L-1。
原 Studio 显示区域测绘。对应的 M04-B 配方与装配数据用于本套视觉预览。
另存副本进行编辑。此文件不写回正式地图。保留美术与游戏试走复核。
"""


def coord(p):
    return Vector((p[0],-p[2],p[1]))


def matrix(a):
    return AXIS @ Matrix([a[k:k+4] for k in range(0,16,4)]).transposed() @ AXIS.transposed()


def read(p):
    return json.loads(p.read_bytes())


def sha(p):
    return sha256(p.read_bytes()).hexdigest()


def compact(v):
    return json.dumps(v,ensure_ascii=False,separators=(',',':'))


def delta(a,b):
    assert len(a)==len(b)
    return max(abs(x-y) for x,y in zip(a,b))


def vectors(values):
    return [coord(values[i:i+3]) for i in range(0,len(values),3)]


def validate_mesh(mesh,model,pivot):
    points=vectors(model['p'])
    assert mesh.is_editable and not mesh.library and len(mesh.loops)==len(points)
    assert len(mesh.polygons)*3==len(points) and all(len(f.vertices)==3 for f in mesh.polygons)
    colors=mesh.color_attributes['Lamina']
    lift=mesh.attributes['mineralLift']
    assert colors.domain==lift.domain=='CORNER'
    err,tone=0,0
    for i,loop in enumerate(mesh.loops):
        p=mesh.vertices[loop.vertex_index].co+pivot
        err=max(err,delta(p,points[i]))
        tone=max(tone,delta(colors.data[i].color[:3],[x/255 for x in model['c'][3*i:3*i+3]]),
                 abs(lift.data[i].value-model['lift'][i]))
    assert err<2e-6 and tone<2e-6,(mesh.name,err,tone)
    return err,tone


def prepare(data):
    # Append only the original east wall objects, never link the template.
    needed={'B.'+layer+'.'+row['tag']:row for layer,rows in zip(('near','far'),data['control']['cuts']) for row in rows}
    assert len(needed)==49
    with bpy.data.libraries.load(str(TEMPLATE),link=False) as (pool,take):
        assert set(needed)<=set(pool.objects)
        take.objects=sorted(needed)
    meshes={}
    materials=set()
    errors=[0]
    for obj in take.objects:
        row=needed[obj.name]
        mesh=obj.data
        assert obj.type=='MESH' and obj.parent['tile']=='copper-slit'
        assert len(mesh.materials)==1
        materials.add(mesh.materials[0])
        transform=matrix(row['matrix'])
        source=data['models'][row['key']]
        # Avoid magnifying translation roundoff through the inverse of a
        # thin crystal's nonuniform scale. Use actual matching face corners.
        pivot=coord(source['p'][:3])-mesh.vertices[mesh.loops[0].vertex_index].co
        assert delta(obj.color[:3],row['tint'])<1e-6
        if row['tag'].startswith(('cut-prism.','broken-spall.')):
            assert pivot.length<1e-6
            pivot=Vector((0,0,0))
        e=max(delta(a,b) for a,b in zip(obj.matrix_basis,transform @ Matrix.Translation(pivot)))
        assert e<2e-6,(obj.name,e)
        errors.extend(validate_mesh(mesh,source,pivot))
        if row['key'] not in meshes:
            meshes[row['key']]=(mesh,pivot)
        mesh['ws_origin']='M04-B / verified original mesh'
        mesh['ws_key']=row['key']
    material,=materials
    assert material.name.startswith('M04-B') and material.use_nodes
    assert {n.layer_name for n in material.node_tree.nodes if n.type=='VERTEX_COLOR'}=={'Lamina'}
    assert {n.attribute_name for n in material.node_tree.nodes if n.type=='ATTRIBUTE'}=={'mineralLift'}
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o,do_unlink=True)
    print('VERIFIED TEMPLATE',len(needed),len(meshes),'max geometry/color delta',max(errors))
    return meshes,material


def geometry(key,model,material):
    points=vectors(model['p'])
    vertex={}
    loops=[]
    for pt in points:
        k=tuple(pt)
        loops.append(vertex.setdefault(k,len(vertex)))
    pivot=sum(map(Vector,vertex),Vector())/len(vertex)
    if model['name'] in ('cut-prism','broken-spall'):
        pivot=Vector()
    mesh=bpy.data.meshes.new(model['name'])
    mesh.from_pydata([Vector(x)-pivot for x in vertex],[],[loops[i:i+3] for i in range(0,len(loops),3)])
    mesh.update()
    assert not mesh.validate(verbose=False)
    rgba=[]
    for i in range(0,len(model['c']),3):
        rgba.extend(x/255 for x in model['c'][i:i+3])
        rgba.append(1)
    color=mesh.color_attributes.new(name='Lamina',type='FLOAT_COLOR',domain='CORNER')
    color.data.foreach_set('color',rgba)
    lift=mesh.attributes.new(name='mineralLift',type='FLOAT',domain='CORNER')
    lift.data.foreach_set('value',model['lift'])
    mesh.materials.append(material)
    mesh['ws_key']=key
    mesh['ws_origin']='Four / '+model['role']
    validate_mesh(mesh,model,pivot)
    return mesh,pivot


def add(coll,name,block):
    obj=bpy.data.objects.new(name,block)
    coll.objects.link(obj)
    return obj


def group(parent,name,tag):
    c=bpy.data.collections.new(name)
    c.color_tag='COLOR_%02d'%tag
    parent.children.link(c)
    return c


def category(row):
    if row['origin']=='fitMine':
        return 'timber'
    if row['role'] in ('lens','brass','bracket'):
        return 'lantern'
    if row['role'] in ('quartz','spall'):
        return 'ore'
    return 'bearing'


def embed(name,value):
    item=bpy.data.texts.new(name)
    item.write(value)
    item.use_module=False


def review(scene,coll,stamp,datum):
    scene.unit_settings.system='METRIC'
    scene.unit_settings.scale_length=1.0
    scene.unit_settings.length_unit='METERS'
    scene.render.engine='CYCLES'
    scene.cycles.device='CPU'
    scene.cycles.samples=12
    scene.cycles.max_bounces=3
    scene.cycles.use_denoising=False
    scene.render.threads_mode='FIXED'
    scene.render.threads=1
    scene.render.resolution_x=864
    scene.render.resolution_y=432
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.render.filepath='//review/'+scene['ws_name']
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    world=scene.world=bpy.data.worlds.new(stamp+' • 岩窟天光')
    world.use_nodes=True
    sky=world.node_tree.nodes['Background']
    sky.inputs['Color'].default_value=(.105,.166,.243,1)
    sky.inputs['Strength'].default_value=.34
    aim=datum @ coord([0,2.49,.38])
    lens=bpy.data.cameras.new(stamp+' • East')
    lens.type='ORTHO'
    lens.ortho_scale=7.28
    scene.camera=cam=add(coll,stamp+' • 东壁审阅',lens)
    cam.location=datum @ coord([-.72,3.06,8.2])
    cam.rotation_euler=(aim-cam.location).to_track_quat('-Z','Y').to_euler()
    for label,rgb,power,location in [
        ('折光',(.56,.85,1),2.1,(3.6,7.2,3.2)),
        ('暖光',(1,.72,.43),1.35,(-4.8,4.3,2.8))]:
        sun=bpy.data.lights.new(stamp+' • '+label,'SUN')
        sun.energy=power
        sun.color=rgb
        sun.angle=math.radians(15)
        obj=add(coll,stamp+' • '+label,sun)
        obj.location=datum @ coord(location)
        obj.rotation_euler=(aim-obj.location).to_track_quat('-Z','Y').to_euler()
        obj['ws_review_only']=True


def construct(data):
    assert not TARGET.exists() and not TARGET.is_symlink()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bank,material=prepare(data)
    material['ws_runtime_ramp']=[84,161,239]
    material['ws_preview']='Original M04-B artist material. Three uses the original stepped ramp.'
    embed('00 • 使用说明',GUIDE)
    scenes=[]
    for i,case in enumerate(data['cases']):
        stamp=chr(65+i)
        name=case['name']
        seed=case['seed']
        assert re.fullmatch('[a-z][a-z0-9-]{1,23}',name)
        path=JOB/name
        scene=bpy.data.scenes.new(name) if i else bpy.context.scene
        scenes.append(scene)
        bpy.context.window.scene=scene
        scene.name=stamp+'  东壁矿灯  /  '+str(seed)
        scene['ws_name']=name
        scene['ws_host']='miners-loop / copper-slit / L-1'
        scene['ws_seed']=seed
        scene['ws_density']=case['density']
        scene['ws_base']=data['base']
        scene['ws_template']=data['template']
        scene['ws_project_sha256']=case['projectFile']
        scene['ws_recipe_sha256']=case['recipeHash']
        scene['ws_district_sha256']=case['districtHash']
        scene['ws_axis']='game (x,y,z) m → Blender (x,-z,y) m'
        scene['ws_status']='visual only • NEEDS_GAME'
        scene['ws_rack']=compact(case['rack'])
        scene['ws_contacts']=compact(case['contacts'])
        for kind,file,expected in [('project','studio-export.project.json',case['projectFile']),
                                   ('recipe','wall.recipe.json',case['recipeHash'])]:
            assert sha(path/file)==expected
            embed(name+'.'+kind+'.json',(path/file).read_text(encoding='utf-8'))
        datum=matrix(case['matrix'])
        def instance(target,row,layer,anchor,support):
            key=row['key']
            if key not in bank:
                bank[key]=geometry(key,data['models'][key],material)
            mesh,pivot=bank[key]
            obj=add(target,stamp+' • '+layer+' • '+row['tag'],mesh)
            obj.parent=anchor
            obj.matrix_basis=matrix(row['matrix']) @ Matrix.Translation(pivot)
            obj.color=(*row['tint'],1)
            obj['ws_part']=row['tag']
            obj['ws_kind']=row['role']
            obj['ws_source']=row['origin']
            obj['ws_lod']=layer
            obj['ws_support']=support
            obj['ws_pivot']=list(pivot)
            obj['ws_collision']='existing geology only'
            obj['ws_id']='copper-slit/'+layer+'/'+row['tag']
            return obj
        host=group(scene.collection,stamp+'  03  原岩面 • 参考',8)
        ref=instance(host,case['wall'],'reference',None,'network/geology')
        ref.matrix_world=datum @ ref.matrix_basis
        ref.hide_select=True
        by_lod={}
        for layer in case['levels']:
            lvl=layer['stats']['name']
            near=lvl=='near'
            c=group(scene.collection,stamp+('  01  近景 • 细部' if near else '  02  远景 • 轮廓'),4 if near else 5)
            by_lod[lvl]=c
            c['ws_lod']=lvl
            c['ws_seed']=seed
            c['ws_copper_wall']=name
            c.instance_offset=datum.translation
            c.asset_mark()
            c.asset_data.description=f'M04-B · 矿道东壁 · {seed} · {lvl} · 使用原墙面锚点'
            for tag in ['WindStars','M04-B',lvl,'矿灯','晶簇','木排架']:
                c.asset_data.tags.new(tag)
            anchor=add(c,stamp+' • '+lvl+' • 壁面锚点',None)
            anchor.empty_display_type='PLAIN_AXES'
            anchor.empty_display_size=.18
            anchor.matrix_world=datum
            anchor['ws_origin']=case['anchor']
            anchor['ws_lod_metres']=case['lod']
            anchor['ws_host']='copper-slit'
            sections={k:group(c,stamp+' • '+lvl+' • '+label,tag)
                      for (k,label),tag in zip(CATS.items(),(8,3,2,5))}
            supports=dict(layer['chain'])
            for row in layer['rows']:
                support=supports.get(row['tag'])
                if row['role']=='vein':
                    support='old-wall / 3 mm surface inlay'
                if row['tag'].startswith('lamp-fin'):
                    support=supports['fin-left']+' + '+supports['fin-right']
                assert support,row['tag']
                instance(sections[category(row)],row,lvl,anchor,support)
        lights=group(scene.collection,stamp+'  90  静帧相机与灯光',7)
        review(scene,lights,stamp,datum)
        default=scene.view_layers[0]
        default.name='01 近景 • Near'
        other=scene.view_layers.new('02 远景 • Far')
        default.layer_collection.children[by_lod['far'].name].exclude=True
        other.layer_collection.children[by_lod['near'].name].exclude=True
        other.use=False
        default.update()
        other.update()
    bpy.context.window.scene=scenes[0]
    bpy.context.window.view_layer=scenes[0].view_layers[0]
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type!='VIEW_3D':
                continue
            space=area.spaces.active
            space.overlay.show_extras=False
            space.overlay.show_relationship_lines=False
            space.overlay.show_floor=False
            space.overlay.show_axis_x=space.overlay.show_axis_y=False
            space.shading.type='SOLID'
            space.shading.color_type='VERTEX'
            space.shading.light='STUDIO'
            space.shading.show_cavity=True
            space.shading.show_object_outline=False
            space.region_3d.view_location=datum @ coord([0,2.53,.35])
            space.region_3d.view_distance=7.6
            space.region_3d.view_perspective='CAMERA'
            space.region_3d.view_camera_zoom=8
    bpy.data.orphans_purge(do_recursive=True)
    bpy.context.preferences.filepaths.save_version=0
    assert bpy.ops.wm.save_as_mainfile(filepath=str(TARGET),check_existing=False,
                                       relative_remap=False,compress=True)=={'FINISHED'}
    print('SAVED',TARGET.name,TARGET.stat().st_size,sha(TARGET))


def verify(data):
    assert Path(bpy.data.filepath).resolve()==TARGET
    first=sha(TARGET)
    assert len(bpy.data.scenes)==len(data['cases']) and not bpy.data.libraries
    assert not bpy.data.movieclips and not bpy.data.sounds
    assert not any(o.type=='LIGHT' and o.data.type!='SUN' for o in bpy.data.objects)
    assert all(not t.use_module and not t.filepath for t in bpy.data.texts)
    assert not [i for i in bpy.data.images if i.source=='FILE']
    assert len(bpy.data.materials)==1
    material=bpy.data.materials[0]
    assert material.use_nodes and material.is_editable
    assert material['ws_runtime_ramp'].to_list()==[84,161,239]
    assert any(n.type=='VERTEX_COLOR' and n.layer_name=='Lamina' for n in material.node_tree.nodes)
    assert any(n.type=='ATTRIBUTE' and n.attribute_name=='mineralLift' for n in material.node_tree.nodes)
    assert len([c for c in bpy.data.collections if c.asset_data])==2*len(data['cases'])
    links={}
    unique={}
    scopes={}
    stats=[]
    for scene,case in zip(bpy.data.scenes,data['cases'],strict=True):
        name=case['name']
        assert scene['ws_name']==name and scene['ws_seed']==case['seed']
        assert scene['ws_project_sha256']==case['projectFile'] and scene['ws_recipe_sha256']==case['recipeHash']
        assert scene.unit_settings.system=='METRIC' and scene.unit_settings.scale_length==1
        assert scene.camera and scene.render.threads==1 and scene.cycles.device=='CPU'
        for kind,source in [('project','studio-export.project.json'),('recipe','wall.recipe.json')]:
            assert json.loads(bpy.data.texts[name+'.'+kind+'.json'].as_string())==read(JOB/name/source)
        bpy.context.window.scene=scene
        for layer,level in zip(scene.view_layers,case['levels'],strict=True):
            bpy.context.window.view_layer=layer
            layer.update()
            mode=level['stats']['name']
            dg=bpy.context.evaluated_depsgraph_get()
            rows={r['tag']:r for r in [*level['rows'],case['wall']]}
            visible={e.original['ws_part']:e for e in dg.objects if e.type=='MESH' and e.original.visible_get(view_layer=layer)}
            assert set(rows)==set(visible)
            assert len(visible)==1+level['stats']['meshes']
            assert len([o for o in layer.objects if o.type=='MESH'])==len(rows)
            errors=[0]
            tones=[0]
            tris=0
            reused=0
            for tag,e in visible.items():
                original=e.original
                mesh=original.data
                row=rows[tag]
                key=row['key']
                assert mesh.is_editable and not mesh.library and not original.modifiers and not original.constraints
                assert mesh['ws_key']==key and original['ws_source']==row['origin']
                assert original['ws_support'] and original['ws_lod'] in ('reference',mode)
                assert mesh.materials[0]==material and len(mesh.materials)==1
                assert links.setdefault(key,mesh)==mesh
                scopes.setdefault(key,set()).add(name)
                pivot=Vector(original['ws_pivot'])
                if key not in unique:
                    unique[key]=validate_mesh(mesh,data['models'][key],pivot)
                err,col=unique[key]
                errors.append(err)
                tones.extend([col,delta(original.color[:3],row['tint'])])
                expected=matrix(case['matrix']) @ matrix(row['matrix']) @ Matrix.Translation(pivot)
                errors.append(max(delta(a,b) for a,b in zip(e.matrix_world,expected)))
                pts=[e.matrix_world @ v.co for v in e.data.vertices]
                game=[(p.x,p.z,-p.y) for p in pts]
                actual=[[fn(a) for a in zip(*game)] for fn in (min,max)]
                errors.extend(delta(a,b) for a,b in zip(actual,row['worldBox']))
                if tag!='rock-reference':
                    tris+=len(e.data.polygons)
                    if mesh['ws_origin'].startswith('M04-B'):
                        reused+=1
            assert tris==level['stats']['triangles'] and max(errors)<.00003 and max(tones)<2e-6
            stats.append(dict(name=name,level=mode,triangles=tris,referenceTriangles=len(visible['rock-reference'].data.polygons),
                meshes=len(visible)-1,objectsUsingAppendedTemplate=reused,maxSpatialErrorM=max(errors),maxColorError=max(tones)))
    assert first==sha(TARGET)
    assert len(links)==len(bpy.data.meshes)
    assert all(links[key].users>=2 for key in links if data['models'][key]['name'] in ('cut-prism','broken-spall'))
    cross=sum(len(seen)>1 for seen in scopes.values())
    if len(stats)>2:
        assert cross>=4
    receipt=dict(schema=1,version=bpy.app.version_string,blendBytes=TARGET.stat().st_size,blendSHA256=first,
        reopened=True,templateVerifiedObjects=49,sharedModelKeys=cross,linkedMeshBlocks=sum(m.users>1 for m in links.values()),
        dataBlocks=len(links),materialCount=len(bpy.data.materials),assetCollections=2*len(data['cases']),
        gamePointLightsAdded=0,usesExternalAssets=False,editable=True,embeddedStudioDownloads=True,embeddedRecipes=True,
        metric=True,axis='(X,Y,Z) -> (X,-Z,Y)',levels=stats)
    dest=JOB/(NAME+'.audit.json')
    if dest.exists():
        assert read(dest)==receipt
    else:
        with dest.open('x') as f:
            json.dump(receipt,f,indent=2)
            f.write('\n')
    print('REOPEN PASS',first,len(stats),cross,len(links),max(m['maxSpatialErrorM'] for m in stats))


def stills(data):
    assert Path(bpy.data.filepath).resolve()==TARGET
    first=sha(TARGET)
    assert first==read(JOB/(NAME+'.audit.json'))['blendSHA256']
    for scene in bpy.data.scenes:
        bpy.context.window.scene=scene
        bpy.context.window.view_layer=scene.view_layers[0]
        assert scene.render.threads==1 and scene.cycles.device=='CPU'
        out=JOB/(NAME+'-'+scene['ws_name']+'.png')
        assert not out.exists() and not out.is_symlink()
        scene.render.filepath=str(out)
        assert bpy.ops.render.render(write_still=True,scene=scene.name)=={'FINISHED'}
        print('STILL',out.name,sha(out))
    assert sha(TARGET)==first


if __name__=='__main__':
    cmd,=sys.argv[sys.argv.index('--')+1:]
    first=sha(TEMPLATE)
    assert first=='95c242ba7035550ed67638f76fde6c634a11f58144b9d778b91df635f89a9b7e'
    assert sha(JOB/'assembly.json')==read(JOB/'support.json')['assemblySHA256']
    data=read(JOB/'assembly.json')
    assert data['template']==first
    if cmd=='build':
        construct(data)
    elif cmd=='audit':
        verify(data)
    elif cmd=='stills':
        stills(data)
    else:
        raise ValueError(cmd)
    assert first==sha(TEMPLATE)
