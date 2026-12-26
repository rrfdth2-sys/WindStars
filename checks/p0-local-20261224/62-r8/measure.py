"""Compare private observations in memory. Export only numerical timings,
counters, path digests and checks. Never serialize the fixture or positions."""
import csv
import json
import math
import statistics
import sys
from pathlib import Path

if not __debug__ or len(sys.argv) != 4:
    raise SystemExit("python3 measure.py PILOT_DIR ABBA_DIR NEW_DIR")
pilot, abba, dest = map(Path, sys.argv[1:])
dest.mkdir(mode=0o700)
raw = dest / "raw"
raw.mkdir(mode=0o700)
trials = ["A1", "B1", "B2", "A2"]
clocks = "sim world inner solve tree index query controller rail game scene school".split()
derived = ["pre", "other"]
counts = "reads trees active masked full scans reused".split()


def read(path):
    return json.loads(path.read_text())


def encode(name, rows, times, counters):
    with (raw / (name + ".csv")).open("x", newline="") as file:
        writer = csv.writer(file, lineterminator="\n")
        writer.writerow(["tick"] + [field + "_us" for field in times] + counters)
        for i, row in enumerate(rows, 1):
            assert row["tick"] == i
            for key in times:
                assert math.isfinite(row[key]) and row[key] >= 0
            assert all(type(row[k]) is int and row[k] >= 0 for k in counters)
            writer.writerow([i] + [round(row[k] * 1000) for k in times] + [row[k] for k in counters])


def stats(rows, key):
    xs = sorted(r[key] for r in rows)
    return [round(v, 3) for v in (xs[math.ceil(len(xs) / 2) - 1],
                                  xs[math.ceil(.95 * len(xs)) - 1], statistics.fmean(xs))]


def drop(row, keys):
    return {k: v for k, v in row.items() if k not in keys}


def select(row, keys):
    return {k: row[k] for k in keys.split()}


def calculate(rows, times):
    return {k: stats(rows, k) for k in times}


def identical(a, b):
    assert len(a) == len(b)
    for x, y in zip(a, b):
        # Includes every recorded player state, velocity magnitude, action,
        # health, animation, query and index counts and solver masking.
        omit = clocks + derived + ["scans", "reused"]
        assert drop(x, omit) == drop(y, omit), x["tick"]
        assert x["scans"] + x["reused"] == y["scans"] + y["reused"]


proof = {"units": "ms per fixed step, [p50, p95, mean], nearest rank from unrounded timers",
         "raw": "CSV inclusive clocks rounded to microseconds, untrimmed. pre = world - inner, other = sim - inner.",
         "order": trials, "pilot": {}, "lanes": {}, "phases": {}, "paired": {}}
pilot_times = "simMs worldMs nativeMs maskMs unmaskMs readMs indexMs treeMs controllerMs".split()
pilot_trace = set()
for mode in ("flip", "untouched"):
    d = read(pilot / mode / "profile.json")
    rows = d["samples"]
    assert len(rows) == 285 and d["mode"] == mode
    pilot_trace.add(d["trace"])
    for row in rows:
        row.setdefault("treeMs", 0)
    encode(mode, rows, pilot_times, ["nonforge", "full"])
    assert all(x["nonforge"] == 6193 for x in rows[24:120])
    proof["pilot"][mode] = {n: calculate(v, pilot_times) for n, v in
                             [("idle", rows[24:120]), ("dash", rows[120:195]), ("after", rows[195:])]}
assert len(pilot_trace) == 1
proof["pilot"]["trace"] = pilot_trace.pop()

segments = {
    "grass": {"idle": (24, 120), "dash": (120, 195), "after": (195, 375), "grass": (24, 375)},
    "slope": {"slope": (22, 690)}
}
for lane, phases in segments.items():
    runs = {t: read(abba / (lane + "-" + t) / "private.json") for t in trials}
    origin, candidate = runs["A1"], runs["B1"]
    total = 375 if lane == "grass" else 690
    for t, r in runs.items():
        rows = r["samples"]
        assert len(rows) == total == r["ticks"] == r["path"]["worldSteps"]
        assert r["path"]["noRescueWarp"] and r["solver"]["bypass"] == 0 and r["solver"]["restored"] == total
        assert all(not row["fallback"] and row["solves"] == row["outers"] == 1 for row in rows)
        assert all(r[k] == origin[k] for k in ["path", "events", "guards", "solver", "contacts", "perf"])
        identical(origin["samples"], rows)
        if t[0] == "B":
            assert r["dock62"] == candidate["dock62"]
            assert r["dock62"]["remaining"] == r["dock62"]["leaves"] == 1182
            assert r["dock62"]["expanded"] == r["dock62"]["confirmed"]
            assert r["dock62"]["reused"] + r["dock62"]["expanded"] == 1182 * total
        else:
            assert r["dock62"] is None
        encode(lane + "-" + t, rows, clocks, counts)
    summary = proof["lanes"][lane] = {
        "stepsEach": total, "exactRecordedGameplayAndGuards": True, "trace": origin["path"]["trace"],
        "armMs": {t: round(r["armMs"], 3) for t, r in runs.items()},
        "transformedTestSHA256": {t: r["test"] for t, r in runs.items()},
        "solver": origin["solver"], "dockB": candidate["dock62"],
        "scansIncludingBootstrapAB": [r["samples"][-1]["scans"] for r in (origin, candidate)],
        "reads": sum(x["reads"] for x in origin["samples"]), "fullIndexes": origin["samples"][-1]["full"],
        "activity": [min(x["active"] for x in origin["samples"]), max(x["active"] for x in origin["samples"])],
        "allStepsIncludingStartup": {t: stats(r["samples"], "sim") for t, r in runs.items()}
    }
    if lane == "grass":
        event = next(e for e in origin["events"] if e["s"] == "legal-dash")
        summary["dash"] = select(event, "from tick distanceM peakStepM actions queue oldKeys")
        summary["endActive"] = origin["samples"][-1]["active"]
    else:
        ramp = origin["slope"]
        assert all(r["slope"] == ramp for r in runs.values())
        summary["ramp"] = select(ramp, "checked air wet minHP maxStep maxDrop metres rise strictGround exitRestorable")
        summary["ramp"]["offGround"] = [select(e, "tick recovered") for e in ramp["offGround"]]
    for name, (i, j) in phases.items():
        sets = {t: r["samples"][i:j] for t, r in runs.items()}
        result = proof["phases"][name] = {"first": i + 1, "last": j, "nEach": j - i}
        for side in "AB":
            merged = sum((rows for t, rows in sets.items() if t[0] == side), [])
            result[side] = calculate(merged, clocks + derived)
            result[side]["reads"] = stats(merged, "reads")
            result[side]["stepTotalMs"] = round(sum(r["sim"] for r in merged), 3)
        result["medianSavingPct"] = round(100 * (1 - result["B"]["sim"][0] / result["A"]["sim"][0]), 2)
        proof["paired"][name] = {t: calculate(rows, ["sim", "pre", "other", "index", "query"]) for t, rows in sets.items()}
        print(name, result["A"]["sim"], result["B"]["sim"], result["medianSavingPct"])

(dest / "native.json").write_text(json.dumps(proof, indent=1, allow_nan=False) + "\n")

