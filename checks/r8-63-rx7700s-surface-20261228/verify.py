"""Offline check of the redacted R8-63 surface trace, Python 3.9+. No game or browser needed."""
import json
import math
from pathlib import Path


def require(value, reason):
    if not value:
        raise ValueError(reason)


def rows(names, items):
    require(len(names) == len(set(names)), "duplicate field")
    for item in items:
        require(len(item) == len(names), "column count")
        require(all(type(x) in (int, float) and math.isfinite(x) and x >= 0 for x in item), "bad value")
        yield dict(zip(names, item))


def quantile(values, p):
    return sorted(values)[math.ceil(p * len(values)) - 1]


def pair(records, key):
    values = [row[key] for row in records]
    return [quantile(values, p) for p in (0.50, 0.95)]


def report(name, frames, gpu):
    total = lambda k: sum(r[k] for r in frames)
    fields = "raf frame sim render rapier solver readMs reads queryOther queryStep draw tri".split()
    result = {key: pair(frames, key) for key in fields}
    result.update(
        name=name, n=len(frames), fps=round(1000 * len(frames) / total("raf"), 3),
        gt100ms=sum(r["raf"] > 100 for r in frames),
        movingCamera=sum(bool(r["cameraHeld"] and r["cameraMoves"]) for r in frames),
        sixSteps=sum(r["steps"] == 6 for r in frames), steps=total("steps"),
        fullOutsideStep=total("queryOtherCalls"), outsideStepMs=round(total("queryOther"), 1),
        readsTotal=total("reads"), drawsTotal=total("draw"),
        simSharePct=round(100 * total("sim") / total("frame"), 2),
        renderSharePct=round(100 * total("render") / total("frame"), 2),
        gpuN=len(gpu), gpu3D=pair(gpu, "test3D"), gpuPeak=max(r["test3D"] for r in gpu),
        simPerStep=round(total("sim") / total("steps"), 3),
        stepSeconds=round(total("steps") / 60, 4), rafSeconds=round(total("raf") / 1000, 4),
    )
    print(json.dumps(result, ensure_ascii=False, sort_keys=True))
    return result


def verify(t):
    require(t["source"] == "54946666744e73fb7a04f08e4ecc4f8946621537", "source mismatch")
    require(t["build"] == "84b734187b5d1213b64965e5cae3a1ad08b603a232fc51af2a4362e9a13f90cb", "Web mismatch")
    d, g, h = t["device"], t["gates"], t["outcome"]
    require(d["gpu"] == "RX 7700S" and d["backend"] == "ANGLE D3D11", "renderer")
    require(d["qualityIndex"] == 2 and d["size"] == [1912, 948, 1912, 948, 1], "quality")
    require(not d["headless"] and d["sandbox"] and d["isolated"] and d["visible"] and d["offline"], "launcher")
    require(all(g[k] for k in ("AC", "idleAtLeast20min", "freeBeforeAtLeast6GiB",
            "inputUnchanged", "freeAbove4GiB", "packageUnchanged", "profilePathsUnchanged")), "guard")
    require(h["status"] == "HOLD" and h["underground"] == h["rider"] == "NOT RUN", "scope")
    require(h["newLaunchFrames"] == 0 and h["groundWalkReturnOffsetM"] > h["groundWalkReturnToleranceM"], "stop")
    names = ["defaultHigh", "idle1", "camera1", "walk1", "idle2", "camera2", "walk2"]
    require([r["id"] for r in t["runs"]] == names, "window order")
    log = {}
    prev_end = -1
    for r in t["runs"]:
        name = r["id"]
        f = list(rows(t["columns"], r["frames"]))
        gpu = list(rows(t["gpuColumns"], r["gpu"]))
        require(bool(f and gpu), "missing observations")
        require(f[0]["serial"] > prev_end, "overlap")
        prev_end = f[-1]["serial"]
        require(r["adaptive"] == (name == "defaultHigh"), "adaptive")
        for i, x in enumerate(f):
            require(x["raf"] > 0 and x["frame"] > 0 and x["draw"] > 0 and x["tri"] > 0, "draw")
            require(x["steps"] == x["solverCalls"] == x["fixed"] and x["steps"] in (5, 6), "step")
            require(x["active"] == 106 and x["ground"] == x["pins"] == 1, "world")
            require(x["sim"] + x["render"] <= x["frame"] + 0.2, "time partition")
            require(x["solver"] <= x["rapier"] + 0.2 and x["rapier"] <= x["sim"] + 0.2, "solver")
            require(x["offsetMs"] <= r["durationMs"], "time bounds")
            if i:
                prev = f[i - 1]
                require(x["serial"] == prev["serial"] + 1, "frame gap")
                require(x["ownerSteps"] == prev["ownerSteps"] + x["steps"], "step gap")
                require(x["offsetMs"] > prev["offsetMs"], "time order")
                require(x["fullIndexes"] - prev["fullIndexes"] ==
                        x["queryStepCalls"] + x["queryOtherCalls"], "index counter")
            if not r["adaptive"]:
                require([x["w"], x["h"]] == d["size"][2:4], "resolution drift")
            require((x["queryOtherCalls"] > 0) == name.startswith("walk"), "walk refresh")
        for i, u in enumerate(gpu):
            require(0 <= u["fromMs"] < u["toMs"] <= r["durationMs"], "GPU time")
            if i:
                require(u["fromMs"] == gpu[i - 1]["toMs"], "GPU gap")
        require((r["displacementM"] > 1) == name.startswith("walk"), "displacement")
        log[name] = (f, gpu)
        report(name, f, gpu)

    def pool(label, ids):
        return report(label, [x for key in ids for x in log[key][0]], [x for key in ids for x in log[key][1]])

    idle, camera, walk = [pool(k, [k + "1", k + "2"]) for k in ("idle", "camera", "walk")]
    full = pool("fixedHigh", names[1:])
    require((idle["n"], camera["n"], walk["n"]) == (62, 55, 41), "counts")
    require(camera["movingCamera"] == 51 and walk["fullOutsideStep"] == 61, "action")
    require(full["n"] == 158 and full["gpuN"] == 49 and len(log["defaultHigh"][0]) == 25, "coverage")
    require(full["steps"] == 946 and full["sixSteps"] == 156 and full["gt100ms"] == 150, "step totals")
    require(full["readsTotal"] == 359356 and full["drawsTotal"] == 723903, "work totals")
    require(full["raf"] == [133.5, 183.6] and full["gpu3D"] == [14.3818, 19.7903], "quantiles")
    cf = {x["serial"]: x for x in log["camera1"][0]}
    require([cf[k]["programs"] for k in (150, 151, 152)] == [136, 137, 138], "programs")
    require(cf[151]["render"] == 336.2 and cf[151]["frame"] == 450.9 and cf[152]["raf"] == 450.4, "spike")
    print("Verified 183 frames. Scope remains HOLD for underground and occupied rail.")


if __name__ == "__main__":
    verify(json.loads(Path(__file__).with_name("trace.json").read_text(encoding="utf-8")))
