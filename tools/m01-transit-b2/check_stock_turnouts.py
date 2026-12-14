"""Static turnout binary preflight: existing B2 assets, no control or layout changes."""
import runpy
from pathlib import Path
globals().update({k:v for k,v in runpy.run_path(str(Path(__file__).with_name('check_straight4.py'))).items() if not k.startswith('__')})

def turnout(side):
    name='rail_switch_'+side+'_r8'
    vb=(args.original/f'assets/glb/track/{name}.glb').read_bytes()
    cb=(args.original/f'assets/glb/collision/{name}_col.glb').read_bytes()
    def flat(data): return [t for rows in tris(data).values() for t in rows]
    def nodes(b):
        n,tag=struct.unpack_from('<I4s',b,12)
        assert tag==b'JSON'
        return json.loads(b[20:20+n])['nodes']
    vv,cc=flat(vb),flat(cb); vn=nodes(vb)
    switch_nodes=[n['name'] for n in vn]
    factor=1 if side=='right' else -1
    expected=[factor*8*(1-math.cos(math.pi/6)),0,1+8*math.sin(math.pi/6)]
    port=next(n for n in vn if n['name']==f'port_diverge_{side[0]}')
    assert all(abs(x-y)<1e-7 for x,y in zip(port['translation'],expected))
    assert not any('blade' in n or 'tongue' in n or 'pivot' in n for n in switch_nodes)
    rows=[]
    for i in range(1,30):
        a=math.radians(i)
        ca,sa=math.cos(a),math.sin(a)
        for route,cx,cz,ux,uz in [
            ('straight',0,1+8*sa,1,0),
            ('branch',factor*8*(1-ca),1+8*sa,ca,-factor*sa)]:
            coords=[(cx+u*ux,cz+u*uz) for u in (-.53,-.49,0,.49,.53)]
            viz=[cast(vv,x,z) for x,z in coords]
            coll=[cast(cc,x,z) for x,z in coords]
            rows.append({'stationDeg':i,'route':route,'visualTop':viz,'collisionTop':coll})
    raised=lambda y:y is not None and y>=.178
    false_plane=[r for r in rows if raised(r['collisionTop'][2]) and not raised(r['visualTop'][2])]
    blocked_flange=[r for r in rows if any(raised(r['visualTop'][i]) for i in (1,3))]
    assert false_plane and blocked_flange and len(vv)>0 and len(cc)>0
    # Candidate inner gauge, flange and true wheelbase do not imply swept corridor approval.
    return {'side':side,'visualSha':sha(vb),'collisionSha':sha(cb),'visualTris':len(vv),'collisionTris':len(cc),
            'assetNodes':switch_nodes,'divergePortWorldOffset':port['translation'],
            'samples':len(rows),'falseCentralSupport':len(false_plane),'nonemptyInnerFlangeLane':len(blocked_flange),
            'firstFalseSupport':false_plane[0],'firstInnerObstruction':blocked_flange[0],
            'status':'HOLD_MISSING_MOVABLE_TONGUE_AND_FALSE_COLLISION','Rapier':'NOT RUN'}
left,right=turnout('left'),turnout('right')
assert left['falseCentralSupport']==right['falseCentralSupport']
assert left['nonemptyInnerFlangeLane']==right['nonemptyInnerFlangeLane']
print(json.dumps({'A2':'NOT_FROZEN','turnouts':[left,right],'scope':'section sampling only; no motion or game placement'},sort_keys=True))
