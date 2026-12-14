"""Compare live-assembly feasibility of actual B2 left turnout closed GLB profiles."""
import runpy
from pathlib import Path

globals().update({k:v for k,v in runpy.run_path(str(Path(__file__).with_name('check_left_closed_state.py'))).items() if not k.startswith('__')})

# Independent assembly compatibility check using the actual visual/collision
# GLB outputs of both closed profiles. No synthetic combined runtime.
def snapshot(state):
    v,c,f,end,st=compiler_ns["build_lab_left_state"](json.loads(cfg),state)
    b=export_one(c,"lab_left_"+state+"_col")
    return f,end,st,tris(b)
main,diverge=snapshot("main"),snapshot("diverge")
same_roles=sorted(k for k in main[3].keys()&diverge[3].keys() if main[3][k]==diverge[3][k])
assert set(same_roles)=={"approach_left","approach_right","sleeper_00","sleeper_01"}
assert main[3]["foundation_ballast"]!=diverge[3]["foundation_ballast"]
assert main[3]["check_guard"]!=diverge[3]["check_guard"]

def test_other_roles(state, other):
    frame,L,limits,roles=state
    othermesh=other[3]
    frog=sum(limits[4:6])/2
    roles_considered=[k for k in othermesh if k.startswith(("closure_","wing_","frog_nose_","exit_","check_guard"))]
    samples=[]
    for i in range(-75,76):
        s=frog+i*.005
        c,right=frame(s)
        for gauge in [-.476,-.454,-.432,.432,.454,.476]:
            pos=c+right*gauge
            xx,zz=float(pos[0]),float(pos[2])
            expected=max(y for triangles in roles.values() if (y:=cast(triangles,xx,zz)) is not None)
            assert expected<.178
            hit=[k for k in roles_considered if (v:=cast(othermesh[k],xx,zz)) is not None and v>=.16]
            if hit:
                samples.append({"relativeToActiveFrog":round(s-frog,5),"lip":gauge,"inactiveRoles":hit})
    assert samples
    assert any(any("wing" in k or "frog_nose" in k for k in row["inactiveRoles"]) for row in samples)
    return {"count":len(samples),"total":151*6,"first":samples[0],"last":samples[-1],
            "roles":sorted({k for row in samples for k in row["inactiveRoles"]})}
theta=(2.12-1)/8
chord=2*8*math.sin(theta/2)
toeX=8*(1-math.cos(theta))
rigidRotationCannotKeepBothPorts=(abs(1.12-chord)>1e-5 and abs(theta)>.1)
assert rigidRotationCannotKeepBothPorts
print(json.dumps({"assemblyDisposition":"HOLD_NEEDS_REAL_MOVABLE_FROG_AND_DERIVED_TOE_ACTUATOR",
  "source":"e0653ef5cae839d86804c5f99d388f3a1f568524",
  "exactSharedCollisionRoles":same_roles,
  "coarseSupportMeshNotShared":True,
  "ifOppositeFixedSteelKept":{"mainActive":test_other_roles(main,diverge),"divergeActive":test_other_roles(diverge,main)},
  "toe":{"bladeTransitionLength_m":1.12,"divergeChord_m":chord,"endDeflection_m":toeX,
         "endTangentDeg":math.degrees(theta),"rigidPivotCannotMatchBothEnds":True},
  "why":"Two closed-state assemblies cannot be installed together; leaving opposite frog or wing fixed intrudes into real wheel-flange lanes.",
  "requiredNext":"partition and reprofile common support; measure flexing tongue or a real linkage and mechanically keyed frog, end stops, lock stroke and guard position before field motion",
  "dynamic":"NOT RUN","A2":"NOT RUN"},sort_keys=True))
