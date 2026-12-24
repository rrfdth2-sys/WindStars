"""Low-memory build and fresh-process verification of one or more visual partitions."""
import sys,pathlib,gc,ctypes
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from common import *
import artpack as ap
from artplan import LABELS
from visual import *

PARTS=BLENDS/'parts'
INVENTORY=read(PRIVATE/'partitions.json')
RESULTS=PRIVATE/'audits'
def free_mb():
    if os.name!='nt':return 65536
    buf=ctypes.create_string_buffer(64);buf[0]=64
    assert ctypes.windll.kernel32.GlobalMemoryStatusEx(buf)
    return struct.unpack('II7Q',buf.raw)[3]//1048576

def part_rows(key):
    assert key in INVENTORY
    with (PRIVATE/'parts'/(key+'.jsonl')).open(encoding='utf8') as f:rows=[json.loads(x) for x in f]
    assert sum(r['count'] for r in rows)==INVENTORY[key]['logicalInstances']
    return rows

def relsave(path):
    path=path.resolve()
    assert ROOT in path.parents
    if path.exists():raise FileExistsError('Preserving existing work '+path.name)
    bpy.context.preferences.filepaths.save_version=0
    bpy.context.view_layer.update()
    for lib in bpy.data.libraries:
        if lib.parent:continue
        full=Path(bpy.path.abspath(lib.filepath)).resolve()
        assert BLENDS in full.parents and full.exists(),full
        lib.filepath='//'+os.path.relpath(full,path.parent).replace(os.sep,'/')
    assert bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True,relative_remap=False,check_existing=False)=={'FINISHED'}
    print('SAVED',path.name,path.stat().st_size,flush=True)

def sublabel(key,r,slot,xyz):
    f=r.get('features',{}).get(str(slot))
    if f:return f['owner']+' • '+str(f['layer'])
    if r.get('cart'):return '矿车 • '+str(r['cart'])
    x,y,z=xyz
    if key=='24_Vehicles':
        return '客车 • '+(r['ancestors'][-1]['name'] or '车身')
    if key=='10_Terrain':
        return '扩展地表' if r['label'] else '地表 • Z '+str(round(z))
    if key=='12_E09':return r.get('library',r['phase'])
    if key=='11_Far':return '远景 • '+(r.get('library') or r['phase'])
    if key=='30_Sealed':return '原样封存 • closed-survey'
    if r['label']:
        names=[a['name'] for a in r['ancestors'] if a['name']]
        if names:return names[-1]
        if r['name'].startswith('network/way/'):return '栖灯谷 • 道路'
        if r['name'].startswith('network/rock'):return '连续岩层'
        return r['name'].split('/')[0]
    return '%s  |  Y %d…%d m'%(r['phase'],math.floor(y/20)*20,math.floor(y/20)*20+20)

def lights(key,root):
    col=None
    for a in ap.rows('lights'):
        if a['intensity']<=0:continue
        dst='19_Water' if a['phase']=='expedition' else ('13_Jade' if a['matrix'][12]>90 else '15_Valley')
        if dst!=key:continue
        if col is None:col=newcol('原始点光源 • 位置与颜色',root)
        lamp=bpy.data.lights.new('Point %d'%a['id'],'POINT')
        lamp.color=a['color'];lamp.energy=a['intensity']
        lamp.use_custom_distance=True;lamp.cutoff_distance=a['distance']
        o=bpy.data.objects.new(lamp.name,lamp);col.objects.link(o)
        o.location=C.to_3x3()@Vector(a['matrix'][12:15])
        o['ws_gameIntensity']=a['intensity'];o['ws_gameId']=a['id']
    return len(col.objects) if col else 0

def build(p,key,rows):
    file=PARTS/(key+'.blend')
    if file.exists():raise FileExistsError('Keep existing partition '+key)
    s=init('WindStars • '+LABELS[key])
    root=newcol('WS_'+key)
    root['ws_entry']=p.meta['entry'];root['ws_label']=LABELS[key]
    root['ws_part']=key;root['ws_script']='tools/world.py'
    root['ws_policy']='Visual reference. No collision edits. No service grants.'
    root['ws_logicalInstances']=INVENTORY[key]['logicalInstances']
    s['ws_part']=key
    groups={};prototypes={};sources=None
    meshes=Meshes(p,rows)
    def child(label):
        if label not in groups:
            col=newcol(label,root);col['ws_group']=label
            groups[label]=col
        return groups[label]
    centers=[]
    for r in rows:
        matrices=batch(p,r)
        centers.append(matrices[:,:3,3])
        tints=array(p,r['tints']) if 'tints' in r else None
        data=meshes.get(r)
        name='%05d • %s'%(r['id'],identifier(r))
        points=r['count']>LIMIT
        for i in range(1 if points else r['count']):
            f=r.get('features',{}).get(str(i))
            label=sublabel(key,r,i,coords_game(matrices[i,:3,3]))
            col=child(label)
            if points:
                if data not in prototypes:
                    if sources is None:sources=newcol('99 • 原型 | 编辑此处会修改整组实例')
                    proto=bpy.data.objects.new('Source • '+data.name,data);sources.objects.link(proto)
                    proto['ws_prototype']=True
                    prototypes[data]=proto
                o=instances(col,name,prototypes[data],matrices,tints)
            else:
                o=bpy.data.objects.new(f['id'] if f else (('%05d.%03d • '%(r['id'],i)+identifier(r)) if r['count']>1 else name),data)
                col.objects.link(o)
                o.rotation_mode='QUATERNION'
                o.matrix_world=Matrix(matrices[i].tolist())
                if tints is not None:
                    o.color=(*tints[i],1)
                    if r.get('library'):meshes.paint.apply_library_tint(o)
            o['ws_draw']=r['id'];o['ws_root']=r['root']
            o['ws_slot']=-1 if points else i;o['ws_count']=r['count'] if points else 1
            o['ws_label']=r['label'];o['ws_phase']=r['phase']
            o['ws_frameVisible']=r['visible'];o['ws_far']=r['isFar']
            if r['cart']:o['ws_cart']=r['cart']
            if r.get('library'):o['ws_source']=r['library']
            if f:
                for k,v in f.items():o['ws_'+k]=v
            if key=='30_Sealed':o['ws_service']=False
    if sources is not None:
        bpy.context.view_layer.layer_collection.children[sources.name].exclude=True
    nlights=lights(key,root)
    center=np.concatenate(centers)
    lo=center.min(axis=0);hi=center.max(axis=0);dist=np.linalg.norm(hi-lo)
    target=(lo+hi)*.5;distance=max(8,dist*.7)
    if key=='13_Jade':target=(122,-174,11);distance=43
    if key=='24_Vehicles':target=np.mean(centers[:19],axis=0).flatten();distance=5
    if key=='10_Terrain':target=(0,0,8);distance=540
    if key=='18_Caves':target=(0,0,-10);distance=520
    view(target,distance,(3,-6,4),True)
    note('00 • 使用说明',LABELS[key]+'''
真实游戏坐标已转成 Blender 的 X、−Z、Y，单位为米。该文件属于 R20 视觉分区。
修改独立模型可直接进入编辑模式。重复模型共享网格，可先设为单用户。
大批次保留原始位置点，ws_rotation 为 XYZ 欧拉角，ws_scale 为缩放，ws_slot 对应源实例。
要修改成组实例的原型，请在大纲展开 99 原型集合并暂时启用。完成编辑后重新将它排除。
WS • 开头的链接网格请在 02_Forge_E09.blend 修改，或另存为本地副本。
材质带 ws_staticShaderApproximation 标记的项目只提供静态颜色参考。点光源功率单位与游戏不同。
本文件没有碰撞替身或运行权限。车道、平台、封闭段和归档挡架不作放行。请另存编辑成果。''')
    print('BUILD',key,'draws',len(rows),'editable',len(meshes.memo),'library',len(meshes.lib),'groups',len(groups),'sources',len(prototypes),'lights',nlights,flush=True)
    relsave(file)

def main():
    action,*keys=ARGS
    if keys==['all']:keys=sorted(INVENTORY)
    assert keys and action in ('build','audit')
    PARTS.mkdir(exist_ok=True);RESULTS.mkdir(exist_ok=True)
    ap.audit();p=ap.Pack()
    try:
        for key in keys:
            rows=part_rows(key)
            print('PART',key,action,'available MiB',free_mb(),flush=True)
            assert free_mb()>=1800,'HOLD low free memory'
            if action=='build':build(p,key,rows)
            else:
                from world_check import audit
                audit(p,key,rows)
            gc.collect()
    finally:p.close()

if __name__=='__main__':main()
