"""Read-only visual diagnostic on two runs of the same real game camera route."""
from argparse import ArgumentParser
from hashlib import sha256
import json
from math import dist
from pathlib import Path
from PIL import Image

def require(ok, why):
    if not ok:
        raise ValueError(why)

def sample(root, shots, label):
    shot = shots[label]
    image = root / (label + ".png")
    require(sha256(image.read_bytes()).hexdigest() == shot["sha256"], "screenshot content mismatch")
    view = shot["view"]
    (left, u), (right, v) = view["strip"]
    with Image.open(image) as png:
        require(png.size == (844, 390) and 0 < left < right < 844 and 0 < min(u, v) <= max(u, v) < 390, "framing")
        def luma(x):
            y = round(u - .5 + (v - u) * (x + .5 - left) / (right - left))
            rgb = png.getpixel((x, y))
            return sum(a * b for a, b in zip(rgb, [.213, .715, .072]))
        # Beam centerline, omit ends and middle where the avatar can occlude the timber.
        delta = []
        for x in range(int(left) + 2, int(right) - 1):
            t = (x - left) / (right - left)
            if .04 <= t <= .28 or .72 <= t <= .96:
                delta.append(abs(luma(x) - luma(x - 1)))
    require(len(delta) >= 80, "insufficient real samples")
    return dict(distanceM=round(view["distance"], 5), pixels=len(delta),
                edgesAbove24=sum(g > 24 for g in delta), maxDelta=round(max(delta), 3),
                meanDelta=round(sum(delta) / len(delta), 3))

def main():
    cli = ArgumentParser()
    cli.add_argument("baseline", type=Path)
    cli.add_argument("candidate", type=Path)
    args = cli.parse_args()
    before, after = (json.loads((d / "walk.json").read_bytes()) for d in (args.baseline, args.candidate))
    for key in ("base", "pair", "contracts", "start", "assets", "chromium", "water", "waterEnd"):
        require(before[key] == after[key], key + " mismatch")
    require(before["status"] == after["status"] == "PASS scoped only", "unfinished trial")
    require([x["tris"] - y["tris"] for x, y in zip(before["homes"], after["homes"])] == [16, 16], "not the control/candidate pair")
    entries = []
    for home in ("cw-home", "cw-loft"):
        for suffix in ("facade", "far"):
            tag = home + "-" + suffix
            src, dst = before["shots"], after["shots"]
            rows = []
            for step in ("-m28", "-m14", "", "-p14", "-p28"):
                name = tag + step
                delta = dist(src[name]["view"]["camera"], dst[name]["view"]["camera"])
                require(delta <= .05, "camera drift: " + name)
                a = sample(args.baseline, src, name)
                b = sample(args.candidate, dst, name)
                require(b["edgesAbove24"] == 0 and b["maxDelta"] < 12 and b["meanDelta"] < 4,
                        "eave discontinuity or occlusion: " + name)
                rows.append(dict(id=name, cameraDeltaMm=round(1000 * delta, 3), before=a, after=b))
            def pooled(key):
                data = [x[key] for x in rows]
                require(all(.09 < y["distanceM"] - x["distanceM"] < .19 for x, y in zip(data, data[1:])), "no physical sweep")
                n = sum(x["pixels"] for x in data)
                return dict(pixels=n, edgesAbove24=sum(x["edgesAbove24"] for x in data),
                            maxDelta=max(x["maxDelta"] for x in data),
                            meanDelta=round(sum(x["pixels"] * x["meanDelta"] for x in data)/n, 3))
            a, b = pooled("before"), pooled("after")
            require(a["edgesAbove24"] > b["edgesAbove24"] and b["meanDelta"] < a["meanDelta"],
                    "no improvement across motion: " + tag)
            entries.append(dict(id=tag, before=a, after=b, frames=rows))
    return dict(schema="windstars.rustic.strip/2",
                scope="Diagnostic only: all five poses per zoom band; adjacent 8-bit luminance differences on projected outside bands of front beam. Not general art or device approval.",
                status="PASS scoped only", samples=entries)

if __name__ == "__main__":
    print(json.dumps(main(), indent=2))
