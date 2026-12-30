"""Run in background Blender, after the catalog has authenticated the packaged inputs."""
from array import array
import hashlib
import json
import os
from pathlib import Path
import runpy
import sys
import bpy

if not __debug__:
    raise RuntimeError('Assertions required')
g04 = runpy.run_path(str(Path(__file__).with_name('courtyard.py')))
job, target = g04['WORK'], g04['FILE']
read, sha, pigments = g04['read'], g04['sha'], g04['pigments']
source = job/'input'
lods = g04['LOD']


def restore():
    """Rebuild both scenes via the original builder, using mesh data donated by the pinned ZIP."""
    donor = source/'original.blend'
    assert sha(donor) == os.environ['WS_COURT_BANK'] and donor != target
    reg = read(source/'registry.json')
    refs = read(source/'checks.json')['receipts']
    cases = [read(source/(r['name']+'.json')) for r in refs]
    for sheet,ref in zip(cases,refs,strict=True):
        assert sheet['name']==ref['name'] and not sheet['routeGrant']
        sheet.update(projectSHA256=ref['editorSHA256'],districtSHA256=ref['districtSHA256'])

    def bank(src,registry):
        # Appending via libraries.load persists the donor's absolute path as a weak
        # reference in Blender 4.3.2. Open the authenticated private copy read-only
        # for sampling instead. Only the G04 builder saves, to a new destination.
        assert bpy.ops.wm.open_mainfile(filepath=str(donor),load_ui=False,use_scripts=False)=={'FINISHED'}
        assert Path(bpy.data.filepath).resolve()==donor and not bpy.data.libraries
        old = list(bpy.data.scenes)
        models = {}
        for sc,sheet in zip(old,cases,strict=True):
            assert sc['ws_name']==sheet['name'] and sc['ws_projectSHA256']==sheet['projectSHA256']
            surfaces = {'ground':{},'paving':{}}
            for obj in sc.objects:
                if obj.type!='MESH':
                    continue
                mesh = obj.data
                role,index = obj['ws_key'].rsplit('/',1)
                if role in surfaces:
                    assert mesh.get('ws_visualSHA256')
                    surfaces[role][int(index)] = mesh
                else:
                    assert models.setdefault(mesh['ws_model'],mesh)==mesh
            for role,parts in surfaces.items():
                assert parts
                sheet[role] = [parts[j] for j in range(len(parts))]
        assert set(models)==set(registry).union(g04['PAV'])
        # Preserve only meshes, their shader data and the stock materials.
        bpy.context.window.scene = bpy.data.scenes.new('Rebuild')
        for sc in old:
            bpy.data.scenes.remove(sc)
        for blocks in (bpy.data.objects,bpy.data.collections,bpy.data.texts,bpy.data.cameras,
                       bpy.data.lights,bpy.data.worlds):
            for obj in list(blocks):
                blocks.remove(obj,do_unlink=True)
        for mat in bpy.data.materials:
            if mat.get('ws_stock'):
                mat.use_fake_user = True
        return models

    assemble = g04['build']
    # In-process dependency injection only. Never modify the archived module.
    assemble.__globals__.update(sources=bank,diagram=lambda data,role,index,cache:data)
    assemble(dict(base=reg['base'],authoringSource=reg['host']),cases,reg['records'])
    assert sha(donor)==os.environ['WS_COURT_BANK']


def digest(value):
    return hashlib.sha256(json.dumps(value,sort_keys=True,separators=(',',':'),allow_nan=False).encode()).hexdigest()


def signature(mesh):
    """Fingerprint actual mesh arrays, not generated block names or file timestamps."""
    h = hashlib.sha256()
    def part(items,field,n,kind='f'):
        buf = array(kind,[0])*(n*len(items))
        items.foreach_get(field,buf)
        h.update(str(len(buf)).encode()+b':'+buf.tobytes())
    part(mesh.vertices,'co',3)
    part(mesh.loops,'vertex_index',1,'i')
    part(mesh.polygons,'material_index',1,'i')
    assert len(mesh.loops)==3*len(mesh.polygons)
    for uv in mesh.uv_layers:
        part(uv.data,'uv',2)
    for color in mesh.color_attributes:
        h.update((color.domain+'/'+color.data_type).encode())
        part(color.data,'color',4)
    materials = [(m.get('ws_visual'),m.get('ws_spec'),sorted(n.type for n in m.node_tree.nodes))
                  for m in mesh.materials]
    return digest([h.hexdigest(),materials,mesh.get('ws_model'),mesh.get('ws_visualSHA256')])


def inspect():
    assert Path(bpy.data.filepath).resolve()==target and not target.is_symlink()
    prior = sha(target)
    assert len(bpy.data.scenes)==2 and not bpy.data.libraries
    assert all(m.use_nodes and m.is_editable for m in bpy.data.materials)
    assert all(not t.use_module and not t.filepath for t in bpy.data.texts)
    assert not [p for p in bpy.utils.blend_paths(absolute=False,packed=False) if p and not p.startswith('//')]
    assert not bpy.data.sounds and not bpy.data.movieclips
    assert all(im.packed_file and pigments.packed(im)==im['ws_sha256'] and im.filepath.startswith('//packed/')
               for im in bpy.data.images if im.source=='FILE')
    textures = sorted(pigments.packed(im) for im in bpy.data.images if im.source=='FILE')
    reg = json.loads(bpy.data.texts['01 • Registry.json'].as_string())
    replay = 'WS_COURT_BANK' in os.environ
    if replay:
        archive = read(source/'registry.json')
        assert reg==archive['records']
        baseline = read(source/'checks.json')['blender']
        assert textures==baseline['textureSHA256']
        assert len(bpy.data.materials)==baseline['editableMaterials']
        assert len(bpy.data.meshes)==baseline['meshDataBlocks']
    else:
        baseline = read(job/(g04['NAME']+'.audit.json'))
        assert baseline['blendSHA256']==prior and textures==baseline['textureSHA256']
    stocks = sum(bool(m.get('ws_stock')) for m in bpy.data.materials)
    assert stocks==baseline['stockBackups']
    model_bank, cache, scenes = {},{},[]
    for sc,case in zip(bpy.data.scenes,baseline['scenes'],strict=True):
        name = sc['ws_name']
        assert name==case['name'] and sc['ws_approval']=='ART_REVIEW | private | no map writes'
        assert sc.unit_settings.system=='METRIC' and sc.unit_settings.scale_length==1 and sc.camera
        assert len(sc.view_layers)==2 and sc.view_layers[0].use and not sc.view_layers[1].use
        doc = read(source/(name+'.json') if replay else job/name/'geometry.json')
        assert name==doc['name'] and not doc['routeGrant']
        for suffix,filename in (('project','scene.project.json'),('recipe','g04.recipe.json')):
            path = job/name/filename
            assert json.loads(bpy.data.texts[name+'.'+suffix+'.json'].as_string())==read(path)
        project,recipe = job/name/'scene.project.json',job/name/'g04.recipe.json'
        assert sc['ws_projectSHA256']==sha(project) and json.loads(sc['ws_recipe'])==read(recipe)
        layers = {k:set() for k in lods}
        expected = {}
        hall = doc['hall']
        for lvl,model in zip(lods,g04['PAV'],strict=True):
            key = hall['id']+'/'+lvl
            expected[key] = model,hall['matrix'],hall[lvl]['triangles'],None,None
            layers[lvl].add(key)
        for row in doc['rows']:
            for i,lv in enumerate(row['levels']):
                key = row['id']+'/'+str(i)
                expected[key] = lv['model'],row['matrix'],lv['triangles'],lv,row
                for lvl in lods if len(row['levels'])==1 else (lods[i],):
                    layers[lvl].add(key)
        objs = {}
        errors = [0]
        assert [o.data.type for o in sc.objects if o.type=='LIGHT']==['SUN']
        for obj in sc.objects:
            assert obj.is_editable and not obj.library and not obj.rigid_body and not obj.hide_render
            if obj.type!='MESH':
                assert obj.type in ('CAMERA','LIGHT') and obj.users_collection[0]['ws_group']=='review'
                continue
            m,key = obj.data,obj['ws_key']
            assert m.is_editable and not m.library and not obj.modifiers and not obj.parent and not obj.constraints
            if m not in cache:
                cache[m]=signature(m)
            assert key not in objs
            objs[key]=(cache[m],list(obj.color),[list(r) for r in obj.matrix_basis])
            if key.startswith(('ground/','paving/')):
                assert obj.matrix_basis.is_identity and m.get('ws_visualSHA256')
                for lvl in lods:
                    layers[lvl].add(key)
                continue
            model,mat,n,lv,row = expected.pop(key)
            assert m['ws_model']==model and m==model_bank.setdefault(model,m) and len(m.polygons)==n
            errors.append(max(g04['delta'](a,b) for a,b in zip(obj.matrix_basis,g04['transform'](mat))))
            if row is not None:
                record = reg[model]
                assert obj['ws_solid']==row['solid'] and obj['ws_asset']==row['asset']
                assert m['ws_license']==record['license']=='CC0-1.0' and m['ws_assetSHA256']==record['sha256']
                assert m['ws_collision']==record['collision'] and m.uv_layers
                assert g04['delta'](obj.color[:3],lv['tinted'].get('Leaves_NormalTree',(1,1,1)))<1e-5
                for slot,spec in zip(m.materials,record['materials'],strict=True):
                    pigments.verify(slot,spec)
            else:
                assert m['ws_decodedSHA256']==g04['DECODED'][g04['PAV'].index(model)]
                assert m.color_attributes and m.materials[0].use_nodes
        assert not expected and max(errors)<2e-5
        bpy.context.window.scene = sc
        counts = {}
        for lvl,layer in zip(lods,sc.view_layers,strict=True):
            bpy.context.window.view_layer = layer
            layer.update()
            dg = bpy.context.evaluated_depsgraph_get()
            visible = [o for o in dg.objects if o.type=='MESH' and o.original.visible_get(view_layer=layer)]
            assert {o['ws_key'] for o in visible}==layers[lvl] and len(visible)==len(layers[lvl])
            assert all(max(g04['delta'](a,b) for a,b in zip(o.matrix_world,o.original.matrix_basis))<1e-5 for o in visible)
            counts[lvl]=sum(len(o.data.polygons) for o in visible)
        assert counts==case['triangles'] and counts['near']>counts['far']
        scenes.append(dict(name=name,instances=len(doc['rows']),projectSHA256=sha(project),
              recipeSHA256=sha(recipe),districtSHA256=sc['ws_districtSHA256'],triangles=counts,
              meshPlacementSHA256=digest(objs),maxMatrixError=max(errors),separateLayers=True))
    assert set(model_bank)==set(reg).union(g04['PAV'])
    # Edit a CC0 vertex and a shader socket in memory and restore them. Never save the probe.
    mesh = model_bank['Prop_Crate' if 'Prop_Crate' in reg else sorted(reg)[0]]
    v = mesh.vertices[0]
    old = v.co.copy()
    v.co.x += .001
    mesh.update()
    assert signature(mesh)!=cache[mesh]
    v.co = old
    mesh.update()
    assert signature(mesh)==cache[mesh]
    node, = [n for n in mesh.materials[0].node_tree.nodes if n.type=='BSDF_PRINCIPLED']
    socket = node.inputs['Metallic']
    value = socket.default_value
    socket.default_value = .125 if value!=.125 else .25
    assert socket.default_value!=value
    socket.default_value = value
    assert socket.default_value==value and prior==sha(target)
    report = dict(blendSHA256=prior,blender=bpy.app.version_string,reopened=True,editable=True,scope='review-only',
       missing=0,reviewOnlyLighting=True,scenes=scenes,packedImages=len(textures),textureSetSHA256=digest(textures),
       sharedModels=len(model_bank),meshDataBlocks=len(bpy.data.meshes),materials=len(bpy.data.materials),
       stockBackups=stocks,sourceModelSetSHA256=digest({k:cache[m] for k,m in model_bank.items()}),
       vertexAndSocketUndo=True,externalLibraries=0)
    with (job/'inspection.json').open('x',encoding='utf-8') as f:
        json.dump(report,f,indent=2,ensure_ascii=False)
        f.write('\n')


if __name__=='__main__':
    action, = sys.argv[sys.argv.index('--')+1:]
    {'restore':restore,'inspect':inspect}[action]()
