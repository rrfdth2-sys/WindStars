"""B2 left turnout opt-in static closed-state sections (NOT mechanics)."""
import runpy
from pathlib import Path
globals().update({k:v for k,v in runpy.run_path(str(Path(__file__).with_name('check_straight4.py'))).items() if not k.startswith('__')})

from pathlib import Path
fragment_path=Path(__file__).resolve().parents[2]/"checks/m01-transit-b2/left-turnout-closed-state.py.part"
fragment_binary=fragment_path.read_bytes()
assert sha(fragment_binary)=="a2b162db516b6a6256482f255505e6fd886fe2da2c545f32e236d3a25d1ff7ab"
compiler_ns={"__name__":"lab_left_no_main"}
exec(compile(src+fragment_binary,"reviewed_b2_left_state","exec"),compiler_ns)
def export_one(nodes,name):
    v=Out()
    compiler_ns["export_glb_and_obj"](v,Out(),nodes,extras={"asset_id":name})
    return v.data
for side in ("left","right"):
    v,c,*_=compiler_ns["build_switch_track"](side,json.loads(cfg))
    n="rail_switch_"+side+"_r8"
    assert export_one(v,n)==(args.original/f"assets/glb/track/{n}.glb").read_bytes()
    assert export_one(c,n+"_col")== (args.original/f"assets/glb/collision/{n}_col.glb").read_bytes()
assert build(src,4)==original
try:
    compiler_ns["build_lab_left_state"](json.loads(cfg),"both")
except ValueError:
    pass
else:
    raise AssertionError("ambiguous mixed turnout state accepted")

def run(state):
    v,c,frame,L,spans=compiler_ns["build_lab_left_state"](json.loads(cfg),state)
    vis=export_one(v,"lab_left_"+state)
    col=export_one(c,"lab_left_"+state+"_col")
    vr,cr=tris(vis),tris(col)
    assert sum(map(len,cr.values()))<=1600
    assert vr==cr,"visual and collision triangle coordinates differ"
    tracks=[t for k,ts in cr.items() if k.split("_")[-1] in ("left","right") for t in ts]
    all_tri=[t for tr in cr.values() for t in tr]
    def query(ts,s,u):
        c,right=frame(s)
        spot=c+right*u
        return cast(ts,float(spot[0]),float(spot[2]))
    eps=.001
    stations=sorted(set([.01+(L-.02)*i/80 for i in range(81)]+[s+k for s in spans[1:-1] for k in [-eps,eps]]))
    grounded_checks=0
    for s in stations:
        # Three width samples per steel head, both axle/flange corridors,
        # including each of the discrete tongue/wing/frog interfaces.
        for x in [-.550,-.530,-.510,.510,.530,.550]:
            near(query(tracks,s,x),.18)
        for x in [-.476,-.454,-.432,0,.432,.454,.476]:
            h=query(all_tri,s,x)
            assert h is not None and h<.178,(state,s,x,h)
        if 0.01<s<L-.01:
            near(query(cr["foundation_ballast"],s,0),.06)
            grounded_checks+=1
    # Omit the keyed nose on one side. The same mesh detector must see the
    # head missing; never accept a replacement flat support bed.
    cut=[t for k,ts in cr.items() if k.endswith(("_left","_right")) and k!="frog_nose_right" for t in ts]
    nose=sum(spans[4:6])/2
    assert query(cut,nose,.53) is None
    # Loaded P half axle .78. Keep frog-zone witnesses on both sides of both
    # axles and record the measured local position; this is not a trajectory.
    s_frog=sum(spans[4:6])/2
    for s in [s_frog-.78,s_frog+.78,s_frog-.779,s_frog+.779]:
        assert 0<s<L
        near(query(tracks,s,-.53),.18)
        near(query(tracks,s,+.53),.18)
    record={k["name"]:k for k in v if k["name"].startswith("port_")}
    assert len(record)==2 and "port_"+state in record
    assert record["port_trunk"]["extras"]["outward_tangent"]==[0,0,-1]
    f=record["port_"+state]["extras"]["outward_tangent"]
    for a,b in zip(f,(0,0,1) if state=="main" else (-.5,0,math.sqrt(.75))):near(a,b)
    return {"state":state,"sampleStations":len(stations),"groundProfileChecks":grounded_checks,
       "meshTriangles":sum(map(len,cr.values())),"visualSha":sha(vis),"collisionSha":sha(col),
       "noseRemovalFound":True,"virtualClosedState":True,"port":record["port_"+state],
       "staticOnly":"selected-role physical profile, not movable assembly"}
print(json.dumps({"left":[run("main"),run("diverge")],"nativeOriginals":"byte-matched left/right visual and collision",
                  "production":"HOLD","runtime":"NOT RUN","movingTongueAndLocks":"HOLD_NOT_REAL_MECHANISM"},sort_keys=True))
