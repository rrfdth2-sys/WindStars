"""Read exact vertex, face and instance ranges. Keep one native-space mesh per material variant."""
from common import *
import artpack as ap
from paint import Paint
from collections import Counter

LIMIT=48
LIB='02_Forge_E09.blend'
AXIS=np.asarray(C,dtype=float)
def array(p,h):
    dtype=np.dtype('<'+ap.FORMAT[h['kind']])
    data=np.frombuffer(p.binary,dtype,offset=h['offset'],count=h['components']*h['count']).reshape(h['count'],h['components'])
    if h['normalized'] and dtype.kind in 'ui':data=np.maximum(data.astype('f')/np.iinfo(dtype).max,-1)
    return data
def batch(p,r):
    a=np.array(r['matrix'],dtype='d').reshape(4,4).T
    if 'transforms' in r:
        b=array(p,r['transforms']).reshape(-1,4,4).transpose(0,2,1)
        a=a@b
    a=a.reshape(-1,4,4)
    assert len(a)==r['count'] and np.isfinite(a).all()
    return AXIS@a@AXIS.T

def bvec(a):
    return np.ascontiguousarray(a[:,[0,2,1]]*[1,-1,1],dtype='f')
def native_data(p,geo):
    attributes=geo['attributes'];n=attributes['position']['count']
    if geo.get('index'):idx=array(p,geo['index']).flatten()
    else:idx=np.arange(n,dtype='i')
    start,length=geo['range']
    if length is not None:idx=idx[start:start+length]
    else:idx=idx[start:]
    assert len(idx)%3==0 and len(idx) and idx.max()<n and idx.min()>=0
    idx=idx.reshape(-1,3)
    # Repeated-index triangles have no interior and are invalid Blender faces.
    valid=(idx[:,0]!=idx[:,1])&(idx[:,0]!=idx[:,2])&(idx[:,1]!=idx[:,2])
    dropped=int(len(idx)-valid.sum())
    if dropped:idx=idx[valid]
    if not len(idx):
        # The native cliff-tufts updater returns early beyond 67 m. Before it
        # runs the buffer is entirely zero, with full positions already built.
        # Replay only its near, q > 0 branch (18 consecutive indices per root).
        script=ROOT.parent/'source/src/world/cliff-tufts.ts'
        assert sha(script)=='e4d82226dca797afaac9caec3b044502725a2dab9300b0d5debdcf429b51c887'
        assert n==1476 and dropped==492 and set(attributes)=={'position','tint','sway'}
        assert not np.any(array(p,geo['index']))
        idx=np.arange(n,dtype='i').reshape(n//18,18).reshape(-1,3)
        dropped=0
    ids,rev=np.unique(idx.flatten(),return_inverse=True)
    data={k:array(p,h)[ids] for k,h in attributes.items()}
    assert all(np.isfinite(x).all() for x in data.values())
    return data,np.ascontiguousarray(rev,dtype='i').reshape(-1),dropped,n-len(ids)

def point_attr(mesh,name,style,prop,values):
    a=mesh.attributes.new(name,style,'POINT')
    a.data.foreach_set(prop,np.ascontiguousarray(values,dtype='i' if style=='INT' else 'f').ravel())

def make_mesh(name,p,geo,src,mat):
    data,ii,dropped,discarded=native_data(p,geo)
    xyz=bvec(data['position']);n=len(xyz)
    mesh=bpy.data.meshes.new(name)
    mesh.vertices.add(n);mesh.vertices.foreach_set('co',xyz.flatten())
    mesh.loops.add(len(ii));mesh.loops.foreach_set('vertex_index',ii)
    mesh.polygons.add(len(ii)//3)
    mesh.polygons.foreach_set('loop_start',np.arange(0,len(ii),3,dtype='i'))
    mesh.update(calc_edges=True)
    mesh.materials.append(mat)
    mesh['ws_droppedRepeatedIndex']=dropped
    mesh['ws_unusedVertices']=discarded
    if geo['index'] and not np.any(array(p,geo['index'])):
        mesh['ws_replay']='cliff-tufts.ts | near q>0, initial invisible index buffer empty'
        mesh['ws_sourceVisible']=False
    for attr in ('uv','uv1'):
        if attr not in data:continue
        # Original Three map.flipY=false means top-left glTF texture coordinates.
        uv=data[attr][ii].copy()
        tex=src.get('map') or src.get('normalMap') or {}
        if not tex.get('flipY',True):uv[:,1]=1-uv[:,1]
        layer=mesh.uv_layers.new(name='UVMap' if attr=='uv' else 'UVMap.001')
        layer.uv.foreach_set('vector',np.ascontiguousarray(uv,dtype='f').flatten())
    for prop in ('color','tint'):
        if prop in data:
            raw=data[prop]
            if raw.shape[1]==3:raw=np.column_stack((raw,np.ones(n,dtype='f')))
            point_attr(mesh,prop,'FLOAT_COLOR','color',raw)
    if 'sway' in data:point_attr(mesh,'sway','FLOAT','value',data['sway'])
    if 'normal' in data:
        normals=bvec(data['normal'])
        lens=np.linalg.norm(normals,axis=1)
        mask=lens>1e-10
        normals[mask]/=lens[mask,None]
        mesh.polygons.foreach_set('use_smooth',np.ones(len(ii)//3,dtype=bool))
        mesh.normals_split_custom_set_from_vertices(normals.tolist())
    mesh.update()
    return mesh

def identifier(row):
    return row.get('library') or (row['label'].split('/')[-1] if row['label'] else row['phase'])

def library_meshes(names):
    if not names:return {}
    path=BLENDS/LIB
    assert sha(path)==read(CHECKS/'assets.json')['fileSHA256'],'Library changed. Review new asset bounds and refresh check before use.'
    with bpy.data.libraries.load(str(path),link=True,relative=False) as (src,dst):
        wanted=['WS • '+name for name in sorted(names)]
        assert set(wanted)<=set(src.meshes)
        dst.meshes=wanted
    entries=dict(zip(sorted(names),dst.meshes))
    assert all(o and o.library for o in entries.values())
    return entries

class Meshes:
    def __init__(self,p,rows):
        self.p=p;self.paint=Paint(p);self.memo={};self.raw={}
        self.lib=library_meshes({r['library'] for r in rows if r.get('library')})
    def get(self,r):
        if r.get('library'):return self.lib[r['library']]
        gi,mi=r['geometry'],r['materials'][0];assert len(r['materials'])==1
        geo=self.p.geometries[gi]
        if gi not in self.raw:
            h=hashlib.sha256()
            for k,a in [*sorted(geo['attributes'].items()),('index',geo.get('index'))]:
                if a:
                    h.update(str((k,a['kind'],a['normalized'],a['components'],a['count'])).encode())
                    h.update(self.p.binary[a['offset']:a['offset']+a['bytes']])
            h.update(str(geo['range']).encode())
            self.raw[gi]=h.hexdigest()
        mode='' if 'tints' not in r else ('points' if r['count']>LIMIT else 'object')
        key=(self.raw[gi],mi,mode)
        if key not in self.memo:
            mat=self.paint.get(mi,geo['attributes'],mode)
            mesh=make_mesh('G%05d • '%gi+identifier(r),self.p,geo,self.p.materials[mi],mat)
            mesh['ws_geometrySHA256']=self.raw[gi]
            mesh['ws_geometry']=gi
            self.memo[key]=mesh
        return self.memo[key]

def instances(collection,name,source,mats,tints):
    # Disconnected data object is retained through Object Info. It is also
    # visible under the dedicated prototype collection in the part file.
    mesh=bpy.data.meshes.new('Points • '+name)
    n=len(mats)
    mesh.vertices.add(n)
    mesh.vertices.foreach_set('co',np.ascontiguousarray(mats[:,:3,3],dtype='f').flatten())
    rotations=np.empty((n,3),dtype='f');scales=np.empty_like(rotations)
    for i,m in enumerate(mats):
        matrix=Matrix(m.tolist())
        loc,q,s=matrix.decompose()
        rotations[i]=q.to_euler('XYZ');scales[i]=s
    point_attr(mesh,'ws_slot','INT','value',np.arange(n))
    point_attr(mesh,'ws_rotation','FLOAT_VECTOR','vector',rotations)
    point_attr(mesh,'ws_scale','FLOAT_VECTOR','vector',scales)
    if tints is not None:point_attr(mesh,'ws_tint','FLOAT_COLOR','color',np.column_stack((tints,np.ones(n))))
    mesh.update()
    o=bpy.data.objects.new(name,mesh);collection.objects.link(o)
    modifier=o.modifiers.new('WS • 原始实例','NODES')
    t=bpy.data.node_groups.new('WS • '+name,'GeometryNodeTree')
    t.interface.new_socket(name='Geometry',in_out='INPUT',socket_type='NodeSocketGeometry')
    t.interface.new_socket(name='Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry')
    modifier.node_group=t
    ng=t.nodes.new('NodeGroupInput');ng.location=(-640,320)
    out=t.nodes.new('NodeGroupOutput');out.location=(325,250)
    info=t.nodes.new('GeometryNodeObjectInfo');info.location=(-640,150)
    info.transform_space='ORIGINAL'
    info.inputs['Object'].default_value=source
    info.inputs['As Instance'].default_value=True
    inst=t.nodes.new('GeometryNodeInstanceOnPoints');inst.location=(50,250)
    t.links.new(ng.outputs['Geometry'],inst.inputs['Points'])
    t.links.new(info.outputs['Geometry'],inst.inputs['Instance'])
    for k,y,key in [('ws_rotation',-120,'Rotation'),('ws_scale',-310,'Scale')]:
        att=t.nodes.new('GeometryNodeInputNamedAttribute')
        att.data_type='FLOAT_VECTOR';att.location=(-640,y)
        att.inputs['Name'].default_value=k
        socket=att.outputs['Attribute']
        if key=='Rotation':
            convert=t.nodes.new('FunctionNodeEulerToRotation');convert.location=(-300,y)
            t.links.new(socket,convert.inputs[0]);socket=convert.outputs[0]
        t.links.new(socket,inst.inputs[key])
    t.links.new(inst.outputs['Instances'],out.inputs['Geometry'])
    return o
