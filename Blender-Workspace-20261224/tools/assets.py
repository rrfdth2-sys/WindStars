"""Create an editable, packed catalog of approved E09 meshes plus the actual pavilion LOD pair."""
import pathlib,sys
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from common import *

FILE=BLENDS/'02_Forge_E09.blend'
CATALOG=read(PRIVATE/'catalog.json')
META=read(PRIVATE/'inputs.json')
ROWS={row['name']:row for row in CATALOG['assets']}
PAVILIONS={'Pavilion':'pavilion','Pavilion_Far':'pavilion-far'}

def describe(o,name,c):
    a=ROWS.get(name)
    if a:
        row={'assetId':a['id'],'sourceSHA256':a['packSha256'],'sourceVariant':a['version'],
             'intent':a['collisionIntent'],'lod':a['lod'] or '', 'terrain':' / '.join(a['terrainTags']),
             'license':a['license'],'foundationY':a['groundMinY'],'sourceName':name}
    else:
        key=PAVILIONS[name]
        row={'assetId':key+'.glb#Pavilion','sourceSHA256':META[key]['original'],'sourceVariant':'R20 preview',
             'intent':'host building only','lod':'pavilion-far.glb' if key=='pavilion' else '',
             'terrain':'host placements only','license':'project-specific','sourceName':'Pavilion'}
    for k,v in row.items():o['ws_'+k]=v
    c.asset_mark();c.asset_data.description=row['assetId']+' | '+row['terrain']
    c.asset_data.tags.new('WindStars')
    c.asset_data.tags.new(a['category'] if a else '建筑')
    c['ws_assetId']=row['assetId']
    o.data.name='WS • '+name

def build():
    s=init('WindStars • Forge 素材库')
    originals=newcol('01  Source • 原点编辑')
    shelf=newcol('02  Shelf • 仅供浏览')
    assets=import_file(PRIVATE/'scenery.glb')
    assert {o.name for o in assets}==set(ROWS)
    for key,path in PAVILIONS.items():
        [o]=import_file(PRIVATE/(path+'.glb'))
        o.name=key;assets.append(o)
    groups={}
    for o in assets:
        a=ROWS.get(o.name)
        category=a['category'] if a else '建筑'
        if category not in groups:groups[category]=newcol(category,originals)
        col=newcol('WS_'+o.name,groups[category]);move(o,col);describe(o,o.name,col)
    # Shelf offsets are deliberately applied only to reference empties. The editable
    # originals remain centered at their exact glTF origin for all downstream calls.
    layout=[['Prop_Crate','Prop_WoodenFence_Single','Prop_Wagon','Prop_Vine1'],
            ['RockPath_Round_Wide','Rock_Medium_1','Rock_Medium_3','Fern_1','Flower_3_Group','Bush_Common_Flowers'],
            ['CommonTree_1','CommonTree_5','Pine_2','Pine_5','TwistedTree_1'],
            ['Pavilion','Pavilion_Far']]
    for row,names in enumerate(layout):
        for i,name in enumerate(names):
            col=bpy.data.collections['WS_'+name]
            inst=bpy.data.objects.new('Review • '+name,None)
            shelf.objects.link(inst)
            inst.instance_type='COLLECTION';inst.instance_collection=col
            inst.empty_display_size=.08
            inst.location=((i-(len(names)-1)/2)*[4.5,4.1,9,14][row],[0,5,14,28][row],-min(p[2] for p in bpy.data.objects[name].bound_box))
    bpy.context.view_layer.layer_collection.children[originals.name].exclude=True
    view((0,12,3),40,(14,-41,21),True)
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':area.spaces.active.shading.color_type='TEXTURE'
    note('00 · 使用说明',"""素材来自当前工程。此文件不含永久地图放置。
02 Shelf 是陈列架，位置只用于看模型。01 Source 内的原件统一保留原始局部坐标。
编辑某个素材时，可选中实例并按 Tab 进入集合编辑，或在大纲中打开 01 Source，单独显示目标集合。
在资产浏览器的“当前文件”中可使用所有标记的集合。每件的自定义属性记有原资产 ID、比例依据、碰撞意图和源哈希。
只有 E09 审核过的 15 件可参与原生 Forge 模型配方。Pavilion 与远景版为游戏建筑组件，由既有宿主调用。
所有地形、道路、门洞和角色控制以原游戏为准。碰撞仅作为说明，不建成可见外壳。""")
    assert len(packed())>=15
    save(FILE)

def audit():
    assert pathlib.Path(bpy.data.filepath).resolve()==FILE
    s=bpy.context.scene
    bpy.context.view_layer.layer_collection.children['01  Source • 原点编辑'].exclude=False
    bpy.context.view_layer.layer_collection.children['02  Shelf • 仅供浏览'].exclude=True
    bpy.context.view_layer.update()
    rows=[]
    scenery=GLB(PRIVATE/'scenery.glb')
    for name in [*ROWS,*PAVILIONS]:
        o=bpy.data.objects[name];src=ROWS.get(name) or META[PAVILIONS[name]]['nodes'][0]
        donor=scenery if name in ROWS else GLB(PRIVATE/(PAVILIONS[name]+'.glb'))
        parts=donor.prim(name if name in ROWS else 'Pavilion')
        # LOD meshes may share a whole position buffer but reference a subset.
        # Only vertices used by this level's triangles contribute to visual bounds.
        expected=aabb(np.concatenate([donor.read(p['attributes']['POSITION'])[donor.read(p['indices']).flatten()] for p in parts]))
        bound=aabb(coords_game(verts(o.data)))
        delta=float(np.max(np.abs(np.asarray(bound)-expected)))
        assert delta<2e-5,(name,bound,expected)
        assert np.allclose(o.matrix_world,Matrix.Identity(4)),name
        assert len(o.data.polygons)==src['triangles'],(name,len(o.data.polygons),src['triangles'])
        assert o.users_collection[0].asset_data and o.type=='MESH' and not o.library
        assert len(o.data.materials)>0 and all(mat.node_tree for mat in o.data.materials)
        rows.append({'name':name,'id':o['ws_assetId'],'vertices':len(o.data.vertices),'triangles':len(o.data.polygons),
                     'materials':len(o.data.materials),'maxBoundsErrorM':delta,'unusedSourceVertices':src['vertices']-len(o.data.vertices),'uvLayers':len(o.data.uv_layers)})
    imgs=packed()
    export_file(EXPORTS/'E09.blender.glb',[bpy.data.objects[n] for n in ROWS])
    export_file(EXPORTS/'Prop_Crate.blender.glb',[bpy.data.objects['Prop_Crate']])
    for name,key in PAVILIONS.items():
        o=bpy.data.objects[name]
        # Export the far level under its actual node identifier as in its source file.
        if name!='Pavilion':
            bpy.data.objects['Pavilion'].name='Pavilion_Near'
            o.name='Pavilion'
        export_file(EXPORTS/(key+'.blender.glb'),[o])
    blends={'reopened':True,'fileSHA256':sha(FILE),'packedImages':len(imgs),'originals':rows,
            'assetCount':len(rows),'E09Count':len(ROWS),'exportSHA256':{p.name:sha(p) for p in EXPORTS.glob('*.blender.glb') if not p.name.startswith('Liora')}}
    write(CHECKS/'assets.json',blends)
    print('LIBRARY',len(rows),'packed',len(imgs),'vertices',sum(r['vertices'] for r in rows),'triangles',sum(r['triangles'] for r in rows))
if __name__=='__main__':
    if 'build' in ARGS:build()
    elif 'audit' in ARGS:audit()
    else:raise ValueError('build | audit')
