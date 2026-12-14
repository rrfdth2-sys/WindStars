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

# The authored left diverging outer running rail cuts across the fixed main
# left rail near its exit. Measure the exact candidate corridor at the
# original R8 centerline, without inventing a movable frog/locking system.
left_name='rail_switch_left_r8'
raw=(args.original/f'assets/glb/track/{left_name}.glb').read_bytes()
plain=[t for rr in tris(raw).values() for t in rr]
r=8.0
end=math.radians(30)
outer=.53
# Centerline crossing of left main running rail X=-.53 and left branch's
# right-most running rail X=-8+(8+.53)*cos(theta).
cross=math.acos((r-outer)/(r+outer))
def cross_offset(theta,u):
    return -r+(r+u)*math.cos(theta), 1+(r+u)*math.sin(theta)
assert abs(cross_offset(cross,outer)[0]+outer)<1e-10
# Exact loaded candidate dimensions from the staged B2 4m audit; no inference
# that the renderer has a guard rail or that the current frog is passable.
wheelbase=.90
fragility=[]
for d in [-.10,-.05,0,.05,.10]:
    t=cross+d/r
    x,z=cross_offset(t,.49) # nominal inside-flange center: center minus .04
    y=cast(plain,x,z)
    fragility.append({'arcFromFrog_m':d,'x':x,'z':z,'renderTop':y,'flangeObstructedAtRailhead':y is not None and y>=.179})
assert any(q['flangeObstructedAtRailhead'] for q in fragility)
# x below is the other rail's band clearance, not train clearance.
# An "off" blade at the toe alone cannot address an intersection in the
# physically separate frog zone. This is not a proof of impossibility after
# redesign: require a measured common support route and active frog switch.
remaining=r*(end-cross)
assert remaining<.18 and remaining<wheelbase/2
print(json.dumps({'leftTurnoutDesignHold':{
 'frogAngleDeg':math.degrees(cross),'frogZ':cross_offset(cross,outer)[1],
 'remainingArcFromCenterCrossingToEnd_m':remaining,'halfWheelbase_m':wheelbase/2,
 'outerRailAtFrog':cross_offset(cross,outer),'sourceVisualSha':sha(raw),
 'leftDivergeFoundationPort':cross_offset(end,0),
 'leftDivergeRailheadDirection':[-math.sin(end),0,math.cos(end)],
 'nearFrogFlangeSections':fragility,
 'blocker':'toe-only separation cannot clear the far fixed stock crossing; no independent wing/frog/guard components, continuity/clearance after flange gap unproven',
 'next':'derive explicit wing and keyed frog/guard mesh with adjoining port extension or hold; no arbitrary bridge/plate',
 'runtime':'NOT RUN', 'A2':'NOT_FROZEN', 'production':'HOLD'}},sort_keys=True))
