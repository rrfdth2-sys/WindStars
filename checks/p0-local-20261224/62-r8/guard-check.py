"""Functional checks, limited to the changed path plus P0-61 control pins."""
import json
from pathlib import Path
import sys

if not __debug__ or len(sys.argv) != 4:
    raise SystemExit("python3 guard-check.py NATIVE61 CHECK_DIR NEW_RESULT")
native, base, out = map(Path, sys.argv[1:])
pins = json.loads((native / "native.json").read_text())["lanes"]
tests = ("A-switch", "B-switch", "B-wall", "B-fault", "B-brake", "off-dash")
data = {name: json.loads((base / name / "private.json").read_text()) for name in tests}
result = {"native": {}}


def keep(d, keys):
    return {k: d[k] for k in keys.split()}


def event(name, stage):
    return next(x for x in data[name]["events"] if x["s"] == stage)


for name, d in data.items():
    assert d["state"].startswith("PASS_") and d["path"]["noRescueWarp"]
    assert d["ticks"] == len(d["samples"]) == d["path"]["worldSteps"]
    assert d["bootstrap"]["buffers"] == [True, True] and d["bootstrap"]["forgeCount"] == 7784
    assert d["bootstrap"]["vehicles"] == 5 and d["bootstrap"]["lifts"] == 2
    assert all(x["health"] == 100 and x["solves"] == x["outers"] == 1 for x in d["samples"])
    assert bool(d["dock62"]) == name.startswith("B-")
    row = result["native"][name] = {
        "steps": d["ticks"], "trace": d["path"]["trace"], "dock": d["dock62"],
        "bypass": d["solver"]["bypass"], "fullIndexes": d["samples"][-1]["full"],
        "testSHA256": d["test"], "fallback": None
    }
    if d.get("firstFallback"):
        row["fallback"] = keep(d["firstFallback"], "tick active why")
        assert all(x["active"] == 7784 and x["masked"] == 0 for x in d["samples"] if x["fallback"])
    else:
        assert not row["bypass"]
for case in ("dash", "brake", "fault"):
    d = data[("off-" if case == "dash" else "B-") + case]
    assert d["path"]["trace"] == pins[case]["trace"] and d["ticks"] == pins[case]["ticks"]
assert event("B-brake", "emergency") == pins["brake"]["emergency"]
assert data["B-fault"]["firstFallback"] == pins["fault"]["firstFallback"]
assert data["B-fault"]["solver"]["bypass"] == 3
result["brake"] = keep(event("B-brake", "emergency"),
                       "at speed atNext after advanceM held door rest still unchanged")
result["offMatches61"] = True

a, b = data["A-switch"], data["B-switch"]
assert a["ticks"] + 2 == b["ticks"]
for x, y in zip(a["samples"], b["samples"]):
    cols = ("tick position ground speed action animation health air fly climb swim fallback "
            "reads solves trees outers active masked full bypass covered hot")
    assert keep(x, cols) == keep(y, cols), x["tick"]
    assert x["scans"] == y["scans"] + y["reused"]
fields = "sizes selected long moves trace peakStillSpeed"
assert keep(a["stress"], fields) == keep(b["stress"], fields)
assert b["stress"]["first"] == {"tick": 28, "revoked": 1, "leaves": 1181}
assert all(row["revoked"] == 426 for row in b["samples"][27:a["ticks"]])
assert b["firstFallback"]["tick"] == a["ticks"] + 1
assert b["firstFallback"]["why"] == "s43-leaf-edit:coSetEnabled"
assert b["solver"]["bypass"] == 2
result["mechanism"] = keep(b["stress"], fields + " first unsupported")
wall = data["B-wall"]["stress"]
assert wall["hits"] > 0 and wall["clearance"] > .29 and wall["drift"] < .04
result["candidateObstacle"] = keep(wall, "gap hits clearance peak distance drift")
result["passengerDoor"] = "HOLD - not retested, no change to owner"
print("Same switch motion, three rays and feedback for", a["ticks"], "steps")
with out.open("x") as f:
    json.dump(result, f, indent=1, allow_nan=False)
    f.write("\n")
