"""Assemble real G04 captures, or inspect a previously saved blend in a fresh Blender process."""
import hashlib
import json
import math
import os
from pathlib import Path
import re
import sys
import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pigments

if not __debug__:
    raise RuntimeError('Assertions must be on')
WORK = Path(os.environ['WS_JOB']).resolve(strict=True)
WEB = Path(os.environ['WS_WEB']).resolve(strict=True)
NAME = os.environ.get('WS_EDITION', 'WindStars-Courtyards')
assert re.fullmatch('[A-Za-z0-9-]{1,64}', NAME)
FILE = WORK / (NAME + '.blend')
C = Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
LOD = ('near', 'far')
PAV = ('pavilion.glb', 'pavilion-far.glb')
DECODED = ('e0b277fa1a891cc196f4dcbda545e93d0dccf7ce7116402bed3fbdab583e434c',
           'c8267894a49c7360b9afe7e6f5da3d42e61a008931c63a959ba7e7741b507d75')
GUIDE = """WindStars    /    127K FOUR    •    G04
村庄庭院    |    隔离美术样板

在顶部 Scene 菜单切换场景。两套设计占据同一块地面，分开使用。
每个场景有两个 View Layer。01 为近景，02 为远模检查。
切换 View Layer 即可对照。两个档位共用实测地表、石路、灌木和道具。
亭阁远模只供美术检查。运行时如何切换树木仍由原工坊决定。

每件实例保留原点、游戏轴坐标、来源与碰撞意图，未添加碰撞外壳。
游戏 (X,Y,Z) 对应 Blender (X,−Z,Y)，单位为米。查看对象和网格自定义属性。
网格跨场景共享。只修改一件时，先在 Object > Relations > Make Single User 复制数据。
树叶通过对象颜色控制。G04 材质用于静帧，GLTF 材质副本保留原导入状态。
叶片与花朵的「静帧补光」数值设成 0 即可关闭审阅补光。\n用材质预览或渲染检查节点。审阅灯光、相机不属于正式游戏。
使用资产浏览器 Current File 可复用标记的道具与花木集合。

Text Editor 保存对应的工坊工程、配方和登记数据。
工坊导入 *.project.json。*.recipe.json 供原 G04 脚本批处理。
改过的 Blender 网格不会自动写回地图或转换成工坊参数。
私有样板。保留 ART_REVIEW。无行车授权。
"""


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def compact(data):
    return json.dumps(data, ensure_ascii=False, separators=(',',':'), sort_keys=True)


def point(v):
    return (v[0], -v[2], v[1])


def transform(values):
    mat = Matrix([values[i:i+4] for i in range(0,16,4)]).transposed()
    return C @ mat @ C.transposed()


def inputs():
    src, batch = read(WORK/'sources.json'), read(WORK/'batch.json')
    assert batch['source'] == src['base'] and not batch['worldChanged'] and not batch['routeGrant']
    for key, code in src['webAssets'].items():
        assert sha(WEB/key) == code
    for key, code in zip(PAV, DECODED):
        assert sha(WORK/key) == code
    cases, registry = [], {}
    for job in batch['results']:
        name = job['name']
        assert re.fullmatch('[a-z][a-z0-9-]{1,23}', name)
        folder = WORK/name
        assert sha(folder/'geometry.json') == read(folder/'physics.json')['sha256']
        assert sha(folder/'scene.project.json') == job['projectSHA256']
        assert sha(folder/'g04.recipe.json') == job['recipeSHA256']
        data = read(folder/'geometry.json')
        assert data['source'] == src['base'] and data['name'] == name
        assert data['districtSHA256'] == job['districtSHA256']
        assert data['projectSHA256'] == job['projectSHA256'] and len(data['rows']) == job['grouped']
        for key, spec in data['registry'].items():
            assert registry.setdefault(key, spec) == spec
        cases.append(data)
    return src, cases, registry


def sources(src, registry):
    mesh = {}
    for filename in [*PAV, 'scenery.glb']:
        path = (WORK if filename in PAV else WEB) / filename
        start = set(bpy.data.objects)
        result = bpy.ops.import_scene.gltf(filepath=str(path), import_pack_images=True,
                                           merge_vertices=False, import_shading='NORMALS')
        assert result == {'FINISHED'}
        incoming = set(bpy.data.objects) - start
        for o in incoming:
            if filename == 'scenery.glb' and o.name not in registry:
                continue
            key = filename if filename in PAV else o.name
            assert key not in mesh and o.type == 'MESH' and o.matrix_world.is_identity
            m = mesh[key] = o.data
            m.name = 'WS • ' + key
            m['ws_model'] = key
            m['ws_file'] = filename
            m['ws_sourceSHA256'] = src['webAssets'][filename]
            if key in registry:
                approved = registry[key]
                m['ws_id'] = approved['id']
                m['ws_license'] = approved['license']
                m['ws_assetSHA256'] = approved['sha256']
                m['ws_terrain'] = ' / '.join(approved['terrain'])
                m['ws_lod'] = approved['lod'] or ''
                m['ws_collision'] = approved['collision']
                assert len(m.materials) == len(approved['materials'])
                for i, spec in enumerate(approved['materials']):
                    pigments.material(m, i, spec)
            else:
                m['ws_license'] = 'WindStars • private'
                m['ws_id'] = filename
                m['ws_decodedSHA256'] = sha(path)
                assert len(m.materials) == 1 and m.color_attributes
                pavilion(m, key)
                m.materials[0].name = 'GLTF • ' + key
        for o in incoming:
            bpy.data.objects.remove(o, do_unlink=True)
    assert set(mesh) == set(PAV).union(registry)
    return mesh


def pavilion(mesh, filename, matrix=None):
    """Check the actual indexed triangles. Far and near share one vertex pool."""
    import numpy as np
    import struct
    b = (WORK/filename).read_bytes()
    n = struct.unpack_from('<I', b, 12)[0]
    header = json.loads(b[20:20+n])
    prim, = header['meshes'][0]['primitives']
    assert len(header['nodes'])==1 and prim['mode']==4
    def stream(index, columns, dtype, token):
        a = header['accessors'][index]
        v = header['bufferViews'][a['bufferView']]
        assert a['componentType']==token and v.get('byteStride',4*columns)==4*columns
        start = 28+n+v.get('byteOffset',0)+a.get('byteOffset',0)
        return np.frombuffer(b,dtype,count=columns*a['count'],offset=start).reshape(-1,columns)
    ids = stream(prim['indices'],1,'<u4',5125).ravel()
    pos = stream(prim['attributes']['POSITION'],3,'<f4',5126)
    rgb = stream(prim['attributes']['COLOR_0'],3,'<f4',5126)
    used, inv = np.unique(ids,return_inverse=True)
    actual = np.empty(len(mesh.loops),dtype=np.int32)
    mesh.loops.foreach_get('vertex_index',actual)
    assert np.array_equal(actual,inv.ravel())
    coords = np.empty((len(mesh.vertices),3),dtype=np.float32)
    mesh.vertices.foreach_get('co',coords.ravel())
    assert np.array_equal(coords, pos[used][:,[0,2,1]] * [1,-1,1])
    if matrix is None:
        # Blender 4.3 glTF defaults to BYTE_COLOR. Restore the exact linear float
        # values from the approved source, without changing the topology.
        mesh.color_attributes.remove(mesh.color_attributes['Color'])
        attribute = mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
        rgba = np.ones((len(used),4),dtype=np.float32)
        rgba[:,:3] = rgb[used]
        attribute.data.foreach_set('color',rgba.ravel())
        mesh.color_attributes.render_color_index = 0
        mesh.color_attributes.active_color_index = 0
        mesh.update()
        return
    attribute = mesh.color_attributes['Color']
    assert attribute.data_type=='FLOAT_COLOR' and attribute.domain=='POINT'
    rgba = np.empty((len(used),4),dtype=np.float32)
    attribute.data.foreach_get('color',rgba.ravel())
    assert np.array_equal(rgba[:,:3],rgb[used]) and np.all(rgba[:,3]==1)
    trs = np.array(matrix,dtype=np.float64).reshape(4,4)
    world = pos @ trs[:3,:3]+trs[3,:3]
    def bounds(x):
        return [x.min(axis=0).tolist(),x.max(axis=0).tolist()]
    return bounds(world[used]), bounds(world), len(pos)-len(used)


def diagram(g, role, index, bank):
    sign = compact(g)
    if sign in bank:
        return bank[sign]
    m = bpy.data.meshes.new('WS • ' + role + (' %02d' % index))
    m.from_pydata(list(map(point, g['vertices'])), [], g['index'])
    m.update()
    if g['normals']:
        m.shade_smooth()
        m.normals_split_custom_set_from_vertices(list(map(point, g['normals'])))
    if g['colors']:
        attr = m.color_attributes.new(name='COLOR_0', type='FLOAT_COLOR', domain='POINT')
        for a, rgb in zip(attr.data, g['colors'], strict=True):
            a.color = (*rgb[:3],1)
    spec = g['material']
    code = compact([spec,bool(g['colors'])])
    if code not in bank:
        mat = bank[code] = bpy.data.materials.new('G04 • ' + (spec['name'] or ('paving' if index==0 else 'joint')))
        mat.use_nodes = True
        mat.diffuse_color = (*spec['rgb'], 1)
        mat['ws_visual'] = compact(spec)
        p = mat.node_tree.nodes.get('Principled BSDF')
        p.inputs['Base Color'].default_value = mat.diffuse_color
        p.inputs['Roughness'].default_value = spec['roughness']
        p.inputs['Metallic'].default_value = spec['metalness']
        if g['colors']:
            assert spec['rgb'] == [1,1,1]
            colors = mat.node_tree.nodes.new('ShaderNodeVertexColor')
            colors.layer_name = 'COLOR_0'
            colors.location = p.location.x - 260, p.location.y
            mat.node_tree.links.new(colors.outputs['Color'],p.inputs['Base Color'])
    m.materials.append(bank[code])
    m['ws_visualSHA256'] = hashlib.sha256(sign.encode()).hexdigest()
    bank[sign] = m
    return m


def add(collection, name, block, role, key):
    obj = bpy.data.objects.new(name, block)
    collection.objects.link(obj)
    obj['ws_role'] = role
    obj['ws_key'] = key
    return obj


def label(name, text):
    item = bpy.data.texts.new(name)
    item.write(text)
    item.use_module = False


def setup(scene, data, stamp, by_role, center):
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.scale_length = 1.0
    scene.unit_settings.length_unit = 'METERS'
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 12
    scene.cycles.preview_samples = 4
    scene.cycles.max_bounces = 4
    scene.cycles.use_denoising = False
    scene.cycles.transparent_max_bounces = 60
    scene.render.threads_mode = 'FIXED'
    scene.render.threads = 1
    scene.render.resolution_percentage = 100
    scene.render.resolution_x = 800
    scene.render.resolution_y = 576
    scene.render.image_settings.file_format = 'PNG'
    scene.render.filepath = '//preview/' + data['name']
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.world = world = bpy.data.worlds.new(stamp + ' • Sky')
    world.use_nodes = True
    sky = world.node_tree.nodes.get('Background')
    sky.inputs['Color'].default_value = (.65, .81, 1, 1)
    sky.inputs['Strength'].default_value = .77
    cam = bpy.data.cameras.new(stamp + ' • Review')
    cam.type = 'ORTHO'
    cam.ortho_scale = 34.25
    scene.camera = camera = add(by_role['review'], stamp + ' • 庭院总览',cam,'review','camera')
    aim = Vector(center) + Vector((.4, 0, 1.2))
    camera.location = aim + Vector((31,-24,33))
    camera.rotation_euler = (aim-camera.location).to_track_quat('-Z','Y').to_euler()
    sun = bpy.data.lights.new(stamp + ' • Sun', type='SUN')
    sun.color = (1,.875,.69)
    sun.energy = 3.3
    sun.angle = math.radians(11)
    light = add(by_role['review'], stamp + ' • 审阅灯光',sun,'review','sun')
    light.location = aim + Vector((-16,-9,23))
    light.rotation_euler = (aim-light.location).to_track_quat('-Z','Y').to_euler()
    layer = scene.view_layers[0]
    layer.name = '01 近景 • Near'
    far = scene.view_layers.new('02 远模检查 • Far')
    layer.layer_collection.children[by_role['far'].name].exclude = True
    far.layer_collection.children[by_role['near'].name].exclude = True
    far.use = False
    layer.update()
    far.update()


def build(src, cases, registry):
    if FILE.exists() or FILE.is_symlink():
        raise FileExistsError('Use a fresh job directory or WS_EDITION.')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mesh = sources(src, registry)
    label('00 • 读我 | G04', GUIDE)
    label('01 • Registry.json', json.dumps(registry,ensure_ascii=False,indent=2))
    labels = {'ground':'01 地表 | Terrain', 'paving':'02 步道 | Road', 'props':'03 道具 | Props',
              'flora':'04 花灌木 | Shrubs', 'near':'05 亭阁与树 | Near', 'far':'06 亭阁与树 | Far',
              'review':'90 审阅 | Camera & Light'}
    colors = ('04','03','02','05','06','07','08')
    scenes, bank = [], {}
    for i, data in enumerate(cases):
        name = data['name']
        stamp = chr(65+i)
        project = WORK/name/'scene.project.json'
        recipe = WORK/name/'g04.recipe.json'
        title = read(project)['prefabs'][0]['title']
        scene = bpy.data.scenes.new(name) if i else bpy.context.scene
        scenes.append(scene)
        bpy.context.window.scene = scene
        scene.name = stamp + '   ' + title + '   /   ' + name
        scene['ws_name'] = name
        scene['ws_version'] = src['base']
        scene['ws_host'] = src['authoringSource']
        scene['ws_axis'] = '(X,Y,Z) m → (X,-Z,Y) m'
        scene['ws_projectSHA256'] = data['projectSHA256']
        scene['ws_districtSHA256'] = data['districtSHA256']
        scene['ws_approval'] = 'ART_REVIEW | private | no map writes'
        scene['ws_recipe'] = compact(read(recipe))
        label(name+'.project.json', project.read_text(encoding='utf-8'))
        label(name+'.recipe.json', recipe.read_text(encoding='utf-8'))
        by_role = {}
        anchor = point(read(recipe)['center'])
        for (key, titlepart), color in zip(labels.items(), colors, strict=True):
            c = by_role[key] = bpy.data.collections.new(stamp + '  ' + titlepart)
            c['ws_group'] = key
            c['ws_case'] = name
            c.color_tag = 'COLOR_' + color
            c.instance_offset = anchor
            scene.collection.children.link(c)
        for role in ('ground','paving'):
            for j,g in enumerate(data[role]):
                block = diagram(g, role, j, bank)
                view = '地表' if role == 'ground' else ('步道路面' if j==0 else '石缝 %02d'%j)
                a = add(by_role[role], stamp+' • '+view,block,role,role+'/'+str(j))
                a['ws_builder'] = 'land.terrain' if role == 'ground' else 'buildInfrastructure'
                a['ws_layer'] = 'L0'
                if role == 'paving':
                    a['ws_id'] = data['way']['id']
                    a['ws_width_m'] = data['way']['width']
        h = data['hall']
        for key, filename in zip(LOD, PAV):
            obj = add(by_role[key], stamp+' • 亭阁 '+key,mesh[filename],'hall',h['id']+'/'+key)
            obj.matrix_world = transform(h['matrix'])
            obj['ws_id'] = h['id']
            obj['ws_lod'] = key
            obj['ws_layer'] = h['at'][3]
            obj['ws_game_xyz'] = h['at'][:3]
            obj['ws_yaw_deg'] = h['yaw']
            obj['ws_scale'] = h['scale']
            obj['ws_collision'] = 'host box | metadata only'
            obj['ws_preview_only'] = key == 'far'
        for j, row in enumerate(data['rows']):
            for k, level in enumerate(row['levels']):
                namekey = level['model']
                key = LOD[k] if len(row['levels'])==2 else ('props' if namekey.startswith('Prop_') else 'flora')
                view = '%s • %02d %s' % (stamp,j+1,namekey)
                obj = add(by_role[key],view,mesh[namekey],'instance',row['id']+'/'+str(k))
                obj.matrix_world = transform(row['matrix'])
                obj['ws_id'] = row['id']
                obj['ws_asset'] = row['asset']
                obj['ws_solid'] = row['solid']
                obj['ws_layer'] = row['layer']
                obj['ws_game_xyz'] = row['point'][:3]
                obj['ws_yaw_deg'] = row['yaw']
                obj['ws_scale'] = row['scale']
                obj['ws_lod'] = key if key in LOD else 'both'
                obj['ws_forge_tint'] = '#%06x'%row['tint']
                if level['tinted']:
                    assert list(level['tinted']) == ['Leaves_NormalTree']
                    obj.color = (*level['tinted']['Leaves_NormalTree'], 1)
        for key in ('props','flora','near','far'):
            c = by_role[key]
            if c.objects:
                c.asset_mark()
                c.asset_data.description = title+' • '+labels[key]+' • 私有隔离样板，原点在配方中心'
                for tag in ('WindStars','G04',name,key):
                    c.asset_data.tags.new(tag)
        setup(scene, data, stamp, by_role, anchor)
    bpy.context.window.scene = scenes[0]
    bpy.context.window.view_layer = scenes[0].view_layers[0]
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type != 'VIEW_3D':
                continue
            space = area.spaces.active
            space.overlay.show_extras = False
            space.overlay.show_floor = False
            space.overlay.show_axis_x = space.overlay.show_axis_y = False
            space.shading.type = 'SOLID'
            space.shading.light = 'STUDIO'
            space.shading.color_type = 'TEXTURE'
            space.shading.show_cavity = True
            space.shading.show_object_outline = False
            space.region_3d.view_location = anchor
            space.region_3d.view_distance = 29
            space.region_3d.view_perspective = 'CAMERA'
            space.region_3d.view_camera_zoom = 6
    bpy.data.orphans_purge(do_recursive=True)
    for im in bpy.data.images:
        if im.source == 'FILE':
            im['ws_sha256'] = pigments.packed(im)
            im.filepath_raw = '//packed/' + im.name
    bpy.context.preferences.filepaths.save_version = 0
    assert bpy.ops.wm.save_as_mainfile(filepath=str(FILE),compress=True,relative_remap=False,check_existing=False) == {'FINISHED'}
    print('SAVED',FILE.name,FILE.stat().st_size,sha(FILE))


def delta(a,b):
    assert len(a) == len(b)
    return max(abs(u-v) for u,v in zip(a,b))


def check_model(o, triangles, limits, matrix, actual):
    m = o.data
    assert o.type == 'MESH' and m.is_editable and not m.library and not o.modifiers
    assert len(m.polygons) == triangles and all(len(f.vertices)==3 for f in m.polygons), o.name
    mat = actual[o.name]
    target = transform(matrix)
    diff = max(delta(r,s) for r,s in zip(mat,target))
    assert diff < 2e-5, (o.name,diff)
    xyz = [mat @ v.co for v in m.vertices]
    low,high = [[fn(w) for w in zip(*xyz)] for fn in (min,max)]
    err = max(delta([low[0],low[2],-high[1]],limits[0]),delta([high[0],high[2],-low[1]],limits[1]))
    assert err < .00025, (o.name,err,limits)
    return diff,err


def check_scene(scene, data, registry, linked):
    name = scene['ws_name']
    assert name == data['name'] and scene['ws_version']==data['source']
    assert scene.unit_settings.system == 'METRIC' and scene.unit_settings.scale_length == 1
    assert scene.camera.type == 'CAMERA' and len(scene.view_layers)==2
    assert scene.view_layers[0].use and not scene.view_layers[1].use
    # Inactive layer original.matrix_world can stay stale in background mode.
    # Compare the active evaluated matrix against BOTH the stored transform and Forge.
    world = {}
    bpy.context.window.scene = scene
    for layer in scene.view_layers:
        bpy.context.window.view_layer = layer
        layer.update()
        dg = bpy.context.evaluated_depsgraph_get()
        for e in dg.objects:
            if e.type == 'MESH':
                assert e.original.parent is None and not e.original.constraints
                assert max(delta(a,b) for a,b in zip(e.matrix_world,e.original.matrix_basis)) < 1e-5
                assert e.matrix_world == world.setdefault(e.name, e.matrix_world.copy())
    expected = {}
    for suffix, file in [('project','scene.project.json'),('recipe','g04.recipe.json')]:
        text = bpy.data.texts[name+'.'+suffix+'.json']
        assert json.loads(text.as_string()) == read(WORK/name/file)
        assert not text.use_module
    assert json.loads(scene['ws_recipe']) == read(WORK/name/'g04.recipe.json')
    for o in scene.objects:
        assert o.is_editable and not o.library and not o.hide_render
        if o.type == 'MESH':
            expected[o['ws_key']] = o
    assert len(expected)==sum(o.type == 'MESH' for o in scene.objects)
    ids = {lvl:set() for lvl in LOD}
    tris = {lvl:0 for lvl in LOD}
    errs, matrices, tones, surface = [], [], [0], [0]
    for role in ('ground','paving'):
        for j,g in enumerate(data[role]):
            key = role+'/'+str(j)
            a = expected.pop(key)
            m = a.data
            assert m.is_editable and not a.modifiers and world[a.name].is_identity
            assert len(m.vertices)==len(g['vertices'])
            assert [list(f.vertices) for f in m.polygons]==g['index']
            assert m['ws_visualSHA256']==hashlib.sha256(compact(g).encode()).hexdigest()
            assert m.materials[0]['ws_visual']==compact(g['material'])
            assert m.materials[0].use_nodes
            surface.append(max(delta(v.co,point(p)) for v,p in zip(m.vertices,g['vertices'])))
            if g['colors']:
                attr = m.color_attributes['COLOR_0']
                assert len(attr.data)==len(g['colors']) and attr.domain=='POINT'
                tones.append(max(delta(v.color[:3],p[:3]) for v,p in zip(attr.data,g['colors'])))
            for lvl in LOD:
                ids[lvl].add(key)
                tris[lvl] += len(g['index'])
    hall_proof = {}
    for lvl, filename in zip(LOD,PAV):
        hall = data['hall']
        key = hall['id']+'/'+lvl
        item = expected.pop(key)
        assert item.data == linked.setdefault(filename,item.data)
        assert item.data['ws_model']==filename and item.data.color_attributes
        assert item.data['ws_decodedSHA256']==sha(WORK/filename)
        assert len(item.data.materials)==1 and item.data.materials[0].use_nodes
        used, pool, unused = pavilion(item.data,filename,hall['matrix'])
        assert max(delta(r,s) for r,s in zip(hall[lvl]['aabb'],pool)) < 1e-5
        d,e = check_model(item,hall[lvl]['triangles'],used,hall['matrix'],world)
        hall_proof[lvl] = dict(unusedSourceVertices=unused,exactIndexedTopology=True,exactFloatColors=True,
                              poolVsIndexedExtremaM=max(delta(r,s) for r,s in zip(used,pool)))
        matrices.append(d)
        errs.append(e)
        ids[lvl].add(key)
        tris[lvl] += hall[lvl]['triangles']
    for row in data['rows']:
        for i,lv in enumerate(row['levels']):
            key = row['id']+'/'+str(i)
            item = expected.pop(key)
            model = lv['model']
            mesh = item.data
            reg = registry[model]
            assert mesh == linked.setdefault(model,mesh)
            assert item['ws_solid']==row['solid'] and item['ws_asset']==row['asset']
            assert item['ws_layer']==row['layer'] and item['ws_id']==row['id']
            assert mesh['ws_model']==model and mesh['ws_id']==reg['id']
            assert mesh['ws_assetSHA256']==reg['sha256'] and mesh['ws_license']=='CC0-1.0'
            assert mesh['ws_collision']==reg['collision'] and mesh.uv_layers
            assert len(mesh.materials)==len(reg['materials'])
            for slot,spec in zip(mesh.materials,reg['materials']):
                pigments.verify(slot,spec)
            color = lv['tinted'].get('Leaves_NormalTree',(1,1,1))
            tones.append(delta(item.color[:3],color))
            d,e = check_model(item,lv['triangles'],lv['bounds'],row['matrix'],world)
            matrices.append(d)
            errs.append(e)
            for lvl in LOD if len(row['levels'])==1 else [LOD[i]]:
                ids[lvl].add(key)
                tris[lvl] += lv['triangles']
    assert not expected
    assert max(surface)<2e-5 and max(tones)<1e-5
    for lvl,layer in zip(LOD,scene.view_layers):
        bpy.context.window.scene = scene
        bpy.context.window.view_layer = layer
        layer.update()
        dg = bpy.context.evaluated_depsgraph_get()
        # ViewLayer API expects originals, while triangle counts need evaluated objects.
        assert {o['ws_key'] for o in layer.objects if o.type=='MESH' and o.visible_get(view_layer=layer)}==ids[lvl]
        actual = [o for o in dg.objects if o.type=='MESH' and o.original.visible_get(view_layer=layer)]
        assert {o['ws_key'] for o in actual}==ids[lvl], (lvl,len(actual),len(ids[lvl]))
        assert sum(len(o.data.polygons) for o in actual)==tris[lvl]
    assert tris['near'] > tris['far']
    return dict(name=name,sourceInstances=len(data['rows']),maxMatrixError=max(matrices),
                maxAABBErrorM=max(errs),maxSurfaceErrorM=max(surface),maxColorError=max(tones),
                triangles=tris,verifiedPavilions=hall_proof,visibleMeshes={lvl:len(ids[lvl]) for lvl in LOD},
                separateViewLayers=True,editable=True,embeddedProjectAndRecipe=True)


def audit(src, cases, registry):
    assert Path(bpy.data.filepath).resolve()==FILE and not FILE.is_symlink()
    first = sha(FILE)
    assert len(cases)==len(bpy.data.scenes) and not bpy.data.libraries
    assert json.loads(bpy.data.texts['01 • Registry.json'].as_string()) == registry
    linked = {}
    tests = [check_scene(sc, c, registry, linked) for sc,c in zip(bpy.data.scenes,cases,strict=True)]
    assert set(linked)==set(PAV).union(registry)
    for m in linked.values():
        assert m['ws_sourceSHA256']==src['webAssets'][m['ws_file']]
    images = [im for im in bpy.data.images if im.source=='FILE']
    for im in images:
        assert pigments.packed(im) == im['ws_sha256'] and im.filepath.startswith('//packed/')
    assert all(not text.use_module and not text.filepath for text in bpy.data.texts)
    assert not [p for p in bpy.utils.blend_paths(absolute=False,packed=False) if p and not p.startswith('//')]
    assert not bpy.data.sounds and not bpy.data.movieclips
    assert all(m.use_nodes and m.is_editable for m in bpy.data.materials)
    assets = [c for c in bpy.data.collections if c.asset_data]
    assert all(c['ws_group'] in ('props','flora','near','far') for c in assets)
    assert first==sha(FILE)
    result = dict(schema=1, blender=bpy.app.version_string,base=src['base'],host=src['authoringSource'],
                  blendSHA256=first,blendBytes=FILE.stat().st_size,cleanProcessReopen=True,
                  metersPerUnit=1,axis='(X,Y,Z) -> (X,-Z,Y)',assets=len(assets),
                  sharedModels=len(linked),packedImages=len(images),textureSHA256=sorted(pigments.packed(im) for im in images),
                  editableMaterials=len(bpy.data.materials),stockBackups=sum(bool(m.get('ws_stock')) for m in bpy.data.materials),
                  missingImages=0,externalLibraries=0,meshDataBlocks=len(bpy.data.meshes),
                  scenes=tests,artGate='ART_REVIEW',productionChanges=False)
    out = WORK/(NAME+'.audit.json')
    if out.exists():
        assert read(out)==result
    else:
        with out.open('x',encoding='utf-8') as f:
            json.dump(result,f,ensure_ascii=False,indent=2)
            f.write('\n')
    print('REOPEN PASS',first,len(images),len(linked),tests)


def previews():
    assert Path(bpy.data.filepath).resolve()==FILE and not FILE.is_symlink()
    before=sha(FILE)
    for scene in bpy.data.scenes:
        bpy.context.window.scene=scene
        bpy.context.window.view_layer=scene.view_layers[0]
        assert scene.render.threads==1 and scene.cycles.device=='CPU'
        path=WORK/(NAME+'-'+scene['ws_name']+'.png')
        if path.exists() or path.is_symlink():
            raise FileExistsError(path.name)
        scene.render.filepath=str(path)
        assert bpy.ops.render.render(write_still=True,scene=scene.name)=={'FINISHED'}
        print('STILL',path.name,sha(path))
    assert before==sha(FILE)


if __name__ == '__main__':
    cmd, = sys.argv[sys.argv.index('--') + 1:]
    if cmd == 'build':
        build(*inputs())
    elif cmd == 'audit':
        audit(*inputs())
    elif cmd == 'previews':
        previews()
    else:
        raise ValueError(cmd)
