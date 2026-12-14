#!/usr/bin/env python3
"""Forge offline work order over E10-B. No new catalogue, installer or promotion path."""
import argparse
from collections import Counter, defaultdict
from contextlib import redirect_stdout
import importlib.util
import io
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
from time import perf_counter, time_ns
from zipfile import BadZipFile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent


def module(name):
    spec = importlib.util.spec_from_file_location(name, HERE / ("e10b-" + name + ".py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


imp, prod, routing = (module(n) for n in ("incremental", "production", "review-routing"))
need, encode, sha, read, digest = imp.need, imp.encode, imp.sha, imp.audited_json, imp.intake.hashfile
ID = imp.norm.KEY
BATCH = re.compile("[a-z][a-z0-9-]{0,47}")
CHECKS = {
    "static": ["surface-fit", "material", "LOD"],
    "structural": ["bearing-path", "clearance", "continuity", "Rapier-contact"],
    "interior": ["foundation", "entry", "camera", "cold-restore"],
    "interactive": ["anchor", "moving-collision", "repeated-input", "cold-restore"],
    "mechanical": ["support", "independent-states", "interlock", "Rapier-load"],
}
ERRORS = (KeyError, ValueError, IndexError, OSError, TypeError, BadZipFile, OverflowError,
          AttributeError, RuntimeError, subprocess.SubprocessError)


def elapsed(t):
    return round(1000 * (perf_counter() - t), 3)


def safe_dir(path):
    need(not path.is_symlink(), "redirected workspace")
    path.mkdir(mode=0o700, exist_ok=True)
    return path


def classify(reason):
    reason = reason.lower()
    for key, terms in (
        ("origin", ("license", "cc0", "publisher", "namespace", "provenance")),
        ("budget", ("budget", "oversized", "triangles", "density")),
        ("contact", ("collision", "collider", "floor", "footing", "proxy")),
        ("placement", ("anchor", "scale", "pivot", "size")),
        ("material", ("alpha", "material", "albedo", "pbr")),
        ("interaction", ("animated", "skin", "interaction", "mechanic")),
        ("revision", ("revisionof", "source changed", "conflict")),
    ):
        if any(t in reason for t in terms):
            return key
    return "format-or-dependency"


def hold(row, reason, category=None):
    row.update(status="HOLD", reason=str(reason)[:520], category=category or classify(str(reason)))
    return row


def proof(row, origin, stage, verified):
    # Never trust a cache hit in the upstream adapter to establish that today's
    # source objects are still intact and that all their paths stay local.
    need(row["runtimeApproved"] is False and row["license"] == origin["license"] == "CC0-1.0"
         and row["sourceSetSha256"] == origin["sourceSetSha256"]
         and row["sourceSha256"] == origin["sourceSha256"], "wrong source or license")
    if "normalizedArtifact" in origin:
        name = origin["licenseSha256"]
        need(imp.HEX.fullmatch(name) and not (stage / "licenses").is_symlink(), "unsafe license evidence path")
        prod.verified(stage / "licenses" / name, name, 65536)
    else:
        pinned = next((pin for pin in imp.intake.PINS["packs"] if pin["key"] == row["pack"]), None)
        need(pinned and pinned["sha256"] == origin["archiveSha256"] and
             pinned["licenseSha"] == origin["licenseSha256"] and pinned["author"] == origin["author"]
             and pinned["origin"] == origin["publisher"], "unverified E10-B publisher or license")
    preview = row["preview"]
    need(prod.MODEL.fullmatch(preview["path"]) and
         preview["sha256"] == origin.get("normalizedArtifact", preview["sha256"]), "bad normalized path or revision")
    need(row["id"].startswith(row["pack"] + ":"), "mismatched namespace")
    for part in ("models", "objects"):
        need(not (stage / part).is_symlink(), "redirected stage")
    model = prod.verified(stage / preview["path"], preview["sha256"], imp.MAX_ENTRY)
    doc = imp.read_json(model)
    used = set()
    for obj in doc["buffers"] + doc.get("images", []):
        uri = obj["uri"]
        name = uri.removeprefix("../objects/")
        need(uri == "../objects/" + name and re.fullmatch(r"[a-f0-9]{64}\.(bin|png|jpg)", name),
             "unexpected object reference")
        used.add(name)
    need(used == set(row["artifactObjects"]), "incomplete object closure")
    for name in used:
        if name not in verified:
            f = stage / "objects" / name
            need(f.is_file() and not f.is_symlink() and f.stat().st_size <= imp.MAX_ENTRY
                 and digest(f) == name.split(".")[0], "missing or changed dependency " + name)
            verified[name] = f.stat().st_size
    need(len(model) + sum(verified[k] for k in used) == row["artifactBytes"], "wrong artifact byte count")
    need({(f["sha256"], f["bytes"]) for f in origin["sourceFiles"]}
         == {(name.split(".")[0], verified[name]) for name in used}, "dependency/source receipt mismatch")
    return routing.lane(row, 4)


def groups(entries):
    result = defaultdict(set)
    for ident, values in entries:
        for v in values:
            result[v].add(ident)
    return {k: sorted(s) for k, s in sorted(result.items()) if len(s) > 1}


def optional(stage, selected, rows, plan, run, times):
    # Small, temporary projections; only hash-verified selected bytes. Do not
    # save a duplicate copy of the inventory, nor re-use stale render receipts.
    with tempfile.TemporaryDirectory(dir=run) as temp:
        tmp = Path(temp)
        for name in ("objects", "models"):
            (tmp / name).mkdir()
        for r in selected:
            for name in [r["preview"]["path"], *("objects/" + a for a in r["artifactObjects"])]:
                if not (tmp / name).exists():
                    shutil.copyfile(stage / name, tmp / name)
        (tmp / "index.json").write_bytes(encode({"schema": "windstars.e10b.stage.1", "rows": selected}))
        ids = [r["id"] for r in selected]
        for step in ("preview", "lod", "lodVisual"):
            if not (plan.get(step) or (step == "lodVisual" and plan.get("preview") and plan.get("lod"))):
                continue
            todo = [i for i in ids if rows[i]["status"] != "HOLD" and
                    (step == "preview" or (step == "lod" and rows[i]["lodEligible"]) or
                     (step == "lodVisual" and rows[i].get("lod", {}).get("file")))]
            if not todo:
                continue
            start = perf_counter()
            try:
                target = run / step
                cmd = {"preview": ["tools/e10b-render.mjs", tmp, target, "--asset-batch"],
                       "lod": ["tools/e10b-lod.mjs", tmp, target, *todo],
                       "lodVisual": ["tests/e10b-lod.mjs", tmp, run / "lod"]}[step]
                with (run / (step + ".log")).open("xb") as log:
                    p = subprocess.run(["node", *cmd], cwd=ROOT, stdout=log, stderr=log, timeout=300)
                need(p.returncode == 0 or (step == "preview" and p.returncode == 1 and
                                            (target / "visual.json").exists()), "process failed; inspect " + step + ".log")
                if step == "preview":
                    result = read(target / "visual.json")
                    need(result["catalogSha256"] == digest(tmp / "index.json") and
                         result["subset"] is True, "wrong visual catalog")
                    for rec in result["rejects"]:
                        hold(rows[rec["id"]], rec["reason"], "render")
                    for rec in result["verified"]:
                        need(re.fullmatch("[a-f0-9]{24}\\.webp", rec["path"]) and
                             digest(target / "thumbs" / rec["path"]) == rec["sha256"], "bad thumbnail")
                        rows[rec["id"]][step] = {k: rec[k] for k in ("sha256", "path", "pixels", "tris", "drawCalls")}
                    need({x["id"] for x in result["rejects"] + result["verified"]} == set(todo),
                         "incomplete render results")
                elif step == "lodVisual":
                    result = read(run / "lod/lod-visual.json")
                    need({x["id"] for x in result["checks"]} == set(todo), "incomplete comparison")
                    for rec in result["checks"]:
                        rows[rec["id"]][step] = rec
                        if not rec["review"].startswith("two-view diagnostic passed"):
                            hold(rows[rec["id"]], rec["review"], "lodVisual")
                else:
                    report = read(target / "lod.json")
                    need({x["id"] for x in report["rows"]} == set(todo), "incomplete LOD results")
                    for rec in report["rows"]:
                        need(rec["runtimeApproved"] is False, "unexpected promotion")
                        rows[rec["id"]][step] = rec
                        if "file" in rec:
                            need(re.fullmatch("[a-f0-9]{24}\\.glb", rec["file"]) and
                                 digest(target / rec["file"]) == rec["sha256"], "bad LOD output")
                        elif not rec.get("keptSource", "").startswith("bounded reduction under 8%"):
                            hold(rows[rec["id"]], rec.get("keptSource", "unknown LOD error"), step)
            except ERRORS as exc:
                for i in todo:
                    if rows[i]["status"] != "HOLD":
                        hold(rows[i], str(exc), step)
            times[step] = elapsed(start)


def run_batch(plan, base, home, run, receipt):
    times = receipt["ms"]
    t = perf_counter()
    archive = "zip" in plan
    profile = plan.get("profile", "review")
    config = imp.policy_for(profile, plan.get("policy"))
    receipt["limits"] = config
    roles = plan.get("roles", {})
    rows = receipt["items"]
    def candidate(i):
        return {"id": i, "runtimeApproved": False, "status": "REVIEW",
                "profile": roles.get(i, plan["role"]), "scope": plan["scope"]}
    if archive:
        path = base / plan["zip"]
        stage = safe_dir(home / "normalized")
        imported = imp.merge(path, stage, profile, plan.get("source"), plan.get("policy"))
        (run / "import.json").write_bytes(encode(imported))
        events = {entry["id"]: entry for entry in imported["commits"] + imported["reused"]}
        ids = list(events)
        for q in imported["quarantine"]:
            # A rejected update must never fall back to the old active ID.
            row = candidate(None)
            row.update(rawKey=q["key"], ordinal=q["row"])
            rows.append(hold(row, q["reason"]))
        receipt["ingest"] = {k: imported[k] for k in
                             ("provided", "healthyCommitted", "unchangedReused", "quarantined", "archiveSha256")}
        evidence = stage / "state.json"
        times["intake"] = elapsed(t)
        if not ids:
            return
    else:
        stage = base / plan["stage"]
        evidence = base / plan["evidence"]
        ids = plan["ids"]
        need(not stage.is_symlink() and not (stage / "index.json").is_symlink() and
             digest(stage / "index.json") == plan["indexSha256"],
             "normalized inventory fingerprint changed")
        receipt["ingest"] = {"provided": len(ids), "normalizedInventoryReadOnly": True,
                             "indexSha256": plan["indexSha256"]}
        times["intake"] = elapsed(t)
    t = perf_counter()
    index = read(stage / "index.json")
    need(index["schema"] == "windstars.e10b.stage.1" and len(set(ids)) == len(ids),
         "invalid inventory or duplicate selection")
    by_id = {r["id"]: r for r in index["rows"]}
    need(len(by_id) == len(index["rows"]), "duplicate inventory key")
    evidence_doc = read(evidence)
    if evidence_doc.get("schema") == imp.STATE_SCHEMA:
        need(imp.projection(evidence_doc, stage) == (stage / "index.json").read_bytes(),
             "incremental state differs from normalized index")
    origins = dict(prod.official_provenance(index, evidence_doc))
    receipt.update(sourceEvidenceSha256=digest(evidence), inventorySha256=digest(stage / "index.json"))
    approved = {a["id"]: a for a in read(ROOT / "src/resources/e10b-approved.json")["rows"]}
    decisions = {}
    holds = {d["id"]: d for d in read(HERE / "e10b-production-reviews.json")["rows"] if d["decision"] == "hold"}
    if plan.get("review"):
        ledger = read(base / plan["review"])
        need(ledger["schema"] == "windstars.e10b.production-review.1", "invalid review")
        decisions = {d["id"]: d for d in ledger["rows"]}
        need(len(decisions) == len(ledger["rows"]), "ambiguous review")
        receipt["reviewSha256"] = sha(encode(ledger))
    selected, reviewed, seen = [], [], {}
    table = {}
    for i in ids:
        item = candidate(i)
        table[i] = item
        rows.append(item)
        try:
            need(i in by_id and i in origins and ID.fullmatch(i), "missing asset or provenance")
            row, origin = by_id[i], origins[i]
            if evidence_doc.get("schema") == imp.STATE_SCHEMA:
                original = evidence_doc["assets"][i]["current"]["provenance"]
                origin["originalFileSha256"] = original["fileSha256"]
                if archive:
                    item["intakeCause"] = events[i]["cause"]
            else:
                origin["originalFileSha256"] = origin["sourceSha256"]
            item["source"] = origin
            lane = proof(row, origin, stage, seen)
            imp.budget(row, config)
            role = item["profile"]
            decision = holds.get(i) or decisions.get(i)
            item.update(geometry=row["geometrySha256"], triangles=row["triangles"],
                        materials=[m["name"] for m in row["materials"]], bytes=row["artifactBytes"],
                        textures=[v["sha256"] for v in row["textures"]], primitives=row["primitiveDraws"],
                        textureMaxEdge=max((max(v["pixels"]) for v in row["textures"]), default=0),
                        dimensions=row["bounds"], units=row["unitBasis"], anchor=row["pivot"],
                        candidateCollision=row["collision"] if role == "static" and lane not in (5, 6, 8)
                        else {"kind": "manual-review"}, checks=CHECKS[role], lane=routing.LANES[lane],
                        lodEligible=(role == "static" and lane not in (4, 5, 6, 8) and
                                     row["triangles"] >= 950 and row["category"] in ("岩石","植被","家具","装饰")),
                        requestFingerprint=sha(encode([receipt["tools"], receipt["environment"], row, origin, decision, config, role,
                                                       plan["scope"], plan.get("preview"), plan.get("lod")])))
            if i in prod.OLD or i in approved:
                item["protectedReferenceOnly"] = ("E09" if i in prod.OLD else approved[i]["fingerprint"])
            if decision and decision["decision"] == "hold":
                hold(item, decision["reason"], "authored-hold")
                continue
            if role != "static" or lane in (5, 6, 8):
                item["manualSpecialist"] = True
            if decision and decision["decision"] == "test" and role == "static":
                need(i not in prod.OLD, "protected E09 model; cannot reassign review")
                reviewed.append(decision)
            item.update(category="scene-evidence", reason="Art, role and real host checks required; no approval transfer")
            selected.append(row)
        except ERRORS as e:
            hold(item, e)
    times["sourceClosure"] = elapsed(t)
    if reviewed:
        t = perf_counter()
        subset = run / "review.json"
        subset.write_bytes(encode({**ledger, "rows": reviewed}))
        info = io.StringIO()
        with redirect_stdout(info):
            result = prod.stage_assets(stage, evidence, subset, safe_dir(home / "adapted"))
        receipt["adaptation"] = imp.read_json(info.getvalue())
        for reject in result["quarantined"]:
            hold(table[reject["id"]], reject["reason"])
        for adapted in result["rows"]:
            i = adapted["id"]
            table[i].update(status="LOCAL_TEST", adaptation={k: adapted[k] for k in
                            ("fingerprint", "anchor", "role", "lod", "colliders", "placementScale", "dimensions")})
        times["adaptation"] = elapsed(t)
    good = [r for r in selected if table[r["id"]]["status"] != "HOLD"]
    receipt["shared"] = {
        "geometry": groups((r["id"], [r["geometrySha256"]]) for r in good),
        "texture": groups((r["id"], [t["sha256"] for t in r["textures"]]) for r in good),
        "materialFactors": groups((r["id"], [sha(encode(m)) for m in r["materials"]]) for r in good),
        "dependencyObjects": len(seen), "dependencyBytes": sum(seen.values())}
    if good and (plan.get("preview") or plan.get("lod")):
        sum_bytes = sum(r["artifactBytes"] for r in good)
        need(sum_bytes <= 450 * 1024 * 1024 and len(good) <= 60,
             "select at most 60 preview/LOD items and 450 MiB of referenced bytes per batch")
        optional(stage, good, table, plan, run, times)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("plan", type=Path)
    parser.add_argument("cache", type=Path)
    args = parser.parse_args()
    start = perf_counter()
    plan = read(args.plan)
    need(plan["schema"] == "windstars.forge.asset-batch.1" and BATCH.fullmatch(plan["batch"])
         and plan["role"] in CHECKS and isinstance(plan.get("roles", {}), dict)
         and all(ID.fullmatch(k) and v in CHECKS for k, v in plan.get("roles", {}).items())
         and all(isinstance(plan.get(key, False), bool) for key in ("preview", "lod")),
         "bad batch schema, role or option")
    imp.validate_text(plan["scope"], 140)
    common = {"schema", "batch", "role", "roles", "scope", "review", "profile", "policy", "lod", "preview"}
    if "zip" in plan:
        need(set(plan) <= common | {"source", "zip"}, "wrong ZIP options")
    else:
        need(set(plan) <= common | {"stage", "evidence", "ids", "indexSha256"}
             and isinstance(plan["ids"], list) and 0 < len(plan["ids"]) <= imp.MAX_ROWS
             and all(ID.fullmatch(i) for i in plan["ids"]), "invalid inventory selection")
    outside = args.cache.resolve()
    need(not outside.is_relative_to(ROOT) and not args.cache.is_symlink()
         and not any((p / ".git").is_file() or (p / ".git" / "HEAD").exists()
                     for p in [outside, *outside.parents]), "cache must be outside a checkout")
    outside.mkdir(parents=True, exist_ok=True)
    home = outside / ("forge-" + plan["batch"])
    owner = home / ".forge-asset-batch"
    if home.exists():
        need(not home.is_symlink() and not owner.is_symlink() and owner.is_file()
             and owner.read_text() == plan["schema"], "not a Forge asset batch cache")
    else:
        home.mkdir(mode=0o700)
        with owner.open("x") as f:
            f.write(plan["schema"])
    runs = safe_dir(home / "runs")
    run = Path(tempfile.mkdtemp(dir=runs, prefix=str(time_ns()) + "-"))
    receipt = {"schema": "windstars.forge.asset-batch-result.1", "batch": plan["batch"],
               "scope": plan["scope"], "planSha256": sha(encode(plan)), "items": [], "ms": {},
               "runtimeNewApproved": 0, "game": "NOT RUN", "android": "NOT RUN",
               "gpuUtilization": "UNKNOWN", "tokenCount": "UNKNOWN", "quota": "UNKNOWN",
               "environment": {"python": sys.version.split()[0], "pillow": prod.PIL_VERSION,
                               "node": subprocess.check_output(["node","-v"], text=True).strip()},
               "tools": {p.relative_to(ROOT).as_posix(): digest(p) for p in [
                   *HERE.glob("e10b-*.py"), HERE / "e10b-lod.mjs", HERE / "forge.mjs",
                   HERE / "e10b-render.mjs", HERE / "e10b-review.mjs", ROOT / "studio/e10b-review.mjs",
                   ROOT / "studio/e10b-review.html", ROOT / "tests/e10b-lod.mjs", HERE / "e10b-s6-review.json",
                   ROOT / "src/resources/e10b-approved.json", ROOT / "src/resources/e09-data.json",
                   HERE / "e10b-production-reviews.json", HERE / "e10b-pins.json", ROOT / "package-lock.json"]}}
    try:
        with (home / ".batch.lock").open("x") as lock:
            lock.write("Only clear after verifying no active Forge batch.\n")
        try:
            run_batch(plan, args.plan.parent, home, run, receipt)
        finally:
            (home / ".batch.lock").unlink()
    except ERRORS as e:
        receipt["failure"] = str(e)[:520]
    receipt["ms"]["total"] = elapsed(start)
    receipt["outcome"] = "HOLD" if "failure" in receipt else "technical-only"
    receipt["counts"] = dict(Counter(r["status"] for r in receipt["items"]))
    receipt["metrics"] = {"assetRows": len(receipt["items"]),
                          "uniqueGeometry": len({r["geometry"] for r in receipt["items"] if "geometry" in r}),
                          "uniqueTextures": len({t for r in receipt["items"] for t in r.get("textures", [])}),
                          "previews": sum("preview" in r for r in receipt["items"]),
                          "lodGlbCandidates": sum("file" in r.get("lod", {}) for r in receipt["items"]),
                          "candidateColliders": sum(len(r.get("adaptation", {}).get("colliders", [])) for r in receipt["items"])}
    queue = defaultdict(list)
    for index, item in enumerate(receipt["items"]):
        if item["status"] == "HOLD":
            queue[item["category"]].append(index)
    receipt["holdByCategory"] = queue
    receipt["exceptions"] = {key: len(indices) for key, indices in queue.items()}
    try:
        import resource
        receipt["peakPythonRSSBytes"] = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss * (
            1 if sys.platform == "darwin" else 1024)
    except ImportError:
        receipt["peakPythonRSSBytes"] = "UNKNOWN"
    (run / "receipt.json").write_bytes(encode(receipt) + b"\n")
    summary = {k: receipt[k] for k in ("counts", "exceptions", "ms", "runtimeNewApproved")}
    print(encode({**summary, "failure": receipt.get("failure"), "receipt": str(run / "receipt.json")}).decode())
    return 3 if "failure" in receipt else 2 if receipt["exceptions"] else 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except ERRORS as exc:
        print(str(exc), file=sys.stderr)
        raise SystemExit(3)
