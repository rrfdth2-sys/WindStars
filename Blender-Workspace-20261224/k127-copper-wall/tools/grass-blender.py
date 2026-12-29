"""Run inside Blender with --disable-autoexec. Use real mesh edits and a fresh glTF import."""
import bpy
import bmesh
import hashlib
import json
import math
import os
from pathlib import Path
import struct
import sys
from mathutils import Matrix,Vector

ROOT=Path(os.environ['WS_GRASS']).resolve()
RAW=ROOT/'original'/'Grass_Common_Short.gltf'
EDITOR=ROOT/'WindStars-Grass-Edit.blend'
NAME='Grass_Windswept_01'
GLB=ROOT/(NAME+'.glb')
META=ROOT/'edit.json'
TIP_IDS=(5,6,95,96,103,146)

def sha(data):
    return hashlib.sha256(data).hexdigest()

def read(p):
    return json.loads(p.read_bytes())

def dump(p,v):
    with p.open('x',encoding='utf8') as fp:
        json.dump(v,fp,ensure_ascii=False,indent=2)
        fp.write('\n')

def clean():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system='METRIC'
    bpy.context.scene.unit_settings.scale_length=1
    bpy.context.preferences.filepaths.save_version=0

def import_single(p):
    assert p.is_file() and not p.is_symlink()
    assert 'FINISHED' in bpy.ops.import_scene.gltf(filepath=str(p),merge_vertices=False,import_pack_images=True)
    obj,=[o for o in bpy.context.scene.objects if o.type=='MESH']
    assert obj.data.is_editable and len(obj.data.polygons)==155
    assert obj.matrix_world==Matrix.Identity(4) and not obj.parent
    assert len(obj.data.uv_layers)==1 and len(obj.data.color_attributes)==1
    return obj

def packed(obj):
    assert len(obj.data.materials)==1
    material=obj.data.materials[0]
    im,=[n.image for n in material.node_tree.nodes if n.type=='TEX_IMAGE']
    assert tuple(im.size)==(512,512) and im.packed_file
    return sha(im.packed_file.data)

def coordinates(obj):
    return [tuple(v.co) for v in obj.data.vertices]

def stable(data):
    return sha(json.dumps(data,sort_keys=True,separators=(',',':')).encode())

def signature(obj):
    mesh=obj.data
    uv=mesh.uv_layers.active
    color=mesh.color_attributes[0]
    def small(v):
        return [int(round(c*1e5)) for c in v]
    # Canonical triangle corners remain comparable across vertex reorder and UV splits.
    tris=[]
    for face in mesh.polygons:
        assert len(face.vertices)==3
        corners=[]
        for i in face.loop_indices:
            j=mesh.loops[i].vertex_index
            corners.append(small(mesh.vertices[j].co)+small(uv.data[i].uv))
        tris.append(min(corners[i:]+corners[:i] for i in range(3)))
    return stable(sorted(tris))

def attribs(obj):
    mesh=obj.data
    color=mesh.color_attributes[0]
    return dict(texture=packed(obj),uv=stable([tuple(l.uv) for l in mesh.uv_layers[0].data]),
        colors=stable([tuple(v.color) for v in color.data]),faces=stable([list(f.vertices) for f in mesh.polygons]))

def original():
    doc=read(RAW)
    primitive=doc['meshes'][0]['primitives'][0]
    acc=doc['accessors'][primitive['attributes']['POSITION']]
    bv=doc['bufferViews'][acc['bufferView']]
    pos=bv.get('byteOffset',0)+acc.get('byteOffset',0)
    data=RAW.with_suffix('.bin').read_bytes()
    assert acc['count']==153 and acc['componentType']==5126
    return [(x,-z,y) for x,y,z in struct.iter_unpack('<fff',data[pos:pos+12*acc['count']])]

def edit():
    assert not any(p.exists() for p in [META,GLB,EDITOR])
    clean()
    obj=import_single(RAW)
    mesh=obj.data
    p0=coordinates(obj)
    same=attribs(obj)
    assert same['texture']==read(ROOT/'source.json')['sourceFiles']['Grass.png']
    canonical=original()
    assert sorted(p0)==sorted(canonical)
    assert len(set(canonical[i] for i in TIP_IDS))==6
    tips=[i for i,v in enumerate(p0) if v in [canonical[t] for t in TIP_IDS]]
    assert len(tips)==6
    ref=signature(obj)
    facenorm=[p.normal.copy() for p in mesh.polygons]
    obj.name=NAME
    mesh.name='Grass • 风梢 / 网格'
    bpy.context.view_layer.objects.active=obj
    obj.select_set(True)
    # Optional artist pass. Append just one mesh data-block from a saved working
    # copy. Reuse the verified source material, topology, per-corner attributes and
    # immutable base. No scripts, scenes, animations or background actions are run.
    author_file=os.environ.get('WS_GRASS_EDIT')
    saved=None
    if author_file:
        path=Path(author_file)
        assert path.is_absolute() and path.is_file() and not path.is_symlink()
        assert path.suffix=='.blend' and path.stat().st_size<=8*1024*1024 and path!=EDITOR
        importHash=sha(path.read_bytes())
        with bpy.data.libraries.load(str(path),link=False) as (lib,selected):
            assert lib.meshes==[mesh.name]
            selected.meshes=lib.meshes
        artist,=selected.meshes
        assert not artist.shape_keys and not artist.library
        assert [tuple(v.vertices) for v in artist.polygons]==[tuple(v.vertices) for v in mesh.polygons]
        assert len(artist.uv_layers)==1 and len(artist.color_attributes)==1
        assert stable([tuple(l.uv) for l in artist.uv_layers[0].data])==same['uv']
        assert stable([tuple(v.color) for v in artist.color_attributes[0].data])==same['colors']
        saved=[tuple(v.co) for v in artist.vertices]
        assert len(saved)==len(p0) and all(math.isfinite(x) for p in saved for x in p)
        bpy.data.meshes.remove(artist)
        assert sha(path.read_bytes())==importHash
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_mode(type='VERT')
    bpy.ops.mesh.select_all(action='DESELECT')
    bm=bmesh.from_edit_mesh(mesh)
    bm.verts.ensure_lookup_table()
    if saved:
        for v,w in zip(bm.verts,saved,strict=True):
            v.co=w
        bmesh.update_edit_mesh(mesh,loop_triangles=True,destructive=False)
    else:
        # Explicit control profile in authored metres. The lower stalks remain untouched.
        handles=[(.36,(0,0,0)),(.72,(.029,.008,-.002)),(1.02,(.085,.028,-.012)),(1.32,(.180,.047,-.039))]
        for vertex in bm.verts:
            z=vertex.co.z
            if z<=handles[0][0]:
                continue
            for (bottom,a),(top,b) in zip(handles,handles[1:]):
                if z<=top:
                    offset=Vector(a).lerp(Vector(b),(z-bottom)/(top-bottom))
                    bmesh.ops.translate(bm,verts=[vertex],vec=offset)
                    break
            else:
                raise AssertionError('Unreviewed stalk profile')
        for j in tips:
            bm.verts[j].select_set(True)
        bmesh.update_edit_mesh(mesh,loop_triangles=True,destructive=False)
        # Separate direct edit on the six selected tips, not an object transform or modifier.
        assert 'FINISHED' in bpy.ops.transform.translate(value=(0,.007,-.001),orient_type='GLOBAL',
            use_proportional_edit=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    mesh.update()
    assert not obj.modifiers and obj.matrix_world==Matrix.Identity(4)
    assert same==attribs(obj)
    p1=coordinates(obj)
    assert len(p0)==len(p1)
    delta=[math.dist(v,w) for v,w in zip(p0,p1)]
    assert all(d==0 for d,v in zip(delta,p0) if v[2]<=.36)
    assert 0.0001<max(delta)<=.30
    if saved:
        assert p1==saved
    else:
        assert all((d==0)==(v[2]<=.36) for d,v in zip(delta,p0))
        assert all(delta[j]>.08 for j in tips)
    min_dot=min(a.dot(b.normal) for a,b in zip(facenorm,mesh.polygons) if a.length>.5)
    assert min_dot>.90, min_dot
    assert signature(obj)!=ref
    group=obj.vertex_groups.new(name='风梢 · 六个手选控制点')
    group.add(tips,1.0,'REPLACE')
    group=obj.vertex_groups.new(name='根部 · 原位保留')
    group.add([i for i,d in enumerate(delta) if d==0],1,'REPLACE')
    obj['ws_parent_asset']='Grass_Common_Short'
    obj['ws_review_only']=True
    obj['ws_collision']=False
    obj['ws_edit']='Saved artist mesh | position data' if saved else 'Blender Edit Mode | wind profile + six selected tip vertices'
    obj['ws_licence']='CC0-1.0 • Quaternius original • WindStars review adaptation'
    obj.asset_mark()
    obj.asset_data.description='单株局部网格编辑稿。E10-B 技术候选，非游戏准入。'
    sc=bpy.context.scene
    sc.name='01　草尖局部编辑'
    sc['ws_metric']='1 m | glTF XYZ -> Blender X -Z Y'
    bpy.data.texts.new('许可 • Quaternius').write((ROOT/'original'/'License_Standard.txt').read_text())
    bpy.data.texts.new('说明 • 先另存').write('两组顶点分别标识改动最高的六个草尖和固定根部。\n原 CC0 贴图已打包。游戏不会自动加载本稿。修改后需要重新登记与审核。\n')
    focus(obj)
    bpy.ops.wm.save_as_mainfile(filepath=str(EDITOR),compress=True)
    assert 'FINISHED' in bpy.ops.export_scene.gltf(filepath=str(GLB),export_format='GLB',
        use_selection=True,export_yup=True,export_animations=False,export_skins=False,
        export_cameras=False,export_lights=False,export_extras=False,export_image_format='AUTO',
        export_attributes=False,export_materials='EXPORT',export_texcoords=True,export_normals=True)
    proof=dict(blender=bpy.app.version_string,vertexCount=len(p1),moved=sum(d!=0 for d in delta),
        fixed=sum(d==0 for d in delta),manualTipSelection=len(tips),maxShiftM=max(delta),
        minNormalDot=min_dot,rootToleranceM=0,objectTransformUnchanged=True,triangles=155,before=ref,after=signature(obj),
        sourceSHA256=sha(RAW.read_bytes()),originalAttributes=same,rawExport=sha(GLB.read_bytes()),
        editBlend=sha(EDITOR.read_bytes()),stageOnly=True)
    if saved:
        proof['savedMeshInputSHA256']=importHash
        proof['manualTipSelection']=None
    dump(META,proof)
    print('EDIT PASS',proof['moved'],proof['fixed'],proof['maxShiftM'],proof['rawExport'])

def focus(obj):
    for screen in bpy.data.screens:
        for section in screen.areas:
            if section.type!='VIEW_3D':
                continue
            space=section.spaces.active
            space.shading.type='SOLID'
            space.shading.color_type='TEXTURE'
            space.overlay.show_floor=False
            space.region_3d.view_location=Vector((0,0,.61))
            space.region_3d.view_distance=2.35
            space.region_3d.view_perspective='ORTHO'
            space.region_3d.view_rotation=Vector((-.35,1,-.24)).to_track_quat('-Z','Y')

def reopen():
    data=read(META)
    assert Path(bpy.data.filepath)==EDITOR and sha(EDITOR.read_bytes())==data['editBlend']
    obj=bpy.data.objects[NAME]
    assert obj['ws_review_only'] and not obj['ws_collision'] and obj.data.is_editable
    assert attribs(obj)==data['originalAttributes'] and signature(obj)==data['after']
    assert len(obj.vertex_groups)==2 and not bpy.data.libraries
    clean()
    exported=import_single(GLB)
    assert sha(GLB.read_bytes())==data['rawExport']
    assert packed(exported)==data['originalAttributes']['texture']
    assert signature(exported)==data['after']
    dump(ROOT/'reopen.json',dict(editBlend=data['editBlend'],rawExport=data['rawExport'],
        meshAndUV=data['after'],texture=packed(exported),reopened=True,glbReimported=True,triangles=155))
    print('EDIT REOPEN PASS',signature(exported))

if __name__=='__main__':
    phase=sys.argv[sys.argv.index('--')+1]
    {'edit':edit,'reopen':reopen}[phase]()
