"""Relatively linked full world plus the approved Jade district at the original coordinates."""
import sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from common import *
from world import PARTS, RESULTS, INVENTORY, relsave, free_mb
from artplan import LABELS
from collections import Counter,defaultdict
from world_check import evaluated

NAMES={'world':'00_WindStars.blend','jade':'04_Jade_Valley.blend'}
AUX={'guides':('05_Field_Guides.blend','WS_Guides','field-guides.json'),
     'actor':('01_Liora_R20.blend','01  Liora • R20','character.json')}
# Alternative levels, sealed works, transient effects and styling of a specific
# camera are available as optional layers. There is only one canonical terrain.
OPTIONAL={'11_Far','30_Sealed','32_Foliage','33_Effects'}
DIST=read(ROOT.parent/'inputs/field-habitat-v1/districts.json')[0]
assert DIST['id']=='jade-valley'
DISTRICT=DIST['field']['bounds']
def hit(bounds):
    (x0,y0,z0),(x1,y1,z1)=bounds
    a,b,c,d=DISTRICT
    return x0<=c and x1>=a and z0<=d and z1>=b
def link_group(path,name,parent):
    with bpy.data.libraries.load(str(path),link=True,relative=False) as (src,dst):
        assert name in src.collections,(name,src.collections[:4])
        dst.collections=[name]
    c=dst.collections[0]
    assert c and not c.is_missing
    parent.children.link(c)
    return c

def label(key):
    return key[:2]+'  '+LABELS[key]
def link_aux(mode,key):
    fn,nm,receipt=AUX[key]
    file=BLENDS/fn
    assert sha(file)==read(CHECKS/receipt)['fileSHA256']
    if mode=='jade':nm='WS_Ref_jade-valley'
    c=newcol('90  配方控制线与锚点' if key=='guides' else '91  角色源文件 • 原点')
    c['ws_aux']=key
    link_group(file,nm,c)
    return c
def visible(mode,key):
    return key not in OPTIONAL

def selections(mode):
    plan={}
    for key in sorted(INVENTORY):
        if mode=='jade' and key in OPTIONAL:continue
        d=read(RESULTS/(key+'-objects.json'))
        names=None if mode=='world' or key=='13_Jade' else [n for n,rec in d.items() if hit(rec[2])]
        if names==[]:continue
        plan[key]=(names, {n:rec for n,rec in d.items() if names is None or hit(rec[2])})
    return plan
def start_scene(mode):
    s=init('WindStars • '+('R20 大世界' if mode=='world' else DIST['title']+' • 实景编辑'))
    s['ws_workspace']=mode
    s['ws_routeGrant']=False
    s['ws_snapshot']=read(CHECKS/'world-inventory.json')['entrySHA256']
    s.render.resolution_x=1440;s.render.resolution_y=900
    s.render.resolution_percentage=100
    s.world=bpy.data.worlds.new('Review • neutral')
    s.world.color=(.18,.22,.28)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active;space.clip_start=.1;space.clip_end=5500
                space.overlay.show_floor=False
                space.shading.color_type='TEXTURE'
                space.shading.show_cavity=True;space.shading.cavity_type='WORLD'
    return s
def cameras(mode,s):
    cam=newcol('00  审阅相机 • 不导出')
    if mode=='jade':
        v=(127,-181,10);eye=(137,-212,26)
        s.camera=camera(cam,'01 • 村舍与街道',eye,v,48)
        camera(cam,'02 • 栖灯谷俯视',(161,-165,258),(161,-165,2),215)
        camera(cam,'03 • 桥东灯',(169,-207,15),(157,-196,9),29)
        camera(cam,'04 • 地下回廊',(184,-167,-3),(184,-157,-5),16)
        view(v,48,Vector(eye)-Vector(v),True)
    else:
        v=(50,0,15)
        s.camera=camera(cam,'01 • 全区俯视',(50,0,950),v,870)
        camera(cam,'02 • 斜视',(368,-595,448),v,795)
        camera(cam,'03 • 栖灯谷',(141,-215,25),(124,-177,10),62)
        camera(cam,'04 • 地下区域',(-109,130,96),(-109,130,-12),241)
        view(v,665,(.32,-.68,.78),True)
    cam['ws_role']='review only'
def build(mode):
    path=BLENDS/NAMES[mode]
    if path.exists():raise FileExistsError(path)
    s=start_scene(mode);plan=selections(mode)
    assert free_mb()>(2350 if mode=='world' else 1800),'HOLD low free memory'
    wrappers={}
    for key,(names,d) in plan.items():
        file=PARTS/(key+'.blend')
        assert sha(file)==read(RESULTS/(key+'.json'))['fileSHA256']
        c=newcol(label(key))
        c['ws_key']=key;c['ws_file']='parts/'+file.name
        c['ws_linkedObjects']=len(d);c['ws_routeGrant']=False
        c['ws_whole']=names is None
        wrappers[key]=c
        if names is None:link_group(file,'WS_'+key,c)
        else:
            # Preserve intact boundary-spanning tiles, bridges, cave networks,
            # and multi-point draw groups. No script clips the canonical mesh.
            with bpy.data.libraries.load(str(file),link=True,relative=False) as (src,dst):
                assert set(names)<=set(src.objects)
                dst.objects=list(names)
            byname={o.name:o for o in dst.objects}
            assert len(byname)==len(names)
            for n in names:
                o=byname[n]
                assert o and not o.is_missing
                c.objects.link(o)
        print('LINK',key,len(d),free_mb(),flush=True)
        assert free_mb()>1450,'HOLD working set'
    wrappers['guides']=link_aux(mode,'guides')
    if mode=='world':wrappers['actor']=link_aux(mode,'actor')
    cameras(mode,s)
    bpy.context.view_layer.update()
    for k,c in wrappers.items():
        if k in AUX or not visible(mode,k):
            bpy.context.view_layer.layer_collection.children[c.name].exclude=True
    intro='''这是原始 R20 视觉模型的分区链接工程。场景单位为米，游戏 XYZ 对应 Blender 的 X、−Z、Y。
按大纲中的编号打开同级 parts 目录里的 .blend 编辑源网格。文件菜单中的外部数据可刷新链接。
只改一个实例时请先另存场景并创建本地副本。不要把未审核的编辑结果覆盖回游戏。
00 仅为审阅相机。90 为配方坐标、道路、洞穴和原始结构控制点。锚点不能替代模型。
轨道、列车、站牌是原始视觉对象，没有通行授权。水面和风摆只保留此帧的基础数据。
'''
    detail='''整区已按文件链接。11 远景、30 封闭段、32 动态草木、33 特效和 90、91 默认关闭。
看地下时可在大纲暂时关闭 10 地表。看原始远景请先关掉相同区域的近景，避免叠加。
91 是角色原点参考，全部动作和专用机位在 01_Liora_R20.blend。
如需轻量编辑，请直接打开 04_Jade_Valley.blend 或需要修改的 parts 文件。
''' if mode=='world' else '''示范区的范围来自原始 field.bounds。保留房屋、路灯、五条道路和所有正式模型。
地形和洞穴在区界处保持完整，跨界实例组也会保留组内其他成员。可在大纲切换分组。
查看地下室和洞穴时请先关闭 10 地表及 19 水体。地表外的物体没有平移。
'''
    note('00 • 先读',intro+detail)
    relsave(path)

def audit(mode):
    path=BLENDS/NAMES[mode]
    assert Path(bpy.data.filepath).resolve()==path
    s=bpy.context.scene;assert s['ws_workspace']==mode and not s['ws_routeGrant']
    assert s.unit_settings.system=='METRIC' and s.unit_settings.scale_length==1
    plan=selections(mode)
    for lib in bpy.data.libraries:
        assert not lib.is_missing and lib.filepath.startswith('//'),(lib.name,lib.filepath)
    for datas in [bpy.data.objects,bpy.data.materials,bpy.data.meshes,bpy.data.images,bpy.data.node_groups,bpy.data.collections]:
        assert not any(d.is_missing for d in datas)
    wrappers={c['ws_key']:c for c in s.collection.children if c.get('ws_key')}
    assert set(wrappers)==set(plan)
    layer=bpy.context.view_layer.layer_collection
    counts=Counter();featureIds=set();draws=set();wires=set();households=Counter()
    grouped=evaluated()
    pcount=[]
    for key,c in wrappers.items():
        names,d=plan[key]
        assert layer.children[c.name].exclude!=visible(mode,key)
        assert c['ws_linkedObjects']==len(d) and c['ws_routeGrant']==False
        current=[o for o in c.all_objects if o.type=='MESH']
        assert len(current)==len(d),(key,len(current),len(d))
        for o in current:
            ref=d[o.name]
            draw,slot,bounds,g,faces,count=ref
            assert o.library and o.library.name==key+'.blend',(o.library.name,key)
            assert o['ws_draw']==draw and o['ws_slot']==slot and o['ws_count']==count
            assert (draw,slot) not in draws
            draws.add((draw,slot));counts['objects']+=1
            counts['placements']+=count;counts['trianglesWithInstances']+=faces*count
            if visible(mode,key):
                counts['defaultPlacements']+=count
                counts['defaultTriangles']+=faces*count
                if slot==-1:
                    assert len(grouped.pop(draw,[]))==count,(key,draw,count)
                    counts['evaluatedNodeInstances']+=count
            if 'ws_id' in o:featureIds.add(o['ws_id'])
            if o['ws_label'].startswith('network/way/'):wires.add(o['ws_label'].split('/')[-1])
            if key=='13_Jade' and 'jade-' in o['ws_label']:households[o['ws_label'].split('.')[-1]]+=1
        pcount.append({'name':key,'linkedObjects':len(current),'enabled':visible(mode,key)})
    assert not grouped
    for f in DIST['features']:
        if f['kind']=='model':assert f['id'] in featureIds,f
    assert all(w['id'] in wires for w in DIST['ways'])
    for st in DIST['structures']:
        assert households[st['id']]==(910 if st['kind']=='inn' else 3),st['id']
    if mode=='world':
        totals=read(CHECKS/'world-parts.json')['actual']
        assert all(counts[k]==totals[k] for k in ('objects','placements','trianglesWithInstances'))
        assert len(featureIds)==163
        assert any(len(o.data.bones)==65 for o in s.objects if o.type=='ARMATURE')
    else:assert len(featureIds)==77
    for c in s.collection.children:
        if c.get('ws_aux'):assert layer.children[c.name].exclude
    n=len(packed())
    proof={'schema':'windstars.blender.linked.v1','mode':mode,'fileSHA256':sha(path),
           'relativeLibraries':len(bpy.data.libraries),'missing':0,'packedImages':n,
           'verifiedFeatures':len(featureIds),'jadeWays':len(DIST['ways']),'jadeStructures':len(DIST['structures']),
           'reopened':True,'railPermission':False,'counts':dict(counts),'parts':pcount,
           'notes':'Full links to matched visual objects, including whole boundary-spanning meshes and instance groups.'}
    write(CHECKS/('hub-'+mode+'.json'),proof)
    print('HUB CHECK',mode,len(wrappers),dict(counts),len(featureIds),n,flush=True)
if __name__=='__main__':
    action,mode=ARGS
    assert mode in NAMES and action in ('build','audit')
    (build if action=='build' else audit)(mode)
