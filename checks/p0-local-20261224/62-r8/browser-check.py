"""Summarize only the original frame meter. Preserve the raw RAF at frame
start. Associate a workload with the *next* onset for the lagged diagnostic."""
import csv
import json
import math
import statistics
import sys
from pathlib import Path

if not __debug__ or len(sys.argv) != 3:
    raise SystemExit("python3 browser-check.py WEB_RUNS NEW_OUT")
source, dest = map(Path, sys.argv[1:])
dest.mkdir(mode=0o700)
trials = ["A1", "B1", "B2", "A2"]
counts = "serial ownerSteps steps fixed solverCalls queryStepCalls queryOtherCalls reads draw tri colliders programs active fullIndexes".split()
clocks = "raf sim rapier solver queryStep queryOther readMs render frame".split()
timed = ["idle", "dash", "flight", "total"]
report = {
    "mode": "offline production play.mjs, fresh high, DPR1 640x360, locked sun, native RAF, SwiftShader",
    "unit": "ms/frame, [p50, p95, mean]. nextRaf measures time from this onset until next.",
    "included": "total = 20 idle + 20 Q + 1 R toggle + 12 W+Space. Release supplies last interval.",
    "status": "HOLD_DEVICE", "trials": {}, "pooled": {}
}
data, states = {}, {}


def quantiles(rows, k):
    v = sorted(r[k] for r in rows)
    return [round(x, 3) for x in (v[math.ceil(.50 * len(v)) - 1], v[math.ceil(.95 * len(v)) - 1], statistics.fmean(v))]


def summarize(rows, keys):
    s = {k: quantiles(rows, k) for k in keys}
    s["frames"] = len(rows)
    s["fixedSteps"] = sum(r["steps"] for r in rows)
    s["totalSimMs"] = round(sum(r["sim"] for r in rows), 2)
    s["totalElapsedMs"] = round(sum(r["nextRaf"] for r in rows), 2)
    return s


with (dest / "web.csv").open("x", newline="") as file:
    wr = csv.writer(file, lineterminator="\n")
    wr.writerow(["trial", "phase", "within"] + counts + [k + "_us" for k in clocks])
    for t in trials:
        d = json.loads((source / t / "private.json").read_text())
        start = d["start"]
        assert d["trial"] == t and d["status"] == "PASS" and not d["errors"]
        assert "SwiftShader" in start["webgl"] and start["offline"] and start["quality"] == 2
        assert start["buffers"] == [True, True] and start["receiver"] and start["guard"] == 7784
        assert start["parts"] == 52211 and start["services"] == 3 and start["vehicles"] == 5 and start["lifts"] == 2
        assert d["data"]["oldAbsent"] and d["data"]["high"] and d["data"]["canvas"] == [640, 360]
        phases = d["data"]["phases"]
        assert [(v["label"], len(v["rows"])) for v in phases] == [
            ("idle", 20), ("dash", 20), ("toggle", 1), ("flight", 12), ("release", 1)]
        rows, seq = [], []
        dist = {}
        for phase in phases:
            label, a = phase["label"], phase["start"]
            for i, record in enumerate(phase["rows"], 1):
                f, state = record["sample"], record["after"]
                assert f["pins"] and not f["fallback"] and not state["bypass"] and not state["reason"]
                assert f["active"] < 7784 and f["steps"] == f["fixed"] == f["solverCalls"] == 6
                assert all(isinstance(f[k], int) and f[k] >= 0 for k in counts)
                assert all(math.isfinite(f[k]) and f[k] >= 0 for k in clocks)
                wr.writerow([t, label, i] + [f[k] for k in counts] + [round(f[k] * 1000) for k in clocks])
                rows.append(dict(f, phase=label, other=f["sim"] - f["rapier"]))
                seq.append([state[k] for k in ("p", "ground", "animation", "action", "active", "masked")])
            if label in ("dash", "flight"):
                startp, endp = a["p"], state["p"]
                dist[label] = {"metresXZ": round(math.hypot(endp[0] - startp[0], endp[2] - startp[2]), 6),
                               "riseM": round(endp[1] - startp[1], 6)}
        for current, following in zip(rows, rows[1:]):
            assert current["serial"] + 1 == following["serial"]
            current["nextRaf"] = following["raf"]
        states[t] = seq
        data[t] = rows[:-1]
        last = phases[-1]["rows"][-1]["after"]
        report["trials"][t] = {
            "web": d["expected"], "launcher": d["launcher"], "browser": d["browser"], "fresh": True,
            "filesServed": d["assets"], "errors": 0, "oldSaveAbsent": True, "high": True,
            "firstOwnerStep": phases[0]["start"]["step"], "lastOwnerStep": last["step"],
            "active": [start["active"], max(r["active"] for r in rows), last["active"]],
            "dock": last["dock"], "movement": dist,
            "allPins": True, "fallback": False,
            "metrics": {
                name: summarize([r for r in data[t] if name == "total" or r["phase"] == name],
                                ["sim", "other", "readMs", "render", "nextRaf"])
                for name in timed}
        }

for name in timed:
    both = report["pooled"][name] = {}
    for side in "AB":
        merged = [x for t in trials if t[0] == side for x in data[t] if name == "total" or x["phase"] == name]
        both[side] = summarize(merged, clocks + ["other", "nextRaf", "draw", "tri", "reads"])
    print(name, [(key, both["A"][key], both["B"][key]) for key in ("sim", "other", "readMs", "nextRaf")])
report["sameSampledActionsPoseActivity"] = all(seq == states["A1"] for seq in states.values())
report["frameDifferencesVsA1"] = {t: {k: sum(x[k] != y[k] for x, y in zip(data["A1"], rows))
                                      for k in ("active", "reads", "draw", "tri", "programs", "colliders", "steps", "fullIndexes")}
                                  for t, rows in data.items()}
(dest / "web.json").write_text(json.dumps(report, indent=1, allow_nan=False) + "\n")

