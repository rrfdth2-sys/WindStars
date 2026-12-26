"""Offline checks of the same mouse route and the short coach observation."""
import json
from pathlib import Path

assert __debug__, "Do not run with -O"
data = json.loads(Path(__file__).with_name("diagnostics.json").read_bytes())
route = [65, 130, 195, 130, 65, 0, -65, -130, -195, -130, -65, 0]
for key, laps, enabled in (("baseline", 2, 1), ("normal", 2, 1), ("diagnostic", 1, 0)):
    x = data[key]
    assert x["enabled"] == enabled
    assert x["disjoint"] == x["pending"] == x["unmatchedBindings"] == x["lostEvents"] == 0
    frames = [dict(zip(data["frameColumns"], row)) for row in x["frames"]]
    assert len(frames) == x["valid"] + 1
    assert all(f["gpu"] > 0 for f in frames[:-1]) and frames[-1]["gpu"] is None
    assert all(f["pins"] and not f["fallback"] and f["active"] == 106 for f in frames)
    assert all(f["serial"] == i + frames[0]["serial"] for i, f in enumerate(frames))
    points = x["waypoints"]
    assert [f["serial"] for f in frames if f["cameraMoves"]] == [p["serial"] for p in points]
    assert [p["dx"] for p in points] == route * laps
    for j, p in enumerate(points):
        assert (p["lap"], p["step"]) == (j // 12 + 1, j % 12 + 1)
        i = p["serial"] - frames[0]["serial"]
        for field, value in frames[i].items():
            if field in p:
                assert p[field] == value
        assert p["following"] == frames[i + 1]["raf"]
        assert p["create"] == p["firstUse"]
        assert p["calls"]["getProgramInfoLog"][0] == p["create"] * enabled
        if key != "baseline":
            assert p["pnames"].get(str(0x8B86), [0])[0] == p["create"]
            assert sum(a[0] for a in p["pnames"].values()) == p["calls"]["getProgramParameter"][0]
    assert max(f["render"] for f in frames) == points[2]["render"]
    assert max(f["gpu"] for f in frames[:-1]) == points[2]["gpu"]
    assert [p["create"] for p in points[:12]] == [2, 6, 18, 0, 0, 0, 2, 0, 0, 0, 0, 0]
    assert not any(p["create"] for p in points[12:])
    print(key, x["valid"], "valid GPU intervals")
    for lap in range(1, laps + 1):
        layer = [p for p in points if p["lap"] == lap]
        info_ms = sum(p["calls"]["getProgramInfoLog"][1] for p in layer)
        uniforms_ms = None if key == "baseline" else round(sum(p["pnames"].get("35718", [0, 0])[1] for p in layer), 2)
        print("lap", lap, "render ms", round(sum(p["render"] for p in layer), 2),
              "log ms", round(info_ms, 2), "uniform-count ms", uniforms_ms)
door = data["coach"]
assert door["maxMove"] == 0 and door["consecutiveFullObservations"] > 0
assert door["firstFullStepRange"] == [1186, 1192] and door["firstFullFrame"] == 197
for name in ("docked", "opened", "observed", "exit"):
    d = door[name]
    assert d["pins"] and d["routeDisabled"] and d["through"] and d["buffers"] == 2
    assert d["distance"] == door["docked"]["distance"] and d["speed"] == 0
    assert 0 < d["closedEndHit"] < 1
    assert d["open"] == d["fixed"] == int(name != "docked")
    assert d["active"] == (106 if name == "docked" else 7784)
print("Coach full fallback reproduced. Gameplay acceptance remains on hold.")
