"""Blender 5.3 headless toolbox. All outputs stay in this workspace."""
from pathlib import Path
import sys, os, json, hashlib, math, struct
import bpy
import numpy as np
from mathutils import Vector, Matrix, Quaternion

ROOT = Path(__file__).resolve().parents[1]
BLENDS, PRIVATE, EXPORTS = ROOT/'blends', ROOT/'private', ROOT/'exports'
CHECKS = ROOT/'checks'
ARGS = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
C = Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
CI = C.inverted()

def read(p):
    return json.loads(Path(p).read_text(encoding='utf-8'))

def write(p,data):
    p=Path(p).resolve()
    assert ROOT in p.parents
    p.write_text(json.dumps(data,ensure_ascii=False,allow_nan=False,indent=2)+'\n',encoding='utf-8')

def sha(p):
    with open(p,'rb') as f: return hashlib.file_digest(f,'sha256').hexdigest()

def init(title):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    s=bpy.context.scene
    s.name=title
    s.unit_settings.system='METRIC'
    s.unit_settings.scale_length=1.0
    s.unit_settings.length_unit='METERS'
    s.render.threads_mode='FIXED'
    s.render.threads=1
    s.render.fps=100
    s.render.fps_base=1.0
    s.view_settings.view_transform='Standard'
    s['WindStars.axis']='game (X,Y,Z) -> Blender (X,-Z,Y) | 1 unit = 1 m'
    s['WindStars.scope']='Offline authoring only | no map activation'
    for screen in bpy.data.screens:
        for a in screen.areas:
            if a.type=='VIEW_3D':
                v=a.spaces.active
                v.clip_start=.01
                v.clip_end=4000
                v.shading.color_type='MATERIAL'
                v.overlay.show_relationship_lines=False
                v.overlay.show_extras=False
    return s

def newcol(name,parent=None):
    c=bpy.data.collections.new(name)
    (parent or bpy.context.scene.collection).children.link(c)
    return c

def move(obj,c):
    for old in list(obj.users_collection): old.objects.unlink(obj)
    c.objects.link(obj)

def note(name,body):
    t=bpy.data.texts.new(name)
    t.write(body)
    t.use_fake_user=True
    return t

def import_file(p):
    before=set(bpy.context.scene.objects)
    result=bpy.ops.import_scene.gltf(filepath=str(p),bone_heuristic='BLENDER',disable_bone_shape=True,
        merge_vertices=False,import_pack_images=True,import_shading='NORMALS',import_scene_as_collection=False,import_scene_extras=True)
    assert result=={'FINISHED'},(p,result)
    return [o for o in bpy.context.scene.objects if o not in before]

def select(objects,active=None):
    for o in bpy.context.selected_objects:o.select_set(False)
    for o in objects:o.select_set(True)
    bpy.context.view_layer.objects.active=active or objects[0]

def export_file(p,objects,animation=False,extras=False):
    assert ROOT in Path(p).resolve().parents
    select(objects)
    result=bpy.ops.export_scene.gltf(filepath=str(p),export_format='GLB',check_existing=False,
        use_selection=True,export_yup=True,export_apply=False,export_texcoords=True,export_normals=True,
        export_animations=animation,export_skins=animation,export_cameras=False,export_lights=False,
        export_extras=extras,export_leaf_bone=False,export_def_bones=False,export_current_frame=False,
        export_force_sampling=False,export_animation_mode='ACTIONS',export_anim_single_armature=True,
        export_armature_object_remove=True,export_rest_position_armature=True,
        export_optimize_animation_size=False,export_influence_nb=4,export_image_format='AUTO',
        export_vertex_color='MATERIAL',export_all_vertex_colors=True,export_materials='EXPORT')
    assert result=={'FINISHED'}

def save(p,replace=False):
    p=Path(p).resolve()
    assert ROOT in p.parents
    if p.exists() and not replace: raise FileExistsError('Retaining existing artist file: '+p.name)
    bpy.context.preferences.filepaths.save_version=0
    bpy.context.view_layer.update()
    assert bpy.ops.wm.save_as_mainfile(filepath=str(p),compress=True,relative_remap=True,check_existing=False)=={'FINISHED'}
    print('SAVED',p.name,p.stat().st_size,flush=True)

def packed():
    result=[]
    for image in bpy.data.images:
        if image.type!='IMAGE' or image.source not in ('FILE','TILED'):continue
        assert image.packed_file and min(image.size)>0,image.name
        result.append({'image':image.name,'size':list(image.size),'bytes':image.packed_file.size})
    return result

def camera(collection,name,eye,target,ortho=4.7):
    data=bpy.data.cameras.new(name)
    data.type='ORTHO'
    data.ortho_scale=ortho
    data.clip_start=.01
    data.clip_end=3000
    data.display_size=.17
    o=bpy.data.objects.new(name,data)
    collection.objects.link(o)
    o.location=eye
    o.rotation_euler=(Vector(target)-Vector(eye)).to_track_quat('-Z','Y').to_euler()
    return o

def view(target,distance,eye=(4,-6,3),ortho=False,material=True):
    q=(-Vector(eye)).to_track_quat('-Z','Y')
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type!='VIEW_3D': continue
            sp=area.spaces.active
            sp.region_3d.view_location=Vector(target)
            sp.region_3d.view_distance=distance
            sp.region_3d.view_rotation=q
            sp.region_3d.view_perspective='ORTHO' if ortho else 'PERSP'
            if material:sp.shading.color_type='MATERIAL'

def aabb(points):
    a=np.asarray(points,dtype=np.float64).reshape(-1,3)
    assert len(a) and np.isfinite(a).all()
    return [a.min(0).tolist(),a.max(0).tolist()]

def verts(m):
    out=np.empty(len(m.vertices)*3,dtype=np.float32)
    m.vertices.foreach_get('co',out)
    return out.reshape(-1,3)

def coords_game(b):
    a=np.asarray(b)
    return a[..., [0,2,1]]*np.array([1,1,-1])

def dimensions(b):
    return (np.array(b[1])-b[0]).tolist()

class GLB:
    def __init__(self,p):
        self.p=p
        raw=Path(p).read_bytes()
        assert raw[:4]==b'glTF' and struct.unpack_from('<I',raw,8)[0]==len(raw)
        end=20+struct.unpack_from('<I',raw,12)[0]
        self.d=json.loads(raw[20:end])
        self.b=memoryview(raw)[end+8:]
        self.nodes={n.get('name'):n for n in self.d['nodes']}
    def read(self,i):
        a=self.d['accessors'][i]
        v=self.d['bufferViews'][a['bufferView']]
        assert v['buffer']==0 and 'sparse' not in a
        dtype=np.dtype({5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']])
        dim={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
        stride=v.get('byteStride',dim*dtype.itemsize)
        arr=np.ndarray((a['count'],dim),dtype=dtype,buffer=self.b,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(stride,dtype.itemsize))
        if a.get('normalized'):arr=np.maximum(arr.astype(float)/np.iinfo(dtype).max,-1)
        assert np.isfinite(arr).all()
        return arr
    def image(self,index):
        v=self.d['bufferViews'][self.d['images'][index]['bufferView']]
        off=v.get('byteOffset',0)
        return self.b[off:off+v['byteLength']]
    def bones(self):
        return [self.d['nodes'][i]['name'] for i in self.d['skins'][0]['joints']]
    def channels(self,clip):
        out={}
        for c in clip['channels']:
            t=c['target'];sampler=clip['samplers'][c['sampler']]
            k=(self.d['nodes'][t['node']]['name'],t['path'])
            assert k not in out
            out[k]=(self.read(sampler['input']).flatten(),self.read(sampler['output']),sampler.get('interpolation','LINEAR'))
        return out
    def prim(self,name):
        return self.d['meshes'][self.nodes[name]['mesh']]['primitives']
