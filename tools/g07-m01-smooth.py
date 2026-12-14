"""C2 synthetic section profile with exact continuous envelope and refusal cases."""
import argparse
import importlib.util
import json
import math
import sys
from dataclasses import asdict, dataclass
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
mod=importlib.util.spec_from_file_location("g07_envelope",ROOT/"tools/g07-m01-envelope.py")
base=importlib.util.module_from_spec(mod)
mod.loader.exec_module(base)
BASE_REF="484b890adde517c8659367345428be3400743f6f"


@dataclass(frozen=True)
class Phase:
    z0: float
    z1: float
    floor0: float
    grade0: float
    grade1: float

    def eval(self,z):
        if not self.z0 <= z <= self.z1:
            raise ValueError("outside phase")
        d=self.z1-self.z0
        t=(z-self.z0)/d
        ease=t*t*(3-2*t)
        integral=t**3-.5*t**4
        slope=self.grade0+(self.grade1-self.grade0)*ease
        floor=self.floor0+d*(self.grade0*t+(self.grade1-self.grade0)*integral)
        return floor,slope


def derive(original, peak=.219):
    # X remains at the old route from z=-91 to 44. The original final 2m
    # perpendicular turn shares the terminal height and is not re-planned here.
    start,at_turn,end=original
    if start!=[-134,-9.7,-91,"L-1"] or at_turn!=[-134,10,44,"L-1"] or end!=[-136,10,44,"L-1"]:
        raise ValueError("old axis or seam anchors changed")
    breaks=[-91,-86,-84.5,-17,-13,41.5,44]
    rise=at_turn[1]-start[1]
    # A smoothstep ramp integral equals length times mean endpoint grade.
    peak_weight=(breaks[2]-breaks[1])/2+breaks[3]-breaks[2]+(breaks[4]-breaks[3])/2
    exit_weight=(breaks[4]-breaks[3])/2+breaks[5]-breaks[4]+(breaks[6]-breaks[5])/2
    exit_grade=(rise-peak*peak_weight)/exit_weight
    if not 0<=exit_grade<=peak:
        raise ValueError("floor not monotone; extrema do not reduce to footprint endpoints")
    levels=[0,0,peak,peak,exit_grade,exit_grade,0]
    floor=start[1]
    phases=[]
    for i,z in enumerate(breaks[:-1]):
        p=Phase(z,breaks[i+1],floor,levels[i],levels[i+1])
        phases.append(p)
        floor,_=p.eval(p.z1)
    if not math.isclose(floor,at_turn[1],abs_tol=1e-12):
        raise ValueError("smooth curve changed end height")
    return phases


def evaluate(phases,z):
    for p in phases:
        if p.z0<=z<=p.z1:
            return p.eval(z)
    raise ValueError("outside profile")


def evaluate_margin(phases,lower,footprint,lower_height,rock_cut,grade_cap,
                    xy_buffer=.1,surfaces=.05,lower_ceiling=.04,grade_error=.0005):
    """
    Widen strips in projected X and Z, lower upper floor and raise lower floor
    separately by surfaces, and increase lower headroom/void height by lower_ceiling.
    These are proposed test tolerances, not measurements of construction error.
    """
    if min(xy_buffer,surfaces,lower_ceiling,grade_error)<0:
        raise ValueError("negative tolerance cannot count as safety margin")
    xlo,xhi,zlo,zhi=footprint
    xlo-=xy_buffer; xhi+=xy_buffer; zlo-=xy_buffer; zhi+=xy_buffer
    # Lower floor is an affine function over the straight crossing segment.
    if not (lower[2][0]<=xlo<xhi<=lower[1][0] and lower[1][2]==lower[2][2]):
        raise ValueError("widened crossing leaves modeled M02 straight segment")
    upper,_=evaluate(phases,zlo)
    lower_max=max(base.linear_slab_value(lower[1:3],x,0) for x in (xlo,xhi))
    worst=upper-lower_max-lower_height-2*surfaces-lower_ceiling
    max_grade=max(max(p.grade0,p.grade1) for p in phases)+grade_error
    return {"assumptions":{"planExpansionMPerSide":xy_buffer,"upperFloorDownM":surfaces,
                           "lowerFloorUpM":surfaces,"lowerRoofUpM":lower_ceiling,
                           "additionalGrade":grade_error},
            "expandedFootprintXminXmaxZminZmax":[xlo,xhi,zlo,zhi],
            "minimumRockM":worst,"rockReserveM":worst-rock_cut,
            "maximumGrade":max_grade,"gradeReserve":grade_cap-max_grade,
            "dimensionGate":"PASS" if worst>=rock_cut and max_grade<=grade_cap else "HOLD"}


def run():
    prior=base.run()
    old=prior["archived"]["points"]
    phases=derive(old)
    low=prior["M02PointsUnchanged"]
    inputs=(phases,low,prior["crossFootprintXminXmaxZminZmax"],prior["M02HeightUsedM"],
            prior["requiredNominalRockM"],prior["maxAllowedM01Grade"])
    samples=[evaluate(phases,z*.25) for z in range(-91*4,44*4+1)]
    assert all(after[0]>=before[0] for before,after in zip(samples,samples[1:]))
    analytic_max=max(max(p.grade0,p.grade1) for p in phases)
    assert math.isclose(analytic_max,max(row[1] for row in samples),abs_tol=1e-12)
    max_grade_delta=max(1.5*abs(p.grade1-p.grade0)/(p.z1-p.z0) for p in phases)
    nominal=evaluate_margin(*inputs,xy_buffer=0,surfaces=0,lower_ceiling=0,grade_error=0)
    tolerance=evaluate_margin(*inputs)
    no_fit_rock=evaluate_margin(*inputs,surfaces=.07)
    no_fit_grade=evaluate_margin(*inputs,grade_error=.0015)
    fern_after=prior["fernPlanSideClearanceM"]-tolerance["assumptions"]["planExpansionMPerSide"]
    if fern_after<prior["fernRequiredPlanClearanceM"]:
        raise ValueError("proposed tolerance crosses fern projection")
    return {"mode":"ISOLATED SMOOTH NOMINAL ENVELOPE ONLY","nominalPredecessor":BASE_REF,
            "loadedSourceRef":prior["assetArchive"],"blackBoxWestRef":prior["westB22Negative"],
            "unchangedAnchors":prior["unchangedAnchors"],"oldWestSaveIds":prior["oldWestSaveIds"],
            "axisX":old[0][0],"unchangedFinalTurn":old[-2:],
            "unchangedFlatWestM":5,"floorModel":"piecewise integrated cubic smoothstep grade; floor C2, grade C1",
            "phases":[asdict(p) for p in phases],"samples":{"spacingM":.25,"count":len(samples),
                "maxGrade":max(row[1] for row in samples),"analyticMaxGrade":analytic_max,
                "analyticMaxGradeChangePerM":max_grade_delta},
            "M02Unchanged":low,"fernProjectedClearanceAfterPlanExpansionM":fern_after,
            "fernRequiredM":prior["fernRequiredPlanClearanceM"],"nominal":nominal,"tolerance":tolerance,
            "refusalCases":{"seventyMmEachFloor":no_fit_rock,"gradeErrorPoint15PercentagePoints":no_fit_grade},
            "physicalM01Connection":"HOLD","productionCutChanged":False,"formalExcavation":False,
            "actualRockOrCollisionOrSaveTest":"NOT RUN"}


if __name__=="__main__":
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--verify-receipt",type=Path)
    args=cli.parse_args()
    payload=json.dumps(run(),ensure_ascii=False,indent=2)+"\n"
    if args.verify_receipt:
        if args.verify_receipt.read_text()!=payload:
            raise SystemExit("receipt differs")
    else:
        print(payload,end="")
