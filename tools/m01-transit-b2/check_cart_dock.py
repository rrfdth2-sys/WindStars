"""Static LAB cart and dock opt-in replacements through the original B2 generator.
Same arguments as check_straight4.py; no reconstructed meshes are committed.
"""
import runpy
from pathlib import Path

globals().update({k:v for k,v in runpy.run_path(str(Path(__file__).with_name('check_straight4.py'))).items() if not k.startswith('__')})

# Functions are added to the reviewed original module only as opt-in branches.
s2 = updated.decode()
def swap(before, after):
    global s2
    assert s2.count(before)==1, before
    s2=s2.replace(before,after)
swap('elif kind == "lift_dock_rail_3m":\n        nodes, col_nodes, cl, length = build_straight_track(3.0, params)',
     'elif kind in {"lift_dock_rail_3m", "lab_lift_dock_rail_4m"}:\n        length = 4.0 if kind == "lab_lift_dock_rail_4m" else 3.0\n        nodes, col_nodes, cl, length = build_straight_track(length, params, lab_split_collision=(length==4.0))')
swap('for z_p in [0.05, 2.95]:','for z_p in ([0.08, length-0.08] if length==4.0 else [0.05, 2.95]):')
swap('def build_articulated_minecart(params):','def build_articulated_minecart(params, *, lab_envelope=False):')
swap('    mb_chassis = MeshBuilder()', '''    body_length = 2.40 if lab_envelope is True else m["length_m"]
    support_span = body_length-.16 if lab_envelope is True else body_length
    bumper_z = body_length/2-.04 if lab_envelope is True else body_length/2+.04
    mb_chassis = MeshBuilder()''')
swap('0, 0.28, 0, 1.10, 0.16, m["length_m"])','0, 0.28, 0, 1.10, 0.16, support_span)')
swap('m["length_m"]/2 + 0.04, 0.50','bumper_z, 0.50')
swap('-m["length_m"]/2 - 0.04, 0.50','-bumper_z, 0.50')
swap('0, 0.72, 0, m["width_m"], 0.88, m["length_m"])','0, 0.72, 0, m["width_m"], 0.88, support_span)')
swap('    col_nodes = [\n        {"name": "cart_col_root"', '''    if lab_envelope is True:
        for sign in [-1,1]:
            col_body.add_box("mat_collision", 0, m["bumper_center_above_rail_m"], sign*bumper_z, 0.50, 0.12, 0.08)
    col_nodes = [
        {"name": "cart_col_root"''')
swap('    for rz in [-0.78, 0.0, 0.78]:\n        mb_tub.add_box("mat_dark_iron", -0.625, 0.78, rz, 0.03, 0.74, 0.08)\n        mb_tub.add_box("mat_dark_iron",  0.625, 0.78, rz, 0.03, 0.74, 0.08)', '''    rib_x = .605 if lab_envelope is True else .625
    for rz in [-0.78, 0.0, 0.78]:
        mb_tub.add_box("mat_dark_iron", -rib_x, 0.78, rz, 0.03, 0.74, 0.08)
        mb_tub.add_box("mat_dark_iron", rib_x, 0.78, rz, 0.03, 0.74, 0.08)''')
swap('mb_ore.add_box("mat_amber_ore", -0.18, 0.96, 0.22, 0.44, 0.26, 0.48, rot_y=0.35)', '''mb_ore.add_box("mat_amber_ore", -.18,
                   1.14 if lab_envelope is True else .96, .22, .44,
                   .38 if lab_envelope is True else .26, .48, rot_y=.35)''')
swap('    # Collision model (simplified hull + 4 wheel contact cylinders)', '''    # Collision model (simplified hull + 4 wheel contact cylinders)''')
swap('    return nodes, col_nodes\n\n\ndef sha256_file', '''    if lab_envelope is True:
        load_col = MeshBuilder()
        load_col.add_box("mat_collision", -.18, 1.14, .22, .44, .38, .48, rot_y=.35)
        col_nodes[0]["children"].append(len(col_nodes))
        col_nodes.append({"name": "col_loaded_ore_peak", "translation": [0,0,0], "mesh": load_col,
                          "extras": {"toggle_state": "loaded_ore"}})
    return nodes, col_nodes


def sha256_file''')
swap('cw.add_cylinder_x("mat_collision", 0, 0, 0, wr, wt, segments=10)',
     '''cw.add_cylinder_x("mat_collision", 0, 0, 0, wr, wt, segments=(14 if lab_envelope is True else 10))
        if lab_envelope is True:
            cw.add_cylinder_x("mat_collision", -math.copysign(wt/2+ft/2,wx_s), 0, 0, fr, ft, segments=14)''')
# Keep railhead height, gauge, wheelbase, and visual load height unchanged. Test
# only the 2.40m longitudinal member, four inner contact lips, and short dock.
source_revised=s2.encode()
ns={'__name__':'lab_probe_no_main'}
exec(compile(source_revised,'private_b2_lab_variant','exec'),ns)
par=json.loads(cfg)
def render(nodes, name):
    obj=Out()
    ns['export_glb_and_obj'](obj,Out(),nodes,extras={'asset_id':name})
    return obj.data
def geometry(nodes):
    rows={}
    cache={}
    def visit(k, acc):
        r=nodes[k]
        assert not r.get('rotation')
        offset=[a+b for a,b in zip(acc,r.get('translation',[0,0,0]))]
        if r.get('mesh'):
            sw=[]
            for material,g in r['mesh'].primitives.items():
                for i in (k for t in g['tris'] for k in t):
                    sw.append(tuple(float(a)+b for a,b in zip(g['verts'][i],offset)))
            rows[r['name']]=sw
        for child in r.get('children',[]):visit(child,offset)
        cache[k]=offset
    visit(0,[0,0,0])
    return rows,cache
base_cart,base_col=ns['build_articulated_minecart'](par)
assert render(base_cart,'cart_mine_standard')==(args.original/'assets/glb/vehicles/cart_mine_standard.glb').read_bytes()
assert render(base_col,'cart_mine_standard_col')==(args.original/'assets/glb/collision/cart_mine_standard_col.glb').read_bytes()
cart,cartcol=ns['build_articulated_minecart'](par,lab_envelope=True)
base_dock,base_dc,*_=ns['build_special_track']('lift_dock_rail_3m',par)
assert render(base_dock,'lift_dock_rail_3m')==(args.original/'assets/glb/track/lift_dock_rail_3m.glb').read_bytes()
assert render(base_dc,'lift_dock_rail_3m_col')==(args.original/'assets/glb/collision/lift_dock_rail_3m_col.glb').read_bytes()
dock,dockcol,*_=ns['build_special_track']('lab_lift_dock_rail_4m',par)
assert build(source_revised,4,True)==(visual,col)
v,c,d,dc=map(geometry,(cart,cartcol,dock,dockcol))
def bounds(rows):
    return [(min(a),max(a)) for a in zip(*(p for a in rows.values() for p in a))]
vb,cb,db,dcb=map(lambda t:bounds(t[0]),(v,c,d,dc))
for box in (vb,cb):
    near(box[0][0],-.62)
    near(box[0][1],.62)
    near(box[1][1],1.33)
    near(box[2][0],-1.2)
    near(box[2][1],1.2)
assert dock[2]['translation']==[0,0,0] and dock[2]['extras']['tangent']==[0,0,-1]
assert dock[3]['translation']==[0,0,4] and dock[3]['extras']['tangent']==[0,0,1]
for role in ('rail_running_left','rail_running_right'):
    local=bounds({role:dc[0][role]})
    near(local[1][1],.18)
    near(local[2][0],0)
    near(local[2][1],4)
flanges={}
for key in ('fl','fr','rl','rr'):
    name='col_wheel_'+key
    x=c[1][next(i for i,se in enumerate(cartcol) if se['name']==name)][0]
    flange=[p for p in c[0][name] if abs(p[0]-x)>.035]
    assert flange,'missing inner flange ring'
    assert all(abs(p[0])<abs(x) for p in flange), 'flange on outer side'
    near(max(math.hypot(y-.17,z-(.45 if key[0]=='f' else -.45)) for _,y,z in flange),.19)
    flanges[key]=[min(abs(p[0]) for p in flange),max(abs(p[0]) for p in flange)]
assert not any('tongue' in x['name'] for x in dockcol)
assert 'col_loaded_ore_peak' in c[0]
assert cartcol[-1]['extras']['toggle_state']=='loaded_ore'
emptyRows={k:p for k,p in c[0].items() if k != 'col_loaded_ore_peak'}
near(bounds(emptyRows)[1][1],1.16)
cga=render(cart,'lab_cart240')
cgb=render(cartcol,'lab_cart240_col')
dga=render(dock,'lab_lift_dock_rail_4m')
dgb=render(dockcol,'lab_lift_dock_rail_4m_col')
def byte_bounds(b):
    n, tag=struct.unpack_from('<I4s',b,12)
    assert tag==b'JSON'
    j=json.loads(b[20:20+n])
    binary=b[28+n:]
    def access(i):
        a=j['accessors'][i]
        view=j['bufferViews'][a['bufferView']]
        fmt='<'+{5123:'H',5125:'I',5126:'f'}[a['componentType']]*{'SCALAR':1,'VEC3':3}[a['type']]
        stride=view.get('byteStride',struct.calcsize(fmt))
        start=view.get('byteOffset',0)+a.get('byteOffset',0)
        return [struct.unpack_from(fmt,binary,start+k*stride) for k in range(a['count'])]
    def walk(i,parent):
        node=j['nodes'][i]
        assert not {'matrix','scale','rotation'}.intersection(node)
        offset=tuple(a+c for a,c in zip(parent,node.get('translation',[0,0,0])))
        if 'mesh' in node:
            for prim in j['meshes'][node['mesh']]['primitives']:
                xyz=access(prim['attributes']['POSITION'])
                for k, in access(prim['indices']):
                    yield tuple(a+c for a,c in zip(xyz[k],offset))
        for k in node.get('children',[]):yield from walk(k,offset)
    rows=[p for i in j['scenes'][j.get('scene',0)]['nodes'] for p in walk(i,(0,0,0))]
    assert len(rows)%3==0
    return len(rows)//3,bounds({'indexed_bytes':rows})
for exported,measure,data in zip((cga,cgb,dga,dgb),(vb,cb,db,dcb),(v,c,d,dc)):
    n,actual=byte_bounds(exported)
    assert n==sum(map(len,data[0].values()))//3 and all(abs(a-b)<1e-7 for u,vv in zip(actual,measure) for a,b in zip(u,vv))
# The existing track gauge is configurable but will not shift under the candidate.
changed=json.loads(cfg);changed["minecart"]["flange_radius_m"]=.185
_,foo=ns['build_articulated_minecart'](changed,lab_envelope=True)
assert sha(render(foo,'lab_cart240_col'))!=sha(cgb)
assert render(dockcol,'lab_lift_dock_rail_4m_col')==dgb
print(json.dumps({'cartBounds':vb,'cartCollisionBounds':cb,'dockBounds':db,'dockCollisionBounds':dcb,'innerFlangeFaces':flanges,
 'tris':[sum(map(len,x[0].values()))//3 for x in (v,c,d,dc)], 'sha':[sha(x) for x in (cga,cgb,dga,dgb)],
 'movingTongue':'HOLD_STATIC_DOCK_ONLY','A2':'NOT_FROZEN','physical':'NOT RUN'},sort_keys=True))
