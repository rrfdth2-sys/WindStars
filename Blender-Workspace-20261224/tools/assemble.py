"""Append selected verified R20 models to editable local Blender asset collections."""
import pathlib,sys,re
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from common import *
from collections import Counter,defaultdict
from world import PARTS,free_mb,relsave,part_rows
from world_check import evaluated,source_matrices,get_points,positions,world_extent,matarr,attrs_checked,library_xyz
from visual import AXIS,native_data,array
import artpack as ap

ACTION,NAME,SELECTION=ARGS
assert re.fullmatch('[a-z][a-z0-9-]{1,34}',NAME)
TARGET=BLENDS/('08_'+NAME+'.blend')
LOCAL=PRIVATE/'workshop'
CHECK=LOCAL/('08_'+NAME+'.json')
assert sha(LOCAL/'index.json')==read(CHECKS/'workshop-index.json')['localIndexSHA256']
INDEX=read(LOCAL/'index.json')
GROUPS={a['key']:a for a in INDEX['groups']}
PART={a['key']:a for a in INDEX['collections']}
def plan():
    demand=defaultdict(set)
    for token in SELECTION.split(','):
        key=token.split('/')[0]
        assert key in PART and (key==token or token in GROUPS),token
        assert key!='30_Sealed','Inspect sealed references only in the original file'
        assert token not in demand[key]
        demand[key].add(token)
    jobs={}
    for key,picks in demand.items():
        s=PART[key];table=LOCAL/s['sourceTable']
        assert key not in picks or len(picks)==1,'Section and subgroup overlap'
        assert sha(table)==s['tableSHA256']
        assert sha(PARTS/(key+'.blend'))==s['fileSHA256']
        assert sha(PRIVATE/'parts'/(key+'.jsonl'))==s['drawTableSHA256']
        with table.open(encoding='utf8') as f:rows=[json.loads(line) for line in f]
        selected=[q for q in rows if key in picks or q['group'] in picks]
        assert selected and all(not q['routeGrant'] for q in selected)
        assert len({q['id'] for q in selected})==len(selected)
        assert len({q['object'] for q in selected})==len(selected)
        jobs[key]=(selected,s['summary']['lights'] if key in picks else 0)
    assert jobs
    return jobs
def aim_cam(col,label,rows):
    low,high=np.asarray(aabb([r['bounds'] for r in rows]))
    center=(low+high)/2;target=Vector((center[0],-center[2],center[1]))
    span=max(1.0,float(np.linalg.norm(high-low)))
    eye=Vector((.55,-.78,.62)).normalized()
    cam=camera(col,label,target+eye*span*1.6,target,span*1.73)
    cam.data.clip_end=max(1000,span*5)
    return cam,target,eye,span
def build(jobs):
    if TARGET.exists() or CHECK.exists():raise FileExistsError('Keep existing assembly')
    s=init('WindStars • '+NAME)
    s['ws_routeGrant']=False;s['ws_selections']=SELECTION
    s.render.resolution_x=1440;s.render.resolution_y=900
    s.world=bpy.data.worlds.new('Review');s.world.color=(.2,.21,.26)
    cam=newcol('00 • 审阅机位')
    rows=[r for group,n in jobs.values() for r in group]
    s.camera,center,eye,span=aim_cam(cam,'01 • 全部',rows)
    view(center,span*1.28,eye,True)
    sources=None;anchors={};protos=set()
    for key,(group,nlights) in jobs.items():
        assert free_mb()>1550,'HOLD memory'
        root=newcol('WS_'+key+' • '+PART[key]['label']);root.asset_mark()
        root['ws_part']=key;root['ws_routeGrant']=False
        root['ws_sourceSHA256']=PART[key]['fileSHA256']
        root.asset_data.description='R20 • '+PART[key]['label']+' • Visual only, original coordinates'
        lookup={q['object']:q for q in group}
        with bpy.data.libraries.load(str(PARTS/(key+'.blend')),link=False,relative=False) as (src,dst):
            assert set(lookup)<=set(src.objects)
            lights=[nm for nm in src.objects if nm.startswith('Point ')] if nlights else []
            assert len(lights)==nlights
            dst.objects=[*lookup,*lights]
        for name,obj in zip([*lookup,*lights],dst.objects,strict=True):
            assert obj and not obj.library and not obj.is_missing
            if obj.type=='LIGHT':
                root.objects.link(obj);continue
            row=lookup[name];gid=row['group'];info=GROUPS[gid]
            if gid not in anchors:
                col=newcol(info['name'],root);anchors[gid]=col;col.asset_mark()
                col['ws_groupID']=gid;col['ws_routeGrant']=False
                col['ws_intent']=info['collisionIntent'];col['ws_anchor']=info['anchorRole']
                x,y,z=info['anchorGameM'][:3];col.instance_offset=(x,-z,y)
                col.asset_data.description=info['name']+' • '+info['category']+' • '+info['anchorRole']
                col.asset_data.tags.new(info['category'])
            c=anchors[gid];c.objects.link(obj)
            assert obj['ws_draw']==row['draw'] and obj['ws_slot']==row['slot']
            obj['ws_reference']=row['id'];obj['ws_routeGrant']=False
            if row['slot']==-1:
                proto=get_points(obj)
                if proto not in protos:
                    if sources is None:sources=newcol('99 • 实例网格原型')
                    sources.objects.link(proto);protos.add(proto)
        aim_cam(cam,key[:2]+' • '+PART[key]['label'],group)
        print('APPEND',key,len(group),nlights,free_mb(),flush=True)
    for i,(gid,col) in enumerate(anchors.items()):
        if gid.startswith('24_Vehicles/') and ('矿车' in col.name or col.name.endswith('• coach') or col.name.endswith('• loco')):
            aim_cam(cam,'V%02d • '%i+col.name,[r for r in rows if r['group']==gid])
    bpy.context.view_layer.update()
    if sources:bpy.context.view_layer.layer_collection.children[sources.name].exclude=True
    note('00 • 使用说明','''本文件通过原始分区追加可编辑对象。选择资产浏览器中的“当前文件”，可按分区和部件查看集合。
保留原标高和米制坐标。带原装配锚点的集合沿用该点，其余保留世界原点。
共享网格影响同类实例。只改一处时请先将对应数据独立化。99 为几何节点原型，默认关闭。
轨道、车门、矿车和装饰均为原帧的美术资料。未迁移碰撞、调度或运行权限。禁止覆盖原工程。''')
    relsave(TARGET)

def audit(jobs):
    assert Path(bpy.data.filepath).resolve()==TARGET
    s=bpy.context.scene
    assert s['ws_selections']==SELECTION and not s['ws_routeGrant']
    assert s.unit_settings.scale_length==1 and s.unit_settings.system=='METRIC'
    for lib in bpy.data.libraries:assert lib.filepath.startswith('//') and not lib.is_missing
    for catalog in [bpy.data.objects,bpy.data.materials,bpy.data.collections,bpy.data.images,bpy.data.meshes,bpy.data.node_groups]:
        assert not any(d.is_missing for d in catalog)
    assert all(d.node_tree for d in bpy.data.materials)
    mats=evaluated();p=ap.Pack();summary=Counter();mx=bx=0;tested=set()
    roots={c['ws_part']:c for c in s.collection.children if c.get('ws_part')}
    assert set(roots)==set(jobs)
    for key,(group,nlights) in jobs.items():
        root=roots[key];assert root.asset_data and not root['ws_routeGrant'] and not root.library
        assert root['ws_sourceSHA256']==PART[key]['fileSHA256']
        assert sum(o.type=='LIGHT' for o in root.objects)==nlights
        members={o['ws_reference']:o for o in root.all_objects if o.type=='MESH'}
        assert len(members)==len(group)
        groups={c['ws_groupID']:c for c in root.children}
        assert set(groups)=={r['group'] for r in group}
        draw={r['id']:r for r in part_rows(key)}
        matrices={};processed=set()
        summary['sections']+=1;summary['groups']+=len(groups);summary['lights']+=nlights
        for item in group:
            o=members[item['id']];c=groups[item['group']];g=GROUPS[item['group']]
            assert c.asset_data and o.name in c.objects and not c['ws_routeGrant']
            assert not o.library and not o['ws_routeGrant'] and o.type=='MESH'
            x,y,z=g['anchorGameM'][:3];assert (c.instance_offset-Vector((x,-z,y))).length<.0001
            r=draw[item['draw']];slot=item['slot'];n=item['count']
            assert o['ws_draw']==r['id'] and o['ws_slot']==slot and o['ws_count']==n
            if r['id'] not in matrices:matrices[r['id']]=source_matrices(p,r)
            if slot==-1:
                proto=get_points(o);mesh=proto.data;vals=mats.pop(r['id'])
                assert len(vals)==n==len(o.data.vertices)
                vals.sort(key=lambda t:t[0])
                bm=np.asarray([m for _,m in vals]);gm=matrices[r['id']]
                summary['nodeInstances']+=n
            else:
                dg=bpy.context.evaluated_depsgraph_get()
                mesh=o.data;bm=np.asarray([matarr(o.evaluated_get(dg).matrix_world)])
                gm=matrices[r['id']][slot:slot+1]
            assert mesh.polygons and mesh.materials and not mesh.is_missing
            if mesh.library:summary['linkedMeshObjects']+=1
            else:summary['localMeshObjects']+=1
            assert item['triangles']==len(mesh.polygons)
            if mesh not in tested:
                if r.get('library'):
                    assert len(library_xyz(r['library']))==len(mesh.vertices)
                else:
                    data,idx,_,_=native_data(p,p.geometries[r['geometry']])
                    attrs_checked(p,r,data,mesh,idx)
                tested.add(mesh)
            real=AXIS.T@bm@AXIS
            mx=max(mx,float(np.max(abs(gm-real))))
            extent=world_extent(positions(mesh),real)
            box=np.stack((extent[:,0].min(0),extent[:,1].max(0)))
            bx=max(bx,float(np.max(abs(box-np.asarray(item['bounds'])))))
            assert mx<.00015 and bx<.00025,(item['id'],mx,bx)
            if 'tints' in r:
                colors=array(p,r['tints'])
                if slot<0:
                    rgb=np.empty((n,4),dtype='f')
                    o.data.attributes['ws_tint'].data.foreach_get('color',rgb.ravel())
                    assert np.max(abs(rgb[:,:3]-colors))<1e-5
                else:assert np.max(abs(np.asarray(o.color[:3])-colors[slot]))<1e-5
            summary['objects']+=1;summary['placements']+=n;summary['triangles']+=n*item['triangles']
        print('CHECK',key,dict(summary),flush=True)
    p.close()
    assert not mats
    report={'schema':1,'fileSHA256':sha(TARGET),'reopened':True,'selection':SELECTION,'counts':dict(summary),
       'sourceSHA256':sha(LOCAL/'index.json'),'materials':len(bpy.data.materials),'packedImages':len(packed()),
       'meshes':len(tested),'maxMatrixDelta':mx,'maxBoundsDeltaM':bx,'routeGrant':False,'activated':False}
    if CHECK.exists():assert read(CHECK)==report
    else:write(CHECK,report)
    print('ASSEMBLY PASS',report,flush=True)

if __name__=='__main__':
    assert __debug__ and ACTION in ('build','audit')
    (build if ACTION=='build' else audit)(plan())
