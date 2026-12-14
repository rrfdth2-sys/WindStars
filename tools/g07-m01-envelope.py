"""Evaluate an isolated M01 vertical-profile candidate; never loads a game map."""
import argparse
import itertools
import json
import math
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
G07 = "174a38bac53ab9fcf266a31ee341d40f0c706e2a"
WEST = "9e4ac28bb3abf0803aeecffa11f6caed86bb2380"
B22 = "4b636ce108f1f8f1c4d8f3f10880e16dfe660dc3"


def read_git(ref, file):
    return json.loads(subprocess.check_output(["git", "-C", str(ROOT), "show", f"{ref}:{file}"]))


def grade(points):
    return max(abs(b[1] - a[1]) / math.hypot(b[0]-a[0], b[2]-a[2]) for a,b in zip(points, points[1:]))


def section_xz(main, branch, upper_half, lower_half):
    """Exact rectangular overlap for these orthogonal, straight XZ sections."""
    x = main[0][0]
    z = branch[1][2]
    if not (all(a[0] == x for a in main[:-1]) and branch[2][2] == z):
        raise ValueError("guard is specific to an orthogonal crossing")
    bounds = [x-upper_half,x+upper_half,z-lower_half,z+lower_half]
    if not (branch[2][0] <= bounds[0] <= bounds[1] <= branch[1][0]
            and main[0][2] <= bounds[2] <= bounds[3] <= main[-2][2]):
        raise ValueError("crossing extends past a straight section; perform a different envelope derivation")
    return bounds


def linear_slab_value(points, p, axis):
    for a,b in zip(points, points[1:]):
        if min(a[axis], b[axis]) <= p <= max(a[axis], b[axis]) and a[axis] != b[axis]:
            t = (p-a[axis])/(b[axis]-a[axis])
            return a[1]+(b[1]-a[1])*t
    raise ValueError("outside projected section")


def evaluate(main, branch, section, lower_height, tier_cap, min_rock):
    x_min,x_max,z_min,z_max=section
    # Add all vertical-profile kinks inside the footprint, so affine extrema
    # between kinks are not incorrectly approximated by a coarse sample grid.
    xs=sorted({x_min, x_max, *(p[0] for p in branch[1:3] if x_min<p[0]<x_max)})
    zs=sorted({z_min, z_max, *(p[2] for p in main if z_min<p[2]<z_max)})
    cells=[]
    for x,z in itertools.product(xs,zs):
        upper=linear_slab_value(main,z,2)
        lower=linear_slab_value(branch[1:3],x,0)
        cells.append([x,z,upper-lower-lower_height])
    min_at=min(cells,key=lambda r:r[2])
    worst=grade(main)
    return {"points":main, "criticalLocationsXZAndGapM": cells, "minimumNominalRockM":min_at[2],
            "criticalXZ":min_at[:2], "maxSegmentGrade":worst,
            "validGrade":worst<=tier_cap, "validNominalRock":min_at[2]>=min_rock,
            "dimensionGate":"PASS" if worst<=tier_cap and min_at[2]>=min_rock else "HOLD"}


def candidate(points, flat_m, plateau_y):
    a,b,c=points
    return [a,[a[0],a[1],a[2]+flat_m,a[3]],[a[0],plateau_y,-18,a[3]],
            [a[0],plateau_y,-14,a[3]],b,c]


def run():
    spec=read_git(G07,"docs/g07-v23-source/specs/g07-volumetric-architecture.json")
    patch=read_git(G07,"docs/g07-v23-source/examples/02-studio-forge-constructible-project.json")
    west=read_git(WEST,"checks/g07-west/negative.json")
    layout=read_git(B22,"src/cartography/world.json")
    by_id={e["id"]:e for e in spec["trafficNetwork3D"]["connections"]}
    main,branch=by_id["M01-MAIN-SEAM"],by_id["M02-ABANDONED-BRANCH"]
    rock=spec["rockShellIntegrity"]["minRoofThicknessM"]["overpassRockBridge"]
    passage=next(row for row in patch["studioAreaPatch"]["passages"] if row["id"]=="m02-abandoned-branch")
    assert passage["points"]==branch["waypoints"]
    old_points={a["id"]:a["coords"] for a in spec["existingMineSurvey"]["anchors"]}
    assert west["anchor"]==old_points["ore-line-west"]==main["waypoints"][0]
    assert west["normalSaveUntouched"] and west["newConnection"]=="HOLD"
    assert len({a["region"] for a in west["oldBoundary"]})==2
    assert branch["waypoints"][0]==old_points["miners-loop-sw"]
    proposed=candidate(main["waypoints"],5,5.18)
    section=section_xz(proposed,branch["waypoints"],main["widthM"]/2,branch["widthM"]/2)
    tier=next(t for t in spec["fiveTierTrafficSystem"] if t["tier"]==main["tier"])
    inputs=(branch["waypoints"],section,passage["height"],min(tier["maxSlope"],main["maxSlope"]),rock)
    fern=next(f for f in layout["features"] if f["id"]=="fern-descent")
    # Static horizontal minimum on the overlap in z; this is a strip envelope
    # only. No assertion about branches/walls outside this footprint is made.
    if not (len(fern["points"])==2 and fern["points"][0][0]==fern["points"][1][0] and
            proposed[0][2]<=fern["points"][0][2]<fern["points"][1][2]<=proposed[-2][2]):
        raise ValueError("rederive clearance after fern centerline change")
    clearance=abs(fern["points"][0][0]-proposed[0][0])-(fern["width"]+main["widthM"])/2
    return {"mode":"ISOLATED NOMINAL CROSS SECTION ONLY","assetArchive":G07,"westB22Negative":WEST,
            "unchangedAnchors":old_points,"oldWestSaveIds":sorted({a["region"] for a in west["oldBoundary"]}),
            "crossFootprintXminXmaxZminZmax":section,"M02PointsUnchanged":branch["waypoints"],
            "M02HeightUsedM":passage["height"],"requiredNominalRockM":rock,"maxAllowedM01Grade":inputs[-2],
            "archived":evaluate(main["waypoints"],*inputs),
            "proposed":evaluate(proposed,*inputs),
            "controls": {"tooLowCrest":evaluate(candidate(main["waypoints"],5,4.80),*inputs),
                         "sixMeterFlatTooSteep":evaluate(candidate(main["waypoints"],6,5.18),*inputs)},
            "fernPlanSideClearanceM":clearance,"fernRequiredPlanClearanceM":9,
            "runtimeCollisionOrSaveOnProposed":"NOT RUN","physicalM01Connection":"HOLD",
            "formalExcavation":False}


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--verify-receipt",type=Path)
    args=cli.parse_args()
    data=json.dumps(run(),ensure_ascii=False,indent=2)+"\n"
    if args.verify_receipt:
        if args.verify_receipt.read_text()!=data:
            raise SystemExit("receipt differs")
    else:
        print(data,end="")
