"""Offline E09 compiler: read ONLY pinned CC0 data; never execute archive entries."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
from struct import unpack_from, Struct
import json
import math
import re
import sys
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
PINS = json.loads((ROOT / "tools/e09-pins.json").read_text())
MODEL_DIR = ROOT / "src/resources"
CACHE_DIR = ROOT / "studio/asset-cache"


def require(condition, why):
    if not condition:
        raise ValueError(why)


def digest(path):
    h = sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def resolve(pack, caches):
    pin = PINS[pack]
    wrong = False
    for cache in caches:
        p = cache / pin["filename"]
        if not p.is_file() or p.is_symlink():
            continue
        if p.stat().st_size == pin["size"] and digest(p) == pin["sha256"]:
            return p
        wrong = True
    raise ValueError(pack + (": rejected (bytes/SHA-256 mismatch)" if wrong else ": ZIP absent"))


def glb(path):
    b = path.read_bytes()
    magic, version, size, n, kind = unpack_from("<4sIIII", b)
    require((magic, version, size, kind) == (b"glTF", 2, len(b), 0x4E4F534A), "GLB header")
    doc = json.loads(b[20:20+n])
    count, kind = unpack_from("<II", b, 20+n)
    require(kind == 0x004E4942 and count == len(b)-28-n, "GLB BIN")
    return doc, memoryview(b)[28+n:]


def values(doc, data, idx, formats, shape):
    a = doc["accessors"][idx]
    view = doc["bufferViews"][a["bufferView"]]
    require(a["type"] == shape and view["buffer"] == 0 and "sparse" not in a,
            "unsupported accessor")
    codec = Struct("<" + formats[a["componentType"]])
    start = view.get("byteOffset", 0) + a.get("byteOffset", 0)
    stride = view.get("byteStride", codec.size)
    end = start + (a["count"] - 1) * stride + codec.size
    require(0 < a["count"] and stride >= codec.size and
            0 <= start < end <= view.get("byteOffset", 0) + view["byteLength"] <= len(data),
            "out of range")
    return [codec.unpack_from(data, start + i*stride) for i in range(a["count"])]


def mesh_stats(doc, binary, node):
    require(set(node) == {"name", "mesh"}, "expected Y-up, identity glTF node")
    low, high = [math.inf]*3, [-math.inf]*3
    materials, triangles = [], 0
    for prim in doc["meshes"][node["mesh"]]["primitives"]:
        require(prim.get("mode", 4) == 4, "triangles only")
        attrs = prim["attributes"]
        v = values(doc, binary, attrs["POSITION"], {5126: "fff"}, "VEC3")
        idx = values(doc, binary, prim["indices"], {5121: "B", 5123: "H", 5125: "I"}, "SCALAR")
        require(len(idx) % 3 == 0 and all(i[0] < len(v) for i in idx), "bad indices")
        require(all(math.isfinite(c) for pt in v for c in pt), "nonfinite vertex")
        for i, axis in enumerate(zip(*v)):
            low[i] = min(low[i], min(axis))
            high[i] = max(high[i], max(axis))
        materials.append(doc["materials"][prim["material"]]["name"])
        triangles += len(idx)//3
    return {
        "size": [round(max(0, hi-lo), 5) for lo, hi in zip(low, high)],
        "origin": [round(lo, 5) for lo in low],
        "triangles": triangles,
        "materials": sorted(set(materials)),
    }


def approved(path):
    text = (ROOT / "src/cartography/layout.ts").read_text()
    names = set(re.search(r'export const models\s*=\s*"([^"]+)"', text)[1].split())
    doc, data = glb(path)
    require(doc["asset"]["generator"] == "WindStars 0.3.1 adapted canopy and village",
            "not the approved adapted scene")
    rows = {n["name"]: mesh_stats(doc, data, n) for n in doc["nodes"]}
    require(set(rows) == names and len(rows) == len(doc["nodes"]), "scenery/layout mismatch")
    return rows


def safe_member(name):
    # Both releases have a single flat glTF folder; no URLs, nested paths or escapes.
    require(bool(re.fullmatch(r"[A-Za-z0-9_-]+\.(gltf|bin|png)", name)), "unexpected URI: "+name)
    return name


def stage(path, blob):
    require(not path.is_symlink() and not path.parent.is_symlink(), "unsafe preview cache")
    if path.exists() and digest(path) == sha256(blob).hexdigest():
        return
    path.parent.mkdir(exist_ok=True, parents=True)
    path.write_bytes(blob)


def compile_pack(pack, path, approved_models, preview):
    rows, files = [], {}
    with ZipFile(path) as z:
        require(z.testzip() is None and len(z.namelist()) == len(set(z.namelist())), "ZIP CRC/names")
        license_text = z.read("License_Standard.txt").decode().replace("\r\n", "\n")
        expected = "Nature" if pack == "nature" else "Medieval_Village"
        require("CC0 1.0" in license_text and "@Quaternius" in license_text and
                (ROOT / f"public/licenses/Quaternius-{expected}.txt").read_text() == license_text,
                "licence does not match the bundled notice")
        index = json.loads(z.read("ASSET_INDEX.json"))
        listed = {m["path"]: m for m in index["models"]}
        require(index["license"] == "CC0-1.0" and len(listed) == index["model_count"] == PINS[pack]["count"]
                and sorted(listed) == sorted(p for p in z.namelist() if p.endswith(".gltf")),
                "source model index mismatch")
        if preview:
            stage(CACHE_DIR / pack / "License_Standard.txt", license_text.encode())

        def record(uri):
            safe_member(uri)
            b = z.read("glTF/"+uri)
            info = {"sha256": sha256(b).hexdigest(), "bytes": len(b)}
            if uri.endswith(".png"):
                require(b[:8] == b"\x89PNG\r\n\x1a\n", "texture format")
                info["pixels"] = list(unpack_from(">II", b, 16))
            files[uri] = info
            if preview:
                stage(CACHE_DIR / pack / uri, b)
            return b

        for file, entry in sorted(listed.items()):
            name = safe_member(file.removeprefix("glTF/"))
            model = name[:-5]
            g = json.loads(record(name))
            require(g["asset"]["version"] == "2.0" and len(g["nodes"]) == len(g["buffers"]) == 1
                    and g["nodes"][0]["name"] == model, "unexpected model layout " + model)
            deps = sorted({safe_member(item["uri"]) for item in g["buffers"] + g.get("images", [])})
            require(deps == sorted({i.removeprefix("glTF/") for i in entry["dependencies"]}),
                    "missing or unexpected dependencies " + model)
            buf = record(g["buffers"][0]["uri"])
            require(len(buf) == g["buffers"][0]["byteLength"], "wrong BIN length")
            for dep in deps:
                if dep not in files:
                    record(dep)
            stats = mesh_stats(g, buf, g["nodes"][0])
            if model in approved_models:
                adapted = approved_models[model]
                require(stats["triangles"] == adapted["triangles"] and stats["materials"] == adapted["materials"],
                        "inconsistent approved mesh " + model)
                # Real runtime AABB differs for sculpted trees.
                stats = {**adapted, "sourceSize": stats["size"]}
            rows.append({"name": model, "approved": model in approved_models, **stats, "dependencies": deps})
    return {"pin": PINS[pack], "license": "CC0-1.0", "files": files, "models": rows}


def main():
    p = ArgumentParser(description=__doc__)
    p.add_argument("--cache", type=Path, action="append", default=[], help="local folder with ZIPs; repeatable")
    p.add_argument("--preview", action="store_true", help="stage verified sources only for local Studio previews")
    p.add_argument("--check", action="store_true", help="fail if tracked catalog disagrees")
    p.add_argument("--index", type=Path, help="optional handoff CODEX_RESOURCE_INDEX.json for pin cross-check")
    args = p.parse_args()
    caches = args.cache + [Path.home()/".cache/windstars"]
    if args.index:
        handoff = {a["id"]: a for a in json.loads(args.index.read_text())["assets"]}
        for pack, pin in PINS.items():
            require(all(handoff[pack][k] == pin[k] for k in ["size", "sha256", "url", "filename"]),
                    f"{pack}: handoff differs; review pins before use")
    approved_models = approved(ROOT / "public/scenery.glb")
    require(not CACHE_DIR.is_symlink(), "unsafe cache")
    out = {}
    for pack in PINS:
        source = resolve(pack, caches)
        out[pack] = compile_pack(pack, source, approved_models, args.preview)
        print(pack, len(out[pack]["models"]), "meshes;", len(out[pack]["files"]), "files; verified SHA-256, CRC and CC0")
    all_models = [m["name"] for d in out.values() for m in d["models"]]
    require(len(set(all_models)) == len(all_models) and set(approved_models) <= set(all_models), "name collision or missing model")
    target = MODEL_DIR/"e09-data.json"
    data = json.dumps(out, ensure_ascii=False, separators=(",", ":"), sort_keys=True) + "\n"
    if args.check:
        require(target.read_text() == data, "catalog stale")
    else:
        MODEL_DIR.mkdir(exist_ok=True)
        target.write_text(data)
    print("approved", len(approved_models), "/", len(all_models), "catalog SHA256", sha256(data.encode()).hexdigest())


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError) as exc:
        sys.exit(str(exc))
