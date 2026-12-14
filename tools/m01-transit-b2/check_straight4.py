"""Independently reproduce and test the one B2 4m straight candidate only."""
import argparse, hashlib, json, math, struct
from pathlib import Path
class Out:
    def __init__(self): self.parent = self
    def mkdir(self, **kw): pass
    def with_suffix(self, suffix): return Out()
    def write_text(self, text, **kw): self.data = text
    def write_bytes(self, data): self.data = data
    name = "output"
def sha(b): return hashlib.sha256(b).hexdigest()
cmd=argparse.ArgumentParser()
cmd.add_argument('original',type=Path)
cmd.add_argument('patch_fragment',type=Path)
cmd.add_argument('--collision-out',type=Path)
args=cmd.parse_args()
src=(args.original/'scripts/generate_transit_assets.py').read_bytes()
cfg=(args.original/'config/transit_params.json').read_bytes()
assert sha(src)=='6837ca039c0b7c625730a95403cb0a0cc1c31ff7afe2ff2b01d2bb02d13004de'
assert sha(cfg)=='58f3ba6ddd1446567a6bf85f2d404d9ff8353f5dc422c9f434aca5bf0419c960'
fragment=args.patch_fragment.read_bytes()
assert sha(fragment)=='f0147ea3680acff106781eecc9e87433891ef9d75fefc7f03d9a963701b0d9ef'
needle=b'    col_nodes = [{"name": "track_collision", "translation": [0, 0, 0], "mesh": col}]\n'
assert needle in src
def build(script, length, opt=False):
    ns={'__name__':'b2_review_no_main'}
    exec(compile(script,'original_author_generator','exec'),ns)
    nodes, col, _, _ = ns['build_straight_track'](length,json.loads(cfg),**({'lab_split_collision':True} if opt else {}))
    def output(n, name):
        glb=Out()
        ns['export_glb_and_obj'](glb,Out(),n,extras={'asset_id':name})
        return glb.data
    name=f'rail_straight_{length}m'
    return output(nodes,name),output(col,name+'_col')

original=build(src,4)
stored=((args.original/'assets/glb/track/rail_straight_4m.glb').read_bytes(),
        (args.original/'assets/glb/collision/rail_straight_4m_col.glb').read_bytes())
assert original==stored, 'original regeneration differs'
signature=b'def build_straight_track(length_m, params, support_mode="ground"):'
assert src.count(signature)==1
updated=src.replace(signature,signature[:-2]+b', *, lab_split_collision=False):',1).replace(needle,fragment,1)
visual,col=build(updated,4,True)
assert build(updated,4)==original, 'default 4m must not affect downstream brake/station consumers'
assert visual==stored[0]
assert build(src,2)==build(updated,2) and build(src,8)==build(updated,8)

def tris(b):
    assert struct.unpack_from('<4sII',b)==(b'glTF',2,len(b))
    n,t=struct.unpack_from('<I4s',b,12);assert t==b'JSON'
    j=json.loads(b[20:20+n]); nbin, typ = struct.unpack_from('<I4s',b,20+n)
    assert typ==b'BIN\0'
    buf=b[28+n:28+n+nbin]
    def access(index):
        a=j['accessors'][index];v=j['bufferViews'][a['bufferView']]
        fmt={5123:'H',5125:'I',5126:'f'}[a['componentType']]*{'SCALAR':1,'VEC3':3}[a['type']]
        pos=v.get('byteOffset',0)+a.get('byteOffset',0)
        step=v.get('byteStride',struct.calcsize('<'+fmt))
        return [struct.unpack_from('<'+fmt,buf,pos+step*i) for i in range(a['count'])]
    out={}
    for node in j['nodes']:
        if 'mesh' not in node:continue
        assert node.get('translation',[0,0,0])==[0,0,0] and not {'rotation','scale','matrix'}.intersection(node)
        rows=[]
        for p in j['meshes'][node['mesh']]['primitives']:
            assert p.get('mode',4)==4
            pts=access(p['attributes']['POSITION'])
            ix=[i for i, in access(p['indices'])]
            assert len(ix)%3==0
            rows.extend([tuple(pts[i] for i in ix[k:k+3]) for k in range(0,len(ix),3)])
        out[node['name']]=rows
    return out
def cast(mesh,x,z):
    y=[]
    for (a,b,c),(d,e,f),(g,h,i) in mesh:
        k=(f-i)*(a-g)+(g-d)*(c-i)
        if abs(k)<1e-11:continue
        w=((f-i)*(x-g)+(g-d)*(z-i))/k
        u=((i-c)*(x-g)+(a-g)*(z-i))/k
        v=1-w-u
        if min(w,u,v)>=-1e-8:y.append(w*b+u*e+v*h)
    return max(y,default=None)
def near(got, expected):
    assert got is not None and abs(got-expected)<1e-6, (got,expected)
cur=tris(col); old=tris(original[1]); vis=tris(visual)
assert {k:len(v) for k,v in cur.items()}=={'foundation_ballast':12,'support_sleepers':96,'rail_running_left':12,'rail_running_right':12}
raw=[t for rows in cur.values() for t in rows]
oldraw=[t for rows in old.values() for t in rows]
for z in [.01,.13,.25,.34,.50,2.25,3.99]:
    for x, role in [(-.53,'rail_running_left'),(.53,'rail_running_right')]:
        near(cast(cur[role],x,z),.18)
        assert cast(cur[role],0,z) is None
    near(cast(oldraw,0,z),.18)
    near(cast(raw,0,z),.12 if z in [.25,2.25] else .06)
    near(cast(raw,.49,z),.12 if z in [.25,2.25] else .06)
    near(cast(raw,-.49,z),.12 if z in [.25,2.25] else .06)
# Physical-role negative: deliberately remove right running head without changing others.
assert max(y for m in [cur['foundation_ballast'],cur['support_sleepers']] if (y:=cast(m,.53,.25)) is not None)<.18
for z in [.25,.75,1.25,1.75,2.25,2.75,3.25,3.75]:
    near(cast(cur['foundation_ballast'],.53,z),.06)
    near(cast(cur['support_sleepers'],.53,z),.12)
assert cast(raw,.74,.25) is None
assert cast(raw,.53,-.001) is None and cast(raw,.53,4.001) is None
if args.collision_out:
    with args.collision_out.open('xb') as f: f.write(col)
print(json.dumps({'originalVisual':sha(original[0]),'originalCollision':sha(original[1]),'correctedCollision':sha(col),
                  'measuredVisualTriangles':sum(map(len,vis.values())),'measuredOriginalCollisionTriangles':sum(map(len,old.values())),
                  'measuredCorrectedCollisionTriangles':{k:len(v) for k,v in cur.items()},'centreAndFlangeLanesDownwardSamples':21,
                  'foundationAndSleeperSupportSamples':16,'missingRightRailNegative':'PASS',
                  'status':'STATIC_CANDIDATE_ONLY','Rapier':'NOT RUN','production':'HOLD'},sort_keys=True))
