"""G07 design recovery gate: validates a variant without modifying world files."""
import argparse
import hashlib
import json
import math
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "docs/g07-v23-source"
ASSET = "f2d695ef7d68a0428661fa8247d57e0a26652a4d"
SURVEY = "941ece3a3fd5046b20cb691bd312116d31c0ecad"
ARCHIVE = "174a38bac53ab9fcf266a31ee341d40f0c706e2a"


def upstream(sha, path):
    return json.loads(subprocess.check_output(["git", "-C", str(ROOT), "show", f"{sha}:{path}"]))


def original(path):
    data = (SRC / path).read_bytes()
    archived = subprocess.check_output(
        ["git", "-C", str(ROOT), "show", f"{ARCHIVE}:docs/g07-v23-source/{path}"]
    )
    if hashlib.sha256(data).digest() != hashlib.sha256(archived).digest():
        raise ValueError(f"source modified: {path}")
    return json.loads(data)


def unique(rows, key):
    result = {r[key]: r for r in rows}
    if len(result) != len(rows):
        raise ValueError(f"duplicate {key}")
    return result


def totals(items, registry):
    return sum(registry[r["model"]] for r in items)


def budget_rows(vignettes, registry):
    for v in vignettes:
        budget, items = v["resourceBudget"], v["items"]
        cap = budget["maxTriangles"]
        actual = totals(items, registry)
        remaining = list(enumerate(items))
        removed = []
        if actual > cap:
            # Retain all traffic classes, structural pieces, and primary items.
            # Remove highest-triangle non-solid secondary/details only as much as needed.
            for i, r in sorted(
                enumerate(items), key=lambda pair: (-registry[pair[1]["model"]], pair[0])
            ):
                if r["componentClass"] != "decor" or r["solid"] or r["role"] not in {"secondary", "detail"}:
                    continue
                remaining = [(j, item) for j, item in remaining if i != j]
                removed.append(i)
                if totals([item for _, item in remaining], registry) <= cap:
                    break
        effective = [r for _, r in remaining]
        after = totals(effective, registry)
        counts = {
            "exactTriangles": after,
            "maxTriangles": cap,
            "modelCount": len(effective),
            "decorCount": sum(r["componentClass"] == "decor" for r in effective),
            "solidColliderCount": sum(r["solid"] for r in effective),
            "walkableSupportCount": sum(r["solid"] and r["componentClass"] == "walkable_traffic" for r in effective),
        }
        yield {
            "id": v["id"], "oldExact": budget["exactTriangles"], "computedBefore": actual,
            "originalCountMatches": budget["exactTriangles"] == actual, "ceiling": cap,
            "discardedDetailIndices": removed, "keepItemIndices": [i for i, _ in remaining],
            "proposedBudget": counts, "budgetGate": "PASS" if after <= cap else "HOLD",
            "visualReview": "NOT RUN" if removed else "UNCHANGED",
        }


def grade(points):
    grades = []
    for a, b in zip(points, points[1:]):
        span = math.hypot(b[0] - a[0], b[2] - a[2])
        dy = abs(b[1] - a[1])
        if not span and dy:
            raise ValueError("non-lift edge has vertical segment")
        if not span:
            raise ValueError("non-lift edge contains repeated/stationary geometry")
        grades.append(dy / span)
    return max(grades)


def endpoints(p, start, end):
    return p[0] == start and p[-1] == end


def correction(e, start, end):
    p = e["waypoints"]
    label = e["id"]
    if label == "C01-E-PORTAL":
        if not endpoints(list(reversed(p)), start, end):
            raise ValueError("C01 archive is no longer an exact reverse")
        return list(reversed(p)), "reverse exact source sample; no excavation shift"
    if label == "C18-SAFETY-RETURN":
        return [start, [-130, -9, 112, "L-1"], [-100, 2, 96, "L-1"], end], \
            "design-only dogleg from actual deep node; avoid shared M04 tail"
    if label == "C19-SECRET-EXIT":
        return p[:-1] + [end], "design-only exit slants to canonical south node"
    if label == "M04-EAST-RETURN":
        return p[:-1] + [end], "design-only redirect to canonical deep node; no move at old mine start"
    return p, None


def route_rows(spec, patch):
    ends = unique(spec["trafficNetwork3D"]["nodes"], "id")
    edge_by_id = unique(spec["trafficNetwork3D"]["connections"], "id")
    by_patch = unique(patch["studioAreaPatch"]["ways"] + patch["studioAreaPatch"]["passages"], "id")
    tiers = unique(spec["fiveTierTrafficSystem"], "tier")
    if {key.lower() for key in edge_by_id} != set(by_patch):
        raise ValueError("one-to-one model/patched edge mismatch")
    for e in edge_by_id.values():
        start, end = (ends[e[k]]["coords"] for k in ("from", "to"))
        p0 = e["waypoints"]
        # Spec and sample can differ in orientation or position; retain both and
        # compare them, never quietly let the purported patch override the spec.
        patch_points = by_patch[e["id"].lower()]["points"]
        p, change = correction(e, start, end)
        tier = tiers[e["tier"]]
        cap = min(e["maxSlope"], tier["maxSlope"])
        islift = e["layoutKind"] == "lift"
        max_grade = None if islift else grade(p)
        report = {
            "id": e["id"], "from": e["from"], "to": e["to"], "before": p0, "archivePatch": patch_points,
            "expectedFrom": start, "expectedTo": end, "after": p, "change": change,
            "endpointGateBefore": endpoints(p0, start, end),
            "endpointGate": endpoints(p, start, end), "width": e["widthM"],
            "minimumWidth": tier["widthM"], "maxGrade": max_grade,
            "allowedGrade": None if islift else cap, "physicalTraversal": "NOT RUN",
            "geometryGate": "PASS",
        }
        if not report["endpointGate"] or e["widthM"] < tier["widthM"] or (
            max_grade is not None and max_grade > cap + 1e-9
        ):
            report["geometryGate"] = "HOLD"
        if islift:
            report["physicalGateNote"] = "separate shaft and lower/upper landing walk; do not edit shaft into road"
        if report["change"] and not report["endpointGate"]:
            raise ValueError(f"proposed endpoint correction failed: {e['id']}")
        yield report


def anchor_rows(spec, survey, routes):
    measured = unique(survey["rows"], "id")
    anchors = unique(spec["existingMineSurvey"]["anchors"], "id")
    actual_routes = {key: next(r for r in routes if r["id"].startswith(key + "-"))
                     for key in ("M01", "M02", "M03", "M04")}
    required = {
        "ore-line-west": ("M01", "keep both old stable region IDs at west seam"),
        "miners-loop-sw": ("M02", "actual endpoint is prism-atrium; preserve legacy label and point; confirm ownership before isolated physical test"),
        "vault-link-west": ("M03", "keep both old stable region IDs; prove dry/wet transition and wet save"),
        "ore-line-east": ("M04", "test moving mine lift swept clearance and return; anchor is near station"),
    }
    if set(measured) != set(anchors) or set(required) != set(anchors):
        raise ValueError("archive and exact B19 anchors differ")
    for key, a in anchors.items():
        edge, note = required[key]
        m = measured[key]
        if m["coords"] != a["coords"] or actual_routes[edge]["after"][0] != a["coords"] or not m["exactStand"]:
            raise ValueError(f"legacy anchor drift {key}")
        yield {"anchor": key, "edge": edge, "coords": a["coords"], "declaredOldFeature": a["featureId"],
               "measuredOldFeature": m["actualIdentifiedFeature"], "featureMatch": m["featureMatch"],
               "existingStand": "PASS (B19)", "newConnection": "NOT RUN", "required": note}


def cross_section_hold(routes, spec, patch):
    by_id = unique(routes, "id")
    main = by_id["M01-MAIN-SEAM"]["after"]
    branch = by_id["M02-ABANDONED-BRANCH"]["after"]
    upper_start, upper_end = main[:2]
    lower_start, lower_end = branch[1:3]
    x, z = upper_start[0], lower_start[2]
    if upper_end[0] != x or lower_end[2] != z:
        raise ValueError("update cross-section test if the two axis-aligned routes are redesigned")
    def floor(a, b, axis, cross):
        t = (cross - a[axis]) / (b[axis] - a[axis])
        if not 0 <= t <= 1:
            raise ValueError("no planar crossing in source")
        return a[1] + t * (b[1] - a[1])
    upper = floor(upper_start, upper_end, 2, z)
    lower = floor(lower_start, lower_end, 0, x)
    passages = unique(patch["studioAreaPatch"]["passages"], "id")
    height = passages["m02-abandoned-branch"]["height"]
    threshold = spec["rockShellIntegrity"]["minRoofThicknessM"]["overpassRockBridge"]
    gap = upper - (lower + height)
    return {"edgePair": ["M01", "M02"], "crossingXZ": [x, z], "upperFloorM": upper,
            "lowerFloorM": lower, "lowerNominalTunnelHeightM": height,
            "centerlineRockThicknessM": gap, "declaredMinRockThicknessM": threshold,
            "gate": "HOLD" if gap < threshold else "FULL_WIDTH_SECTION_REQUIRED",
            "capsuleOrRuntime": "NOT RUN"}


def run():
    spec = original("specs/g07-volumetric-architecture.json")
    patch = original("examples/02-studio-forge-constructible-project.json")
    recipes = original("recipes/g07-volumetric-vignettes.json")
    stock = upstream(ASSET, "src/resources/e09-data.json")
    rows = upstream(ASSET, "src/resources/e10b-approved.json")["rows"]
    stock = [{"id": f"qtn:{name}:{r['name']}", "triangles": r["triangles"]}
             for name, pack in stock.items() for r in pack["models"] if r["approved"]]
    reg = {key: row["triangles"] for key, row in unique(stock + rows, "id").items()}
    if (len(stock), len(rows), len(reg)) != (15, 68, 83):
        raise ValueError("expected the pinned approved 15+68 inventory")
    if not all(type(x) is int and x > 0 for x in reg.values()):
        raise ValueError("missing or malformed upstream triangle count")
    survey = upstream(SURVEY, "checks/g07-mine-survey/live.json")
    budgets = list(budget_rows(recipes["vignettes"], reg))
    route = list(route_rows(spec, patch))
    anchors = list(anchor_rows(spec, survey, route))
    if (len(spec["trafficNetwork3D"]["nodes"]), len(route), len(budgets), len(anchors)) != (22,34,36,4):
        raise ValueError("scope changed")
    for row in budgets:
        if row["ceiling"] != row["proposedBudget"]["maxTriangles"]:
            raise ValueError("changed declared budget ceiling")
    return {"mode": "ISOLATED DESIGN ONLY", "archive": ARCHIVE, "assets": ASSET, "survey": SURVEY,
            "registryCount": len(reg), "route": route, "budgets": budgets, "anchors": anchors,
            "crossSection": cross_section_hold(route, spec, patch),
            "physicalTests": "NOT RUN", "mayConstruct": False}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--verify-receipt", type=Path)
    args = parser.parse_args()
    result = json.dumps(run(), ensure_ascii=False, separators=(",", ":")) + "\n"
    if args.verify_receipt:
        if args.verify_receipt.read_text() != result:
            raise SystemExit("stored receipt differs from remote-pinned recomputation")
    else:
        print(result, end="")
