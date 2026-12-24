"""Authoring scenes compiled by Studio. Retain full R20 elsewhere and scope generated rock to the tested district."""
import sys,pathlib,re
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
import bmesh
from common import *
from world import relsave, free_mb, RESULTS, PARTS
from visual import *
from world_check import evaluated,world_extent,attrs_checked
from collections import Counter
from artplan import path as drawlabel

action,job_id=ARGS
assert re.fullmatch(r'[a-z][a-z0-9-]{1,34}',job_id)
JOBS=ROOT/'forge'/job_id
JOB=read(JOBS/'studio-index.json')
D=read(ROOT.parent/'inputs/field-habitat-v1/districts.json')[0]
DISTRICT=D['field']['bounds']
FILE=BLENDS/('07_Forge_Villages.blend' if job_id=='village-pair' else '07_'+job_id+'.blend')
assert 1<=len(JOB['jobs'])<=4
assert JOB['nativeSchema']==2 and not JOB['activated'] and not JOB['routeGrant']
def check_path(b):
    assert re.fullmatch(r'[a-z][a-z0-9-]{1,34}',b['id'])
    d=JOBS/b['id']
    assert d.resolve().parent==JOBS.resolve()
    assert sha(d/'scene.project.json')==b['projectSHA256']
    assert sha(d/'plants-props.glb')==b['assemblySHA256']
    assert ap.audit(d)['dataSHA256']==b['packetDataSHA256']
    return d
def raw_rock(folder):
    q=ap.Pack(folder)
    try:
        r=next(t for t in ap.rows('rows',folder) if t['name']=='network/rock')
        g=q.geometries[r['geometry']]
        assert np.array_equal(batch(q,r)[0],np.eye(4))
        vs=array(q,g['attributes']['position']).copy();ii=array(q,g['index']).flatten().reshape(-1,3)
        return vs[ii].copy()
    finally:q.close()
def hit(a):
    a=np.asarray(a)
    x,z,u,w=DISTRICT
    return (a[:,:,0].min(1)<=u)&(a[:,:,0].max(1)>=x)&(a[:,:,2].min(1)<=w)&(a[:,:,2].max(1)>=z)
def signatures(value):
    return Counter(tuple(v.flatten()) for v in value)
def compare_rock(folder):
    a=raw_rock(ap.WORLD);b=raw_rock(folder)
    expected=signatures(a[hit(a)]);actual=signatures(b[hit(b)])
    assert expected==actual and expected.total()>0
    return {'referenceFull':len(a),'trialFull':len(b),'sameOrientedTrianglesInDistrict':expected.total(),
            'onlyInReferenceOutside':(signatures(a)-signatures(b)).total(),'onlyInTrialOutside':(signatures(b)-signatures(a)).total()}
def retain_district(mesh):
    idx=np.empty(len(mesh.loops),dtype='i')
    mesh.loops.foreach_get('vertex_index',idx)
    keep=hit(coords_game(verts(mesh))[idx.reshape(-1,3)])
    bm=bmesh.new()
    try:
        bm.from_mesh(mesh)
        bm.faces.index_update()
        bmesh.ops.delete(bm,geom=[f for f in bm.faces if not keep[f.index]],context='FACES')
        bm.to_mesh(mesh)
    finally:bm.free()
    mesh.update()
    assert len(mesh.polygons)==int(keep.sum())
    mesh['ws_region']=D['id']
def source_objects(parent):
    c=newcol('00  共享场景 • 原始地形、道路、洞口和街灯',parent)
    for key in ('10_Terrain','13_Jade','19_Water'):
        data=read(RESULTS/(key+'-objects.json'))
        def include(row):
            return hit(np.asarray([row[2]]))[0] and (key!='13_Jade' or 'jade-home-' not in row[3])
        names=[name for name,v in data.items() if include(v)]
        file=PARTS/(key+'.blend')
        assert sha(file)==read(RESULTS/(key+'.json'))['fileSHA256']
        with bpy.data.libraries.load(str(file),link=True,relative=False) as (src,dst):
            assert set(names)<=set(src.objects)
            dst.objects=names[:]
        sub=newcol(key,c)
        for o in dst.objects:
            assert o and not o.is_missing
            sub.objects.link(o)
def make_asset(name,title,parent,anchor):
    c=newcol(name,parent)
    c.asset_mark();c.asset_data.tags.new('WindStars');c.asset_data.tags.new('Studio')
    c.asset_data.description=title
    c.instance_offset=C.to_3x3()@Vector(anchor[:3])
    c['ws_scope']='isolated';c['ws_gameAnchor']=list(anchor[:3]);c['ws_routeGrant']=False
    return c
def add_variant(parent,b,p,entries,assets):
    folder=JOBS/b['id'];name=b['id']
    c=make_asset('WS_'+name,name+' • Studio 2',parent,D['start'])
    c['ws_recipe']=b['projectSHA256'];c['ws_id']=name
    c['ws_parameters']=json.dumps(b['parameters'],separators=(',',':'))
    homes={s['id']:s for s in D['structures'] if s['kind']=='inn'}
    groups={s:make_asset(name+' • '+s,'原生客栈 • '+s,c,h['at']) for s,h in homes.items()}
    lamps=read(folder/'bearings.json')
    groups['mine-lamps']=make_asset(name+' • 矿灯','原矿灯及实测支承',c,lamps[0]['at'])
    groups['geology']=make_asset(name+' • 岩层','区内逐面匹配的连续岩体',c,next(f['points'][0] for f in D['features'] if f['kind']=='portal'))
    vegetation=make_asset(name+' • 植物和陈设','由原生 Forge 模板生成',c,D['start'])
    meshes=Meshes(p,entries)
    proof=compare_rock(folder)
    for r in entries:
        r['label']=drawlabel(r)
        owner=r['phase'];col=groups[owner]
        mesh=meshes.get(r)
        if owner=='geology':retain_district(mesh)
        matrices=batch(p,r)
        colors=array(p,r['tints']) if 'tints' in r else None
        # This local batch has at most 63 stems. Keep every part directly selectable.
        assert r['count']<=100
        for i,m in enumerate(matrices):
            o=bpy.data.objects.new(name+' • '+str(r['id'])+'-'+str(i)+' '+(r['name'] or owner),mesh)
            col.objects.link(o);o.rotation_mode='QUATERNION';o.matrix_world=Matrix(m.tolist())
            o['ws_draw']=r['id'];o['ws_slot']=i;o['ws_phase']=owner
            if colors is not None:
                assert r['count']<=LIMIT
                o.color=(*colors[i],1)
    for row in ap.rows('lights',folder):
        lamp=bpy.data.lights.new('Lamp • '+name,'POINT')
        lamp.color=row['color'];lamp.energy=row['intensity']
        lamp.use_custom_distance=True;lamp.cutoff_distance=row['distance']
        o=bpy.data.objects.new(lamp.name,lamp);groups[row['phase']].objects.link(o)
        o.location=C.to_3x3()@Vector(row['matrix'][12:15])
    for row in read(folder/'instances.json'):
        o=bpy.data.objects.new(name+' • '+row['id'],assets[row['model']]);vegetation.objects.link(o)
        o['ws_feature']=row['id'];o['ws_assetId']=row['asset'];o['ws_solid']=row['solid']
        o['ws_layer']=row['layer'];o.rotation_mode='QUATERNION'
        o.matrix_world=C@Matrix(np.asarray(row['matrix']).reshape(4,4).T.tolist())@CI
        o.color=(*row['rgb'],1)
        if row['rgb']!=[1,1,1]:meshes.paint.apply_library_tint(o)
    print('VARIANT',name,len(c.all_objects),proof,flush=True)
    return c

def build():
    if FILE.exists():raise FileExistsError('Use a new batch id to preserve the existing artist scene')
    assert free_mb()>1950,'HOLD low memory'
    s=init('Studio • '+job_id)
    files=[check_path(b) for b in JOB['jobs']]
    assets=library_meshes({x['model'] for f in files for x in read(f/'instances.json')})
    source_objects(s.collection)
    variants=[]
    for b,f in zip(JOB['jobs'],files):
        p=ap.Pack(f)
        try:variants.append(add_variant(s.collection,b,p,list(ap.rows('rows',f)),assets))
        finally:p.close()
    for c in variants[1:]:bpy.context.view_layer.layer_collection.children[c.name].exclude=True
    cams=newcol('98  审阅相机')
    s.camera=camera(cams,'01 • 房屋与路旁植物',(135,-205,24),(123,-175,11),49)
    camera(cams,'02 • 洞穴入口',(170,-204,14),(175,-184,6),31)
    camera(cams,'03 • 角楼和屋脊',(140,-190,21),(134,-172,11.5),23)
    view((123,-175,11),51,(12,-30,13),True)
    note('00 • 先读','''由现有 Studio 的两个正式字段模板和实际 Three 组件编译。各方案均在原位，大纲一次只显示一个 WS_ 集合。
00 为共享实景。客栈、植被、岩层、矿灯分集合，使用原锚点，可在资产浏览器检索 Studio。
矿灯依靠原地形表面支承，位置不可随意复用。地表、道路和地下控制数据保持不变。
工坊试验场完整地下网格与 R20 在区外不同。这里仅保留区域内逐面核对过的原生岩层。
项目文件位于对应 forge 批次目录的 scene.project.json。未接入正式地图或乘车权限。''')
    relsave(FILE)

def audit():
    assert Path(bpy.data.filepath).resolve()==FILE
    assert all(not lib.is_missing and lib.filepath.startswith('//') for lib in bpy.data.libraries)
    assert not any(d.is_missing for db in (bpy.data.objects,bpy.data.meshes,bpy.data.images,bpy.data.materials) for d in db)
    layers=bpy.context.view_layer.layer_collection.children
    result=[]
    initial={x.name:x.exclude for x in layers}
    for i,b in enumerate(JOB['jobs']):
        folder=check_path(b);name=b['id']
        c=bpy.data.collections['WS_'+name]
        assert c.asset_data and c['ws_recipe']==b['projectSHA256'] and not c['ws_routeGrant']
        assert initial[c.name]==(i!=0)
        def show(group):
            if group.exclude:group.exclude=False
            for sub in group.children:show(sub)
        for j,variant in enumerate(JOB['jobs']):
            item=layers['WS_'+variant['id']]
            if j==i:show(item)
            elif not item.exclude:item.exclude=True
        bpy.context.view_layer.update()
        dg=bpy.context.evaluated_depsgraph_get()
        assert not layers[c.name].exclude and all(not sub.exclude for sub in layers[c.name].children)
        assert all(o.name in bpy.context.view_layer.objects for o in c.all_objects)
        assert all(v.asset_data for v in c.children)
        objects=[o for o in c.all_objects if o.type=='MESH']
        generated={(o['ws_draw'],o['ws_slot']):o for o in objects if 'ws_draw' in o}
        registry={o['ws_feature']:o for o in objects if 'ws_feature' in o}
        assert len(registry)==b['registryPlacements'] and len(generated)+len(registry)==len(objects)
        expect=read(folder/'instances.json')
        peak=bound=0;tested=set();faces=0
        for item in expect:
            o=registry[item['id']]
            assert o.data.library and o['ws_assetId']==item['asset'] and len(o.data.polygons)==item['triangles']
            assert np.max(abs(np.array(o.color[:3])-item['rgb']))<1e-5
            ref=np.array(item['matrix']).reshape(4,4).T
            actual=AXIS.T@np.array(o.evaluated_get(dg).matrix_world)@AXIS
            peak=max(peak,float(abs(actual-ref).max()))
            xyz=coords_game(verts(o.data))
            a=world_extent(xyz,actual[None,:,:])[0]
            bound=max(bound,float(np.max(np.abs(a-item['gameBounds']))))
            faces+=len(o.data.polygons)
        assert faces==b['assetTriangles']
        proof=compare_rock(folder);p=ap.Pack(folder)
        total=0;lights=0
        for r in ap.rows('rows',folder):
            for j,m in enumerate(batch(p,r)):
                o=generated[r['id'],j]
                peak=max(peak,float(np.max(abs(np.asarray(o.evaluated_get(dg).matrix_world)-m))))
                if o.data not in tested:
                    if r['phase']=='geology':
                        idx=np.empty(len(o.data.loops),dtype='i');o.data.loops.foreach_get('vertex_index',idx)
                        triangles=coords_game(verts(o.data))[idx.reshape(-1,3)]
                        src=raw_rock(ap.WORLD)
                        assert signatures(triangles)==signatures(src[hit(src)])
                    else:
                        values,ii,_,_=native_data(p,p.geometries[r['geometry']])
                        attrs_checked(p,r,values,o.data,ii)
                    tested.add(o.data)
                if 'tints' in r:
                    assert np.max(abs(np.asarray(o.color[:3])-array(p,r['tints'])[j]))<1e-5
                if r['name']=='glass-lens':lights+=1
                faces+=len(o.data.polygons);total+=1
        p.close()
        assert total==len(generated) and lights==b['lamps']['total']
        assert peak<.0001 and bound<.0002,(name,peak,bound)
        assert sum(o.type=='LIGHT' for o in c.all_objects)==2
        result.append({'job':name,'modelFeatures':len(registry),'proceduralPlacements':len(generated),'trianglesExcludingSharedContext':faces,
            'supportedLamps':lights,'rockComparison':proof,'maxTransformDelta':peak,'maxFeatureBoundsDeltaM':bound,
            'distinctProceduralMeshes':len(tested),'assetGroups':1+len(c.children),'mode':'native schema 2 / isolated'})
        print('JOB CHECK',result[-1])
    data={'fileSHA256':sha(FILE),'reopened':True,'packedImages':len(packed()),'missing':0,'routeGrant':False,'jobs':result}
    write(JOBS/'blender-check.json',data)
    if job_id=='village-pair':write(CHECKS/'forge-villages.json',data)
if __name__=='__main__':
    if action=='build':build()
    elif action=='audit':audit()
    else:raise ValueError('build | audit')
