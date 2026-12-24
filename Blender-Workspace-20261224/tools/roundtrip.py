"""Numerical, topology and texture checks on the actual exported R20 GLB."""
import pathlib,sys
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
from common import *

def deviation(a,b):
    a=np.asarray(a,dtype=float); b=np.asarray(b,dtype=float)
    assert a.shape==b.shape,(a.shape,b.shape)
    return float(np.abs(a-b).max())

def measure(a,b):
    A,B=a.d,b.d
    assert set(a.nodes)==set(b.nodes)
    an,bn=a.bones(),b.bones()
    assert sorted(an)==sorted(bn) and len(an)==len(set(an))==65
    err={}
    def peak(k,v):err[k]=max(err.get(k,0.),float(v))
    def parents(d):
        return {d['nodes'][i]['name']:n['name'] for n in d['nodes'] for i in n.get('children',[])}
    assert parents(A)==parents(B)
    for n in an:
        m,p=a.nodes[n],b.nodes[n]
        for key,default in (('translation',[0]*3),('rotation',[0,0,0,1]),('scale',[1]*3)):
            peak('bindTRS',deviation(m.get(key,default),p.get(key,default)))
        for k,v in m.get('extras',{}).items():peak('grip',deviation(v,p['extras'][k]))
    peak('inverseBindMatrices',deviation(a.read(A['skins'][0]['inverseBindMatrices']),b.read(B['skins'][0]['inverseBindMatrices'])[[bn.index(n) for n in an]]))
    x,y=a.prim('Liora')[0],b.prim('Liora')[0]
    assert np.array_equal(a.read(x['indices']),b.read(y['indices'])),'topology'
    def attr(k):return a.read(x['attributes'][k]),b.read(y['attributes'][k])
    for k in ['POSITION','TEXCOORD_0','COLOR_0','NORMAL']:
        left,right=attr(k)
        if k=='COLOR_0' and right.shape[1]==4:assert np.all(right[:,3]==1)
        peak(k,deviation(left,right[:,:left.shape[1]]))
    ja,jb=attr('JOINTS_0');wa,wb=attr('WEIGHTS_0')
    jb=np.array([an.index(n) for n in bn])[jb]
    for i in range(len(an)):
        lt=np.where(ja==i,wa,0).sum(axis=1)
        rt=np.where(jb==i,wb,0).sum(axis=1)
        peak('perJointWeight',deviation(lt,rt))
    assert a.image(0)==b.image(0),'different image bytes'
    for k in ['alphaMode','doubleSided','name']:assert A['materials'][0][k]==B['materials'][0][k]
    peak('alphaCutoff',abs(A['materials'][0]['alphaCutoff']-B['materials'][0]['alphaCutoff']))
    aa={c['name']:c for c in A['animations']};bb={c['name']:c for c in B['animations']}
    assert set(aa)==set(bb) and len(bb)==len(B['animations'])
    keys=tracks=0
    for name,c in aa.items():
        ca,cb=a.channels(c),b.channels(bb[name])
        assert set(ca)==set(cb),name
        for k,(ta,va,ia) in ca.items():
            tb,vb,ib=cb[k]
            assert ia==ib=='LINEAR'
            peak('timeSeconds',deviation(ta,tb))
            if k[1]=='rotation':
                va,vb=va.astype(np.float64),vb.astype(np.float64)
                va=va/np.linalg.norm(va,axis=1,keepdims=True)
                vb=vb/np.linalg.norm(vb,axis=1,keepdims=True)
                dot=np.abs((va*vb).sum(axis=1))
                peak('rotationRadians',np.max(2*np.arccos(np.clip(dot,0,1))))
            else:peak(k[1],deviation(va,vb))
            keys+=len(ta);tracks+=1
    return {'maxAbsoluteError':err,'sameHierarchy':True,'sameIndices':True,'sameAtlasBytes':True,'clips':len(bb),'tracks':tracks,'channelKeys':keys,'joints':len(bn)}

def preserve_vertex_data(target):
    # Use the actual artist data in the reopened blend. The ordinary exporter
    # currently clamps colors, changes split normals and culls tiny weights.
    # Only do this on the locked topology. Never guess a new vertex mapping.
    assert pathlib.Path(bpy.data.filepath).resolve().parent==BLENDS
    hero=bpy.data.objects['Liora'];mesh=hero.data
    b=GLB(target);a=GLB(PRIVATE/'liora.glb');d=b.d
    p=b.prim('Liora')[0];attrs=p['attributes'];nn=b.bones()
    indices=b.read(p['indices']).flatten()
    loops=np.empty(len(mesh.loops),np.int32);mesh.loops.foreach_get('vertex_index',loops)
    assert np.array_equal(indices,loops) and np.array_equal(indices,a.read(a.prim('Liora')[0]['indices']).flatten()),'changed topology'
    assert deviation(coords_game(verts(mesh)),b.read(attrs['POSITION']))<1e-6,'reordered vertices'
    n=len(mesh.vertices);color=np.empty((n,4),np.float32);norm=np.empty((n,3),np.float32)
    layer=mesh.color_attributes.active_color
    assert layer.domain=='POINT' and layer.data_type=='FLOAT_COLOR'
    layer.data.foreach_get('color',color.ravel())
    mesh.attributes['WS_GameNormal'].data.foreach_get('vector',norm.ravel())
    assert np.isfinite(color).all() and np.isfinite(norm).all() and np.allclose(color[:,3],1)
    weights=np.zeros((n,4),np.float32);joints=np.zeros((n,4),np.uint16)
    lookup={g.index:nn.index(g.name) for g in hero.vertex_groups}
    for v in mesh.vertices:
        groups=[g for g in v.groups if g.weight>0]
        assert 0<len(groups)<=4
        for i,g in enumerate(groups):
            joints[v.index,i]=lookup[g.group];weights[v.index,i]=g.weight
    assert np.max(np.abs(weights.sum(axis=1)-1))<1e-5
    data=bytearray(b.b)
    def put(k,rows,ct):
        data.extend(bytes((-len(data))%4));start=len(data)
        data.extend(np.ascontiguousarray(rows).tobytes())
        d['bufferViews'].append({'buffer':0,'byteOffset':start,'byteLength':len(data)-start,'target':34962})
        d['accessors'][attrs[k]]={'bufferView':len(d['bufferViews'])-1,'componentType':ct,'count':n,'type':'VEC'+str(rows.shape[1])}
    put('COLOR_0',color[:,:3],5126)
    put('NORMAL',coords_game(norm).astype('<f4'),5126)
    put('JOINTS_0',joints,5123);put('WEIGHTS_0',weights,5126)
    # Drop now-unused native views, preserve every other Blender-exported stream.
    used={acc['bufferView'] for acc in d['accessors']}|{i['bufferView'] for i in d['images']}
    packed_data=bytearray();views=[];mapping={}
    for old,v in enumerate(d['bufferViews']):
        if old not in used: continue
        mapping[old]=len(views)
        packed_data.extend(bytes((-len(packed_data))%4))
        pos=v.get('byteOffset',0)
        views.append({**v,'byteOffset':len(packed_data)})
        packed_data.extend(data[pos:pos+v['byteLength']])
    for acc in d['accessors']+d['images']:acc['bufferView']=mapping[acc['bufferView']]
    d['bufferViews']=views
    d['buffers']=[{'byteLength':len(packed_data)}]
    packed_data.extend(bytes((-len(packed_data))%4))
    js=json.dumps(d,separators=(',',':'),ensure_ascii=False).encode()
    js+=b' '*((-len(js))%4)
    output=EXPORTS/'Liora_R20.game-candidate.glb'
    output.write_bytes(struct.pack('<4s4I',b'glTF',2,28+len(js)+len(packed_data),len(js),0x4e4f534a)+js+struct.pack('<II',len(packed_data),0x004e4942)+packed_data)
    return output

def check():
    source=PRIVATE/'liora.glb';target=EXPORTS/'Liora_R20.blender.glb'
    native=measure(GLB(source),GLB(target))
    native['exportSHA256']=sha(target)
    write(CHECKS/'native-deltas.json',native)
    target=preserve_vertex_data(target)
    report=measure(GLB(source),GLB(target))
    print(json.dumps(report,indent=2),flush=True)
    limits={'timeSeconds':1e-5,'translation':1e-5,'scale':1e-5,'rotationRadians':2e-4,'bindTRS':1e-5,'inverseBindMatrices':1e-5,'grip':1e-6,
            'perJointWeight':1e-5,'POSITION':1e-5,'NORMAL':.015,'TEXCOORD_0':1e-6,'COLOR_0':2e-5,'alphaCutoff':1e-6}
    bad={k:v for k,v in report['maxAbsoluteError'].items() if v>limits[k]}
    report.update(sourceSHA256=sha(source),exportSHA256=sha(target),tolerances=limits,exceeded=bad)
    write(CHECKS/'roundtrip.json',report)
    assert not bad,bad
    init('Round trip • validation')
    oo=import_file(target)
    assert len(packed())==1
    assert len(bpy.data.actions)==28 and len(next(o for o in oo if o.type=='ARMATURE').data.bones)==65
    assert len(bpy.data.objects['Liora'].data.polygons)==169202
    report['reimported']=True
    write(CHECKS/'roundtrip.json',report)
if __name__=='__main__':check()
