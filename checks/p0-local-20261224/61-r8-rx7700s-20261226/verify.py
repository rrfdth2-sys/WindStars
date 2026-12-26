"""Recompute R8-61 window summaries from numeric exports. Standard library only."""
import json
from math import ceil, isclose, isfinite
from pathlib import Path

HERE = Path(__file__).resolve().parent


def read(name):
    return json.loads((HERE / name).read_bytes())


def near(left, right, tol=0.00011):
    assert isclose(left, right, rel_tol=0, abs_tol=tol), (left, right)


def verify(group):
    frames = read(group + "-frames.json")
    metrics = read(group + "-metrics.json")
    assert metrics["order"] == ["mean", "p50", "p95", "max", "min"]
    assert frames["samples"].keys() == metrics["windows"].keys()
    total = fixed = fallback = 0
    columns = frames["columns"]
    assert len(columns) == len(set(columns))
    for key, values in frames["samples"].items():
        report = metrics["windows"][key]["61"]
        rows = [dict(zip(columns, row)) for row in values]
        n = len(rows)
        assert n == report["n"] and n > 0
        assert all(len(x) == len(columns) and all(isfinite(v) for v in x) for x in values)
        assert all(r["pins"] and r["raf"] > 0 and r["draw"] > 0 and r["tri"] > 0 for r in rows)
        assert all(bool(r["fallback"]) == (r["active"] == 7784) for r in rows)
        assert all(r["fixed"] == r["steps"] == r["solverCalls"] for r in rows)
        for a, b in zip(rows, rows[1:]):
            assert b["serial"] == a["serial"] + 1
            assert b["ownerSteps"] - a["ownerSteps"] == b["steps"]
            assert b["fullIndexes"] - a["fullIndexes"] == b["queryStepCalls"] + b["queryOtherCalls"]
        dt = sum(r["raf"] for r in rows)
        near(dt, report["rafMs"], 0.001)
        near(1000 * n / dt, report["fps"], 0.000002)
        near(1000 * n / report["elapsedMs"], report["elapsedFps"], 0.000002)
        assert report["steps"] == report["fixed"] == sum(r["steps"] for r in rows)
        assert report["rebuild"] == sum(r["queryStepCalls"] + r["queryOtherCalls"] for r in rows)
        assert report["cameraFrames"] == sum(r["cameraMoves"] > 0 for r in rows)
        assert report["fullFrames"] == sum(r["fallback"] for r in rows)
        assert report["last"] == rows[-1]
        j = report["longestRender"]["serial"] - rows[0]["serial"]
        assert rows[j] == report["longestRender"]
        assert rows[j]["render"] == max(r["render"] for r in rows)
        assert report["afterLongestMs"] == (rows[j + 1]["raf"] if j + 1 < n else report["nextMs"])
        for field, expected in report["metrics"].items():
            v = sorted(r[field] for r in rows)
            actual = [sum(v) / n, v[ceil(0.5 * n) - 1], v[ceil(0.95 * n) - 1], v[-1], v[0]]
            for a, b in zip(actual, expected):
                near(a, b)
        total += n
        fixed += report["steps"]
        fallback += report["fullFrames"]
        print(key, n, "frames", round(report["fps"], 2), "FPS")
    print(group, len(frames["samples"]), "windows", total, "intervals", fixed, "fixed steps", fallback, "full frames")


if __name__ == "__main__":
    assert __debug__, "Do not run with -O"
    verify("q1")
    if (HERE / "q2-frames.json").exists():
        verify("q2")
