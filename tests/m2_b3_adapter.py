"""Isolated M2 host adapter. No generated geometry or vendor code checked in.

python3 -B tests/m2_b3_adapter.py PRIVATE_B2_EXPORT PRIVATE_B3_ZIP PRIVATE_OUTPUT [--guard-leads|--slide-seats]
"""
import dataclasses
import json
from math import asin, atan2, cos, hypot, pi, sin, sqrt
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import zipfile

import numpy as np

from m2_b3_contract import ROOT, CANONICAL, CLEARANCE, TRACK, audit, close, digest, read_glb, require

# Body-relative dimensions below are metres. Shape the head footprint, not an
# enlarged path ribbon. Open/closed blades share one rigid tapered steel member.
R, D, G = TRACK['radius'], TRACK['lead'], TRACK['centerSpacing']/2
ANGLE = pi/6
PITCH = TRACK["sleeperPitch"]
ROOT_Y = TRACK["sleeperTop"]
TOP_Y = TRACK["runningY"]
TIP, HEEL, THROW = 1.30, 2.95, .19
BAR_Z = 1.42
FROG = D + sqrt(4*R*G)
BETA = asin((FROG-D)/(R+G))
HALF_NOSE = .36
CUT = .3616  # clears hypot(.36,.03) during rotation; keep measurable joint gaps
BLADE_ANGLE = asin(THROW/(HEEL-BAR_Z))
HANDLE_ANGLE = 34*pi/180
STAND = -G-.85
# Local X right, Z forward. No B3 default minimum radius, equal-Z exit or
# tangent-from-frog assumption. The old B2 arc continues to 30 degrees.
def section(radius, z):
    return -R + sqrt(radius**2-(z-D)**2)


def center_at(z):
    if z <= D:
        return 0., 0.
    if z < D + R*sin(ANGLE):
        return section(R,z), -asin((z-D)/R)
    return -R*(1-cos(ANGLE)) - (z-D-R*sin(ANGLE))*sin(ANGLE)/cos(ANGLE), -ANGLE


def point_on_branch(radius, s):
    angle = min(s/radius, ANGLE)
    runout = max(0., s-radius*ANGLE)
    return (-R+radius*cos(angle)-runout*sin(angle), D+radius*sin(angle)+runout*cos(angle), -angle)


def edge(x, z, yaw, width=.06):
    dx, dz = cos(yaw)*width*.5, -sin(yaw)*width*.5
    return (x-dx,z-dz), (x+dx,z+dz)


def blade_edges(z, main):
    # Seat beside, not on top of, the corresponding stock head. The tip face
    # has a 1 mm relief; cut the matching taper instead of stacking two rails.
    if main:
        return (max(-G-.03, section(R-G+.03, z)+.001),z),(-G+.03,z)
    return (section(R+G-.03,z),z),(min(G-.031,section(R+G+.03,z)),z)


def shifted(e, dx, dz):
    return tuple((x+dx,z+dz) for x,z in e)


# The original, centred 600 mm check section stays unchanged. The two
# run-in ends are additional visible portions of the SAME guard, not rails.
# 24 mm is the B2 nominal side play (.500-.454-.022). Spread over 240 mm
# as a quadratic relief to approach the working face with a flat tangent.
GUIDE_RELIEF = G-.03-.454-.022
GUIDE_RUN = .24


def guard_faces(rg):
    centre = np.linspace(rg*BETA-.30, rg*BETA+.30, 6)
    extra = np.linspace(GUIDE_RUN/3, GUIDE_RUN, 3)
    for s in [*(centre[0]-extra[::-1]),*centre,*(centre[-1]+extra)]:
        x,z,yaw = point_on_branch(rg, s)
        t = max(0., abs(s-rg*BETA)-.30)/GUIDE_RUN
        relief = GUIDE_RELIEF*t*t
        yield edge(x+relief*cos(yaw), z-relief*sin(yaw), yaw, width=.024)


def verify_guard(points):
    """Read the actual reloaded prisms, independent of guard_faces and edge."""
    require(points.shape==(11*24,3), "missing or extra guard spans")
    rg=R-.390
    offsets=[-.54,-.46,-.38,-.30,-.18,-.06,.06,.18,.30,.38,.46,.54]
    observed=[]
    for j,d in enumerate(offsets):
        theta=min(BETA+d/rg, ANGLE)
        tangent=max(0.,d-rg*(ANGLE-BETA))
        c,s=cos(theta),sin(theta)
        x,z=-R+rg*c-tangent*s, D+rg*s+tangent*c
        # Each join must be witnessed by BOTH adjacent faces in the file.
        a=max(0,j-1)
        b=min(j+1,len(offsets)-1)
        for i in range(a,b):
            span=np.unique(points[24*i:24*(i+1)],axis=0)
            require(len(span)==8,"invalid guard solid")
            proj=np.column_stack([(span[:,0]-x)*c+(span[:,2]-z)*s,
                                  span[:,1],(span[:,2]-z)*c-(span[:,0]-x)*s])
            face=proj[np.abs(proj[:,2])<2e-6]
            require(len(face)==4,"guard seam gap")
            offsets_r=[]
            for y in (.12,.16):
                vals=sorted(face[np.abs(face[:,1]-y)<2e-6,0])
                require(len(vals)==2,"guard height")
                close(vals[1]-vals[0],.024,"guard section")
                offsets_r.extend(vals)
            relief=sum(offsets_r)/4
            close(relief,.024*(max(0.,abs(d)-.3)/.24)**2,"guard flare mismatch")
            observed.append(.110+min(offsets_r))
    require(min(observed)>=.098-2e-6,"narrow guard mouth")
    return dict(facesChecked=len(observed),minRadialOpeningM=min(observed),
                runInOpeningsM=[observed[0],observed[-1]],workingSectionM=.60,
                scope="section corners only; actual rolling and sweep must be tested")


def guard_negatives(points):
    variants={"missing":points[24:], "gap":points.copy(), "width":points.copy(), "height":points.copy()}
    variants["gap"][:24,2]+=.002
    # Change the actual section normal, retaining its longitudinal seat.
    theta=BETA-.54/(R-.390)
    c,s=cos(theta),sin(theta)
    dx,dz=points[:24,0]+R,points[:24,2]-D
    altered=(np.abs(dz*c-dx*s)<2e-6) & (dx*c+dz*s>R-.390+.024)
    require(sum(altered)==6,"width mutation not targeted")
    variants["width"][:24][altered]+=np.array([.001*c,0.,.001*s])
    variants["height"][48:72,1]+=.002
    reasons={}
    for k,v in variants.items():
        try:
            verify_guard(v)
        except ValueError as exc:
            reasons[k]=str(exc)
        else:
            raise ValueError("false positive guard: "+k)
    return reasons


# Drive blade joins sweep across the old square shoulders at y=.120 m.
# Keep a solid bearing surface, centered on the same pitch and rail bed.
# The 96 mm top is between the two closest sampled join bands on tie 03:
# 37.82 and 56.44 mm from its center. Bottom width and seat height unchanged.
SLIDE_TOP=.096
SLIDE_IDS=(3,4,5)


def measure_slides(solids):
    """Analytic projection of actual reloaded join corners over each full throw.

    y-axis rotation extrema of z(theta)=z0 + z*cos(theta)-x*sin(theta)
    occur at the two limits or atan2(-x,z) modulo pi. A span crossing either
    edge of a flat chair is a *zero* margin even if both end stops clear.
    """
    intervals=[]
    for name in ("switch_blade_div_side","switch_blade_str_side"):
        local,pivot,limits=solids[name]
        require(local.shape==(14*24,3),"blade section count")
        require(abs(pivot[1]-.12)<2e-6 and 0.124<abs(limits[1]-limits[0])<.125,"blade limits")
        lo,hi=sorted(limits)
        for x,y,z in np.unique(local[:13*24],axis=0):
            if abs(y)>.000002:
                continue
            alpha=atan2(-x,z)
            ts=[lo,hi]+[u for u in (alpha-pi,alpha,alpha+pi) if lo<u<hi]
            zz=[pivot[2]+z*cos(t)-x*sin(t) for t in ts]
            intervals.append((min(zz),max(zz)))
    require(len(intervals)==56,"blade underside joins")
    measurements={}
    for idx in SLIDE_IDS:
        key="tie_%02d"%idx
        require(key in solids,"missing sliding chair")
        local,pivot,_=solids[key]
        pts=np.unique(local+pivot,axis=0)
        require(pts.shape==(8,3),"missing timber prism")
        z=.25+idx*.50
        x=sqrt(8.**2-(z-1.)**2)-8.
        chair=pts[np.abs(pts[:,1]-.120)<2e-6]
        foot=pts[np.abs(pts[:,1]-.060)<2e-6]
        require(len(chair)==len(foot)==4,"seat height")
        edges=[min(chair[:,2]),max(chair[:,2])]
        clearance=min(max(a-e,e-b,0.) for a,b in intervals for e in edges)
        require(clearance>=.008,"joint reaches seat shoulder")
        for row,width in [(chair,.096),(foot,.160)]:
            for dx in [x-.83,.83]:
                got=sorted(row[np.abs(row[:,0]-dx)<2e-6,2])
                require(len(got)==2,"short seat")
                close(got,[z-width/2,z+width/2],"seat section")
        measurements[key]=dict(minMarginM=clearance,topWidthM=edges[1]-edges[0])
    return dict(bladeJoinCorners=len(intervals),sweptMinGapM=min(v['minMarginM'] for v in measurements.values()),
                chairs=measurements,scope="kinematic shoulder check; not authorization or dynamic load")


def slide_checks(document,parts):
    solids={n["name"]:(next(parts(n))[0],np.asarray(n.get("translation",[0.,0.,0.])),n["extras"].get("limits"))
            for n in document["nodes"] if n["name"].startswith(("tie_", "switch_blade_"))}
    result=measure_slides(solids)
    reasons={}
    k="tie_04"
    for name in ("missing","low","legacyEdge","short","narrow"):
        clone=solids.copy()
        if name=="missing":
            del clone[k]
        else:
            pts,t,l=clone[k]
            v=pts.copy()
            clone[k]=(v,t,l)
            top=v[:,1]>.1
            if name=="low":
                v[top,1]-=.003
            elif name=="legacyEdge":
                v[top,2]=2.25+np.sign(v[top,2]-2.25)*.08
            elif name=="short":
                v[v[:,0]>0,0]-=.40
            else:
                v[top,2]=2.25+np.sign(v[top,2]-2.25)*.046
        try:
            measure_slides(clone)
        except ValueError as exc:
            reasons[name]=str(exc)
        else:
            raise ValueError("false positive seat: "+name)
    return result,reasons


def load_vendor(archive, tmp):
    # Exact archive hash was checked by audit. No entrypoint, templates, tests
    # or side-loaded binaries executed; select only the generator and its schemas.
    with zipfile.ZipFile(archive) as z:
        for name in z.namelist():
            if name.startswith((ROOT+"windstars_rail/", ROOT+"schemas/")) and name.endswith((".py",".json")):
                require(".." not in Path(name).parts, "bad source path")
                z.extract(name,tmp)
    sys.path.insert(0, str(Path(tmp)/ROOT.rstrip("/")))


def build(proof, target, leads=False, seats=False):
    from windstars_rail import turnout_builder as tb
    from windstars_rail.params import RailSpecConfig, TurnoutParams
    from windstars_rail.mesh_ops import MeshCollector, add_box
    from windstars_rail.rail_profile import add_rail_collision_segments
    from windstars_rail.glb_builder import NodeDef
    from windstars_rail.turnout_geometry import TurnoutLayout

    class Layout(TurnoutLayout):
        def centerline_diverging(self, z):
            return center_at(z)

    # Do not patch the received schema, declare it confirmed, or silently clip
    # its three out-of-domain fields. Accept only this checksum-bound fixture.
    spec = RailSpecConfig(spec_source="M2_LEFT_LAB_ONLY_V1", **CANONICAL)
    sig = dict(schema="m2.b3.lab.v1", fittingRevision=4, hand="left", ports=proof['ports'],
               spec=dataclasses.asdict(spec), seed=101, tip=TIP, heel=HEEL, bar=BAR_Z,
               throw=THROW, halfNose=HALF_NOSE, cut=CUT, radius=R, supplier=proof["b3"])
    if leads:
        sig.update(fittingRevision=5,guideRunM=GUIDE_RUN,guideReliefM=GUIDE_RELIEF)
    if seats:
        require(leads,"slide chairs require guided revision")
        sig.update(fittingRevision=6,slideTopM=SLIDE_TOP,slideIds=SLIDE_IDS)
    asset_id = "m2.left.lab."+digest(json.dumps(sig,sort_keys=True).encode())[:16]
    params = TurnoutParams("left","STRAIGHT",TRACK["mainLength"],R,"swing_nose_movable",
                           PITCH,.25,101,spec,asset_id,sig)
    vendor = tb.TurnoutBuilder(params)
    native = vendor.lay
    vendor.lay = Layout("left",-1.,TRACK["mainLength"],R,G*2,D,TIP,HEEL,FROG,-G,BETA,
                        THROW,TOP_Y,ROOT_Y)
    # Reuse B3's sole mechanical hierarchy, material, hinge + slider nodes and
    # acquisition IDs. Do not load a second diverging-state GLB.
    glb,_ = vendor._build_turnout_glb(-1, target, target/"textures")
    glb.generator = "WindStars-M2-B3-private-host-adapter/1"
    nodes = {n.name:n for n in glb.nodes}
    root = glb.nodes[glb.root_nodes[0]]
    moving = [glb.nodes[i] for i in root.children]
    require(len(moving)==6 and len(glb.meshes)==7,"B3 hierarchy drift")
    mat = {"collision_proxy":0}
    require(len(glb.materials)==1,"not B3 COL")
    raw = {n.name:glb.meshes[n.mesh_index] for n in moving}
    root.mesh_index = None
    glb.meshes.clear()
    surveys = {}
    roles = {}

    def box(mc, pos, size):
        p = np.array(pos)
        h = np.array(size)/2
        add_box(mc,tuple(p-h),tuple(p+h),"collision_proxy")

    def rail(mc, pts):
        add_rail_collision_segments(mc,pts,0,.06,.06)

    def swept(mc, faces, y0=0, y1=.06):
        # One convex steel prism between each *shared* pair of cross-sections.
        # No collision pad, hidden rail, coplanar cover or foundation plate.
        for a,b in zip(faces, faces[1:]):
            poly = [a[0],a[1],b[1],b[0]]
            v = np.array([[x,y,z] for y in (y0,y1) for x,z in poly])
            solid(mc,v)

    def solid(mc,v):
        for q in [(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]:
            ps = v[list(q)]
            norm = np.cross(ps[1]-ps[0],ps[2]-ps[0])
            require(np.linalg.norm(norm)>1e-9,"degenerate head")
            norm /= np.linalg.norm(norm)
            mc.add_raw("collision_proxy",ps,np.tile(norm,(4,1)),np.zeros((4,2)),
                       np.array([0,1,2,0,2,3],dtype=np.uint32))

    def install(name, role, collector, pivot=(0.,ROOT_Y,0.), axis=None, limits=None):
        primitives = collector if isinstance(collector,list) else collector.to_primitives(mat)
        n = nodes.get(name)
        if n is None:
            require(axis is None, "moving role absent")
            n=NodeDef(name=name)
            nodes[name]=n
            root.children.append(glb.add_node(n,is_root=False))
        require(name not in roles, "double role")
        n.mesh_index=glb.add_mesh(primitives)
        n.translation=tuple(pivot)
        n.rotation=(0.,0.,0.,1.)
        n.extras=dict(component=role)
        if axis:
            n.extras.update(motion=axis,limits=limits)
            if axis=="hinge_y":
                n.rotation=tb._quat_y(limits[0])
            elif axis=="hinge_z":
                n.rotation=tb._quat_z(limits[0])
        roles[name]=role
        return n

    # Split the supplier's monolithic root into independently named and
    # removable solids. A single stock head is shared before the toe.
    mc=MeshCollector()
    rail(mc,[(G,0),(G,TRACK["mainLength"])])
    install("stock_main","stock",mc)
    mc=MeshCollector()
    rail(mc,[(-G,0),(-G,D)])
    ri=R-G
    outer=[edge(*point_on_branch(ri,s)) for s in [*np.linspace(0.,ri*ANGLE,26),ri*ANGLE+.9]]
    swept(mc,outer)
    install("stock_branch","stock",mc)

    # Nominal geometry of both blade tips and both frog seats measured in
    # steel, not inferred from selected route or supplied 'sensor' labels.
    # A common rod must move both jaws by exactly THROW. The radial heel
    # arms produce identical X travel; fork depth absorbs the residual Z arc.
    blade_pins=[]
    def striker(mc,x,z,theta,y0,y1,depth):
        faces=[edge(x+t*sin(theta),z+t*cos(theta),theta,.012) for t in [-depth/2,depth/2]]
        swept(mc,faces,y0-ROOT_Y,y1-ROOT_Y)
    for main,label in [(True,"switch_blade_div_side"),(False,"switch_blade_str_side")]:
        x=-G if main else section(R+G,HEEL)
        limits=[0.,-BLADE_ANGLE] if main else [BLADE_ANGLE,0.]
        run=[*np.linspace(TIP,2.06,9),2.16,2.34,2.55,2.75,HEEL]
        cap=[shifted(blade_edges(z,main),-x,-HEEL) for z in run]
        mc=MeshCollector()
        swept(mc,cap)
        stem_x=(-.504 if main else .494)-x
        stem_z=(stem_x*((cos(BLADE_ANGLE)-1) if main else (1-cos(BLADE_ANGLE)))-THROW)/sin(BLADE_ANGLE)
        pins=[(x+stem_x*cos(t)+stem_z*sin(t),HEEL+stem_z*cos(t)-stem_x*sin(t)) for t in limits]
        close(pins[1][0]-pins[0][0],THROW,"jaw stroke")
        blade_pins.append((pins[0][0],(pins[0][1]+pins[1][1])/2))
        striker(mc,stem_x,stem_z,-sum(limits)/2,.098,.120,.007)
        blade=install(label,"blade",mc,(x,ROOT_Y,HEEL),"hinge_y",limits)
        blade.extras["headSpans"]=len(cap)-1
        probes=blade_edges(1.56,main)
        surveys["blade_"+("div" if main else "str")+"_closed_sensor"]=[sum(p[0] for p in probes)/2,.15,1.56]

    mc=MeshCollector()
    rail(mc,[(0.,-HALF_NOSE),(0.,HALF_NOSE)])
    # Crank and drive dog occupy the trench between ties, not a second rail.
    arm_x=-THROW/2
    arm_z=arm_x*(1+cos(BETA))/sin(BETA)
    arm_len=hypot(arm_x,arm_z)
    box(mc,(0.,.078-ROOT_Y,0.),(.032,.084,.032))
    yaw=atan2(arm_x,arm_z)
    swept(mc,[edge(s*sin(yaw),s*cos(yaw),yaw,.032) for s in [-.017,arm_len+.015]],
          .010-ROOT_Y,.036-ROOT_Y)
    striker(mc,arm_x,arm_z,BETA/2,-.031,.010,.003)
    nose=install("frog_point_movable","frog",mc,(-G,ROOT_Y,FROG),"hinge_y",[0.,-BETA])
    nose.extras["headSpans"]=1
    for key,yaw in [("straight",0.),("diverging",-BETA)]:
        surveys["frog_"+key+"_seat_sensor"]=[-G-.27*sin(yaw),.15,FROG-.27*cos(yaw)]
    # Wing heads at each end support the wheel up to the true rotating
    # insert, with a radial cut for *both* corners through the entire swing.
    for label,a,b,role in [
        ("closure_main",HEEL+.0045,FROG-.64,"closure"),
        ("wing_main_in",FROG-.64,FROG-CUT,"wing"),
        ("wing_main_out",FROG+CUT,FROG+.64,"wing"),
        ("exit_main",FROG+.64,TRACK["mainLength"],"exit")]:
        mc=MeshCollector()
        rail(mc,[(-G,a),(-G,b)])
        install(label,role,mc)

    ro=R+G
    before=[*((section(ro,z),z,-asin((z-D)/ro)) for z in np.linspace(HEEL+.0045,4.30,10)),
            point_on_branch(ro,ro*BETA-.64)]
    # Cut normal to local blade at heel to avoid a nonzero seam across width.
    faces=[edge(*p) for p in before]
    faces[0]=blade_edges(HEEL+.0045,False)
    mc=MeshCollector()
    swept(mc,faces)
    install("closure_branch","closure",mc)
    def nose_edge(offset):
        return edge(-G-offset*sin(BETA),FROG+offset*cos(BETA),-BETA)
    after=edge(*point_on_branch(ro,ro*BETA+.64))
    for name,role,faces in [
        ("wing_branch_in","wing",[faces[-1],nose_edge(-CUT)]),
        ("wing_branch_out","wing",[nose_edge(CUT),after]),
        ("exit_branch","exit",[after,edge(*point_on_branch(ro,ro*ANGLE+.90))])]:
        mc=MeshCollector()
        swept(mc,faces)
        install(name,role,mc)
    # Preserve the B2 guide's real face (.402), section (.024 x .04) and height.
    for name in ("main","branch"):
        mc=MeshCollector()
        if name=="main":
            box(mc,(.390,.02,FROG),(.024,.04,.60))
        else:
            rg=R-.390
            faces=list(guard_faces(rg)) if leads else [
                edge(*point_on_branch(rg,s),width=.024)
                for s in np.linspace(rg*BETA-.30,rg*BETA+.30,6)]
            swept(mc,faces,0.,.04)
        install("guard_"+name,"guard",mc)
    # Ties only; no broad collision-proxy slab. Keep the tie-bar clear in
    # the open 90 mm-high race below the blades and above the ballast.
    for idx,z in enumerate(np.arange(.25,6.90,PITCH)):
        x=center_at(z)[0] if z<=6.09 else 0.
        mc=MeshCollector()
        if seats and idx in SLIDE_IDS:
            v=np.array([[xx,yy,z+u*w] for yy,w in ((.060,.080),(.120,SLIDE_TOP/2))
                        for xx,u in [(x-.83,-1),(.83,-1),(.83,1),(x-.83,1)]])
            solid(mc,v)
        else:
            box(mc,(x/2,.09,z),(1.66-x,.06,.16))
        install("tie_%02d"%idx,"sleeper",mc,(0.,0.,0.))
    # A common sliding frame with TWO actual notches, a single independently
    # retracting locking pin, and a lever on the vendor's original shaft axis.
    mc=MeshCollector()
    box(mc,(STAND, .15, BAR_Z-.13),(.29,.30,.12))
    box(mc,(STAND,.28,BAR_Z-.078),(.12,.08,.072))
    install("stand","stand",mc,(0.,0.,0.))
    mc=MeshCollector()
    dz=.111
    box(mc,(-.52,-.005,0.),(2.36,.020,.042))
    # Machined slot extends 0.08 mm beyond each side of the locking pin.
    half_slot=.02408
    for x,w in [(STAND+.03+half_slot,.060),(STAND-THROW/2,THROW-2*half_slot),(STAND-THROW-.03-half_slot,.060)]:
        box(mc,(x,0.,dz),(w,.034,.19))
    box(mc,(STAND-THROW/2,0.,dz+.085),(.365,.034,.021))
    for x,z in blade_pins:
        for d in (-1,1):
            box(mc,(x+d*.01428,.0175,z-BAR_Z),(.016,.025,.052))
    # Continuous recessed pushbar below the sleepers from the blade carriage
    # to the fork driving the lower crank of the insert. Baseline field and
    # production ballast are untouched. Foundation design remains separate.
    post_x=-.86
    fork_x=-G+arm_x
    fork_dz=FROG+arm_z-BAR_Z
    box(mc,(post_x,.009-.088,0.),(.024,.128,.024))
    box(mc,(post_x,-.055-.088,fork_dz/2),(.024,.024,fork_dz+.024))
    box(mc,((post_x+fork_x+.031)/2,-.055-.088,fork_dz),(fork_x+.031-post_x,.030,.076))
    for d in (-1,1):
        box(mc,(fork_x+d*.01428,-.018-.088,fork_dz),(.016,.044,.076))
    # Vertical lost-motion slot for the handle crank. Both hard shoulders
    # belong to the same carriage as the two blade forks and the lower bar.
    for d in (-1,1):
        box(mc,(STAND-THROW/2+d*.0175,.145-.088,.046),(.018,.080,.021))
    install("connecting_rod","rod",mc,(0.,.088,BAR_Z),"slide_x",[0.,THROW])
    mc=MeshCollector()
    box(mc,(0.,.07,0.),(.048,.14,.048))
    install("locking_pin","pin",mc,(STAND,.035,BAR_Z+dz),"slide_y",[.035,.120])
    for key,dx in [("straight",0.),("diverging",-THROW)]:
        surveys["lock_pin_"+key+"_sensor"]=[STAND+dx,.088,BAR_Z+dz]
    # Keep the supplied lever. Extend its existing spindle as a bell crank.
    lever_mesh=raw["throw_lever"]
    require(len(lever_mesh)==1,"unexpected lever primitive")
    mc=MeshCollector()
    hand=lever_mesh[0]
    mc.add_raw("collision_proxy",hand.positions,hand.normals,hand.uvs,hand.indices)
    r=THROW/(2*sin(HANDLE_ANGLE))
    box(mc,(0.,-r/2,0.),(.020,r+.012,.024))
    box(mc,(0.,-r,.035),(.012,.012,.056))
    install("throw_lever","lever",mc,(STAND,.30,BAR_Z),"hinge_z",[-HANDLE_ANGLE,HANDLE_ANGLE])
    # Derive the three occlusion checkpoints from real ports; branch sensor
    # follows the outgoing tangent rather than a longitudinal Z subtraction.
    for key,alias in [("entry","entry"),("straight_exit","main"),("diverging_exit","branch")]:
        p=proof["ports"][alias]
        surveys["occupancy_sensor_"+key]=(np.array(p["localRailTop"])-.35*np.array(p["outward"])).tolist()
    supplier=vendor._build_anchors_payload(False,[],STAND,BAR_Z)
    require(set(surveys)=={s["id"] for s in supplier["sensors"]},"sensor IDs changed")
    root.extras=dict(schema=sig['schema'],asset=asset_id,ports=proof['ports'],sensors=surveys)
    glb.scene_extras=dict(qualification="HOLD",axis="B2_LOCAL")
    data=glb.build_bytes()
    (target/"left-col.glb").write_bytes(data)
    return data, roles, dict(originalRadiusClamp=native.R,originalCurveStart=native.z_curve_start,
                             originalXatMainEnd=native.centerline_diverging(native.L)[0])


def inspect(data,roles,proof):
    gltf,parts=read_glb(data)
    nodes={n["name"]:n for n in gltf["nodes"]}
    root=gltf["nodes"][gltf["scenes"][0]["nodes"][0]]
    expect={"stock":2,"guard":2,"blade":2,"wing":4,"frog":1,"closure":2,"exit":2,
            "rod":1,"lever":1,"pin":1,"stand":1,"sleeper":14}
    require(len(nodes)==len(roles)+1 and len(root["children"])==len(roles),"bad role coverage")
    counts={k:list(roles.values()).count(k) for k in set(roles.values())}
    require(counts==expect,"unreviewed role count")
    points={}
    triangles=0
    for name,role in roles.items():
        n=nodes[name]
        require(n["extras"]["component"]==role,"role changed")
        chunks=list(parts(n))
        require(len(chunks)==1,"multimaterial collision")
        v,t=chunks[0]
        require(len(v)%24==0 and len(t)==len(v)//2,"expected boxed spans")
        triangles+=len(t)
        v+=np.array(n.get("translation",[0]*3))
        points[name]=v
        if role in ("stock","wing","frog","blade","closure","exit"):
            n_top=n["extras"].get("headSpans",len(v)//24)*24
            expected={"blade":13,"frog":1}.get(role)
            if expected is not None:
                require(n_top==expected*24 and len(v)>n_top,"missing actual drive feature")
                require(v[n_top:,1].max()<=.120001,"dog above the steel underside")
            close([v[:n_top,1].min(),v[:n_top,1].max()],[.12,.18],name+" steel")
    deviations=[]
    for k,names in [("entry",["stock_branch","stock_main"]),("main",["exit_main","stock_main"]),
                    ("branch",["stock_branch","exit_branch"])]:
        p=proof["ports"][k]
        tx,_,tz=p["outward"]
        for sign,name in zip((-1,1),names):
            for delta in (-.03,.03):
                target=np.array(p["localRailTop"])+(sign*G+delta)*np.array([tz,0,-tx])*(-1 if k=="entry" else 1)
                deviations.append(float(np.linalg.norm(points[name]-target,axis=1).min()))
    close(max(deviations),0.,"port mismatch")
    require(hypot(HALF_NOSE,.03)<CUT,"nose swing blocked")
    return dict(schema="m2.b3.private-collision.v1",asset=root["extras"]["asset"],sha256=digest(data),
                roles=counts, mechanicalNodes=sum("motion" in n.get("extras",{}) for n in nodes.values()),
                sensorIds=len(root["extras"]["sensors"]),triangles=triangles,
                endpointCorners=len(deviations),maxPortErrorM=max(deviations),
                observedHeadRangeM=[.12,.18],noseSideGapM=CUT-HALF_NOSE,
                B3Zip=proof["b3"],movementAuthority="HOLD",abuseAndTransit="NOT RUN",android="NOT RUN")


def main(base, archive, target, leads=False, seats=False):
    proof = audit(base,archive)
    target.mkdir(parents=True,exist_ok=True)
    with TemporaryDirectory() as tmp:
        load_vendor(archive,tmp)
        data,roles,drift=build(proof,target,leads,seats)
        result=inspect(data,roles,proof)
        if leads:
            document,parts=read_glb(data)
            guard=next(n for n in document["nodes"] if n["name"]=="guard_branch")
            vertices=next(parts(guard))[0]+np.array(guard["translation"])
            result["branchGuide"]=verify_guard(vertices)
            result["negativeGuideCases"]=guard_negatives(vertices)
        if seats:
            result["bladeSeats"],result["negativeSeatCases"]=slide_checks(document,parts)
        result["rejectedDefaults"]=drift
        print(json.dumps(result, indent=2, sort_keys=True, allow_nan=False))


if __name__=="__main__":
    args=sys.argv[1:]
    require(len(args)==3 or (len(args)==4 and args[3] in ("--guard-leads","--slide-seats")),"expected directories and optional revision")
    main(*map(Path,args[:3]),leads=len(args)==4,seats="--slide-seats" in args[3:])
