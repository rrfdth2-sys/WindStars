"""Development-only V01-G bridge for the existing Forge CLI. No production writes."""
import hashlib
import io
import runpy
import json
import math
import os
from pathlib import Path
import re
import struct
import sys
import tempfile
from zipfile import ZipFile

BASE = "9f32f9c7f71ad661cac8a64403fdf3426cf46636"
SOURCE = "620f135b59fa9f922b4c76920ef5b67434751158947838cda4a83866a3bc5f8e"
INPUT = "windstars.forge.rural-placements.1"
ADAPTER = "windstars.forge.rural-candidate.1"  # immutable, grade is not a new mesh
GRADE_INPUT = "windstars.forge.rural-placements.2"
GRADE_OUTPUT = "windstars.forge.rural-candidate.2"
CASE_INPUT = "windstars.forge.rural-placements.3"
CASE_OUTPUT = "windstars.forge.rural-candidate.3"
ID = re.compile(r"[a-z][a-z0-9_-]{0,47}")
HASH = re.compile(r"[0-9a-f]{64}")
GROUPS = ("mount_anchors", "grasp_anchors", "interaction_anchors", "mechanical_pivots")


def check(ok, reason):
    if not ok:
        raise ValueError(reason)


def sha(b):
    return hashlib.sha256(b).hexdigest()


def encode(obj):
    return json.dumps(obj, sort_keys=True, allow_nan=False,
                      separators=(",", ":"), ensure_ascii=False).encode()


def unique(pairs):
    d = dict(pairs)
    check(len(d) == len(pairs), "duplicate JSON key")
    return d


def decode(buf):
    obj = json.loads(buf, object_pairs_hook=unique)
    encode(obj)  # also rejects NaN/infinities including numeric overflow
    return obj


def plain(path):
    check(not path.is_symlink() and path.is_file(), "missing or redirected cache object")
    return path.read_bytes()


def folder(parent, name):
    p = parent / name
    check(not p.is_symlink(), "refusing redirected staging directory")
    p.mkdir(exist_ok=True, mode=0o700)
    return p


def publish(path, payload):
    # All named objects are immutable. Even simultaneous runs cannot replace a good file.
    if not path.exists():
        with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as f:
            tmp = Path(f.name)
            f.write(payload)
            f.flush()
            os.fsync(f.fileno())
        try:
            os.link(tmp, path)
        except FileExistsError:
            pass
        finally:
            tmp.unlink()
    check(plain(path) == payload, "immutable cache conflict: " + path.name)


def load_source(path, stage, shelves=False):
    # Pin BEFORE importing any supplied code. Never import from CWD or an editable unpack.
    check(path.stat().st_size == 2385421, "unexpected ZIP length")
    raw = plain(path)
    check(sha(raw) == SOURCE, "unreviewed ZIP SHA-256")
    prefix = "windstars_v01g/"
    with ZipFile(io.BytesIO(raw)) as z:
        for name in z.namelist():
            key = name.removeprefix(prefix)
            if name.startswith(prefix) and re.fullmatch(
                    r"windstars_rural/(?:generators/)?\w+\.py|schemas/v01g_asset_params\.schema\.json|dist/textures/\w+\.png", key):
                target = stage / key
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(z.read(name))
        declaration = z.read(prefix + "LICENSE_AND_PROVENANCE.md")
    sys.path.insert(0, str(stage))
    from windstars_rural import generate_asset, parse_asset_params, __version__
    variants = runpy.run_path(str(Path(__file__).with_name("forge-rural-contact.py")),
                             init_globals={"RURAL_SHELVES": shelves})["VARIANTS"]
    return generate_asset, parse_asset_params, variants, {
        "file": "WindStars_V01G_RuralLife.zip", "sha256": SOURCE,
        "version": __version__, "provider": "Gemini / WindStars",
        "licenseDeclaration": "CC0-1.0 (internal procedural; admission HOLD)",
        "licenseSha256": sha(declaration)
    }


def vector(v):
    return (isinstance(v, list) and len(v) == 3 and
            all(type(x) in (float, int) and math.isfinite(x) for x in v))


def validate(doc):
    check(isinstance(doc, dict) and set(doc) == {"schema", "district", "placements"}
          and doc["schema"] in (INPUT,GRADE_INPUT,CASE_INPUT) and ID.fullmatch(doc["district"]), "invalid placement contract")
    rows = doc["placements"]
    check(isinstance(rows, list) and len(rows) <= 256, "invalid batch size")
    known = set()
    for row in rows:
        graded = doc["schema"] in (GRADE_INPUT,CASE_INPUT)
        check(isinstance(row, dict) and set(row) - ({"fallPct"} if graded else set()) == {"instanceId", "position", "yawDeg", "params"},
              "placement keys")
        identity = row["instanceId"]
        check(isinstance(identity, str) and identity.startswith(doc["district"] + "/")
              and ID.fullmatch(identity.split("/", 1)[1]), "expected qualified district/slot")
        check(identity not in known, "duplicate instanceId")
        known.add(identity)
        check(vector(row["position"]) and type(row["yawDeg"]) in (float, int)
              and -360 <= row["yawDeg"] <= 360, "invalid transform")
        p = row["params"]
        check(isinstance(p, dict), "invalid asset parameters")
        if graded and p.get("asset_type") == "irrigation_trough":
            check(type(row.get("fallPct")) in (float, int) and 0 < row["fallPct"] <= 2,
                  "expected channel drop/run in (0,2] percent")
            check("slope_deg" not in p, "ambiguous pitch")
        else:
            check("fallPct" not in row, "unexpected fall on asset")
        if "hydrology_pos" in p:
            check(vector(p["hydrology_pos"]) and p.get("asset_type") in ("farm_plot", "irrigation_trough"),
                  "no hydrology inlet")
        if "terrain_height" in p:
            check(p["terrain_height"] == row["position"][1], "conflicting world heights")
    return sorted(rows, key=lambda r: r["instanceId"])


# Provider seedling proxies deliberately have no geometry. A null contact
# is a packet, never an invalid glTF with empty primitives or a fallback box.
NO_COL = {"mode":"none","reason":"v01g-seedling.1","bytes":0,
          "triangles":0,"primitives":0,"textures":[]}


def no_contact(sig):
    return sig["growth_stage"] == "seedling" and sig["asset_type"] in (
        "crop_cabbage","crop_carrot","crop_corn","crop_wheat")


def neutral_glb(path, source_id, layer, anchors, cache, texdir, sig):
    raw = path.read_bytes()
    n, tag = struct.unpack_from("<I4s", raw, 12)
    check(struct.unpack_from("<4sII", raw) == (b"glTF", 2, len(raw)) and tag == b"JSON", "container")
    doc = decode(raw[20:20+n])
    tail = raw[20+n:]
    check(struct.unpack_from("<I4s", tail) == (len(tail)-8, b"BIN\0"), "BIN chunk")
    scene, = doc["scenes"]
    meta = scene.pop("extras")["windstars_v01g"]
    check(meta["asset_id"] == source_id, "upstream alias conflict")
    if layer == "lod0":
        check(meta == anchors and meta["collision_only"] is False, "visual anchor divergence")
    else:
        check(not any(meta.get(k) for k in GROUPS), "duplicate nonvisual anchor")
        if layer == "col":
            check(meta["collision_only"] is True and meta["collision_boxes"] == anchors["collision_boxes"],
                  "collision manifest divergence")
            if no_contact(sig):
                check(meta.get("asset_type")==sig["asset_type"]==anchors["asset_type"] and
                      not meta["collision_boxes"] and len(tail)==8 and
                      not any(doc.get(k) for k in ("images","textures","accessors","bufferViews")) and
                      len(doc["meshes"])==1 and doc["meshes"][0]["primitives"]==[],
                      "seedling unexpectedly has a collider")
                return NO_COL.copy()
    check(doc["meshes"] and all(m["primitives"] for m in doc["meshes"]), "empty GLB")
    # Move the single local anchor contract to the neutral recipe. LOD/COL are data, not owners.
    # Normalise the upstream per-seed layer labels too, so byte-identical geometry shares one blob.
    root, = scene["nodes"]
    scene["name"] = doc["nodes"][root]["name"] = anchors["asset_type"]
    refs = []
    for image in doc.get("images", []):
        uri = image["uri"]
        check(re.fullmatch(r"\.\./textures/\w+\.png", uri), "texture outside shared atlas")
        tex = plain(texdir / Path(uri).name)
        digest = sha(tex)
        publish(cache / "textures" / (digest + ".png"), tex)
        image["uri"] = "../textures/" + digest + ".png"
        refs.append(digest)
    check(not any("uri" in b for b in doc["buffers"]), "external buffer")
    header = encode(doc)
    check(b"hydrology_ref_pos" not in header and b"terrain_height" not in header, "world metadata in model")
    header += b" " * (-len(header) % 4)
    data = struct.pack("<4sIII4s", b"glTF", 2, 20+len(header)+len(tail), len(header), b"JSON") + header + tail
    publish(cache / "objects" / (sha(data) + ".glb"), data)
    prim = [p for mesh in doc["meshes"] for p in mesh["primitives"]]
    return {"sha256": sha(data), "binSha256": sha(tail[8:]), "bytes": len(data),
            "triangles": sum(doc["accessors"][p["indices"]]["count"] // 3 for p in prim),
            "primitives": len(prim), "textures": sorted(set(refs))}


def resolve_model(normalized, stage, cache, generate, variants):
    sig = normalized.canonical_signature  # all normalized geometry settings, never the placement
    variant = variants.get(normalized.asset_type)
    if no_contact(sig):
        variant = (variant+"+" if variant else "") + "seedling-none.1"
    mid = sha(encode([ADAPTER, SOURCE, sig] + ([variant] if variant else [])))
    path = cache / "recipes" / (mid + ".json")
    if path.exists():
        saved = decode(plain(path))
        m = saved["model"]
        check(saved["sha256"] == sha(encode(m)) and m["params"] == sig and m["id"] == "v01g:" + mid
              and m.get("adaptation")==variant and m["approved"] is False
              and m["upstreamId"] == normalized.asset_id and set(m["lods"]) == {"lod0","lod1","col"},
              "damaged recipe")
        for layer,lod in m["lods"].items():
            if layer=="col" and no_contact(sig):
                check(lod==NO_COL and not m["local"]["collision_boxes"],"damaged seedling contact")
                continue
            digest = lod["sha256"]
            check(HASH.fullmatch(digest) and sha(plain(cache/"objects"/(digest+".glb"))) == digest,
                  "damaged GLB")
            for ref in lod["textures"]:
                check(HASH.fullmatch(ref) and sha(plain(cache/"textures"/(ref+".png"))) == ref,
                      "damaged texture")
        return m, False
    # Per-recipe temporary folder prevents even upstream 8-digit aliases colliding.
    root = stage / mid
    # texture bytes are pinned, not re-generated with a different Pillow release
    (root / "textures").mkdir(parents=True)
    for texture in (stage / "dist" / "textures").glob("*.png"):
        os.link(texture, root / "textures" / texture.name)
    result = generate(sig, root)
    check(result["asset_id"] == normalized.asset_id and result["canonical_signature"] == sig,
          "normalization drift")
    local = decode(Path(result["anchors_file"]).read_bytes())
    lods = {k: neutral_glb(Path(v["file"]), result["asset_id"], k, local, cache, stage/"dist"/"textures", sig)
            for k, v in result["lods"].items()}
    for group in GROUPS:
        for point in local[group]:
            point["metadata"].pop("hydrology_ref_pos", None)
    check(b"hydrology_ref_pos" not in encode(local), "world metadata in anchors")
    model = {"id": "v01g:" + mid, "upstreamId": result["asset_id"], "params": sig,
             "lods": lods, "local": local, "approved": False}
    if variant:
        model["adaptation"] = variant
    publish(path, encode({"sha256": sha(encode(model)), "model": model}))
    return model, True


def bind(row, model):
    identity, pos = row["instanceId"], row["position"]
    a = math.radians(row["yawDeg"])
    c, s = math.cos(a), math.sin(a)

    pitch = math.atan(row.get("fallPct", 0)/100)
    cp, sp = math.cos(pitch), math.sin(pitch)
    def transform(v, translate):
        x, y, z = v
        if pitch:
            y, z = y*cp-z*sp, y*sp+z*cp
        return [round(coord + (pos[i] if translate else 0), 6)
                for i, coord in enumerate((x*c+z*s, y, z*c-x*s))]

    bindings = {}
    for group in GROUPS:
        for p in model["local"][group]:
            check(re.fullmatch(r"[\w.-]+", p["id"]) and p["id"] not in (".", ".."), "invalid port")
            key = identity + "/" + p["id"]
            check(key not in bindings, "duplicate local anchor id")
            bindings[key] = {"kind": p["kind"], "at": transform(p["pos"], True),
                             "axis": transform(p["axis"], False)}
    if "hydrology_pos" in row["params"]:
        key = identity + "/hydrology_inlet"
        check(key in bindings and bindings[key]["kind"] == "hydrology_inlet", "missing inlet")
        bindings[key]["hydrologyRefWorld"] = row["params"]["hydrology_pos"]
    return {"instanceId": identity, "modelId": model["id"], "position": pos,
            "yawDeg": row["yawDeg"], "anchors": bindings,
            **({"fallPct": row["fallPct"]} if pitch else {})}


def main(archive, manifest, review):
    check(ID.fullmatch(review), "invalid rural review id")
    check(manifest.stat().st_size <= 1_048_576, "oversized placement input")
    data = decode(plain(manifest))
    rows = validate(data)
    with tempfile.TemporaryDirectory() as tmp:
        stage = Path(tmp)
        generate, parse, variants, provider = load_source(archive, stage, data["schema"] == CASE_INPUT)
        inputs = [(row, parse(row["params"])) for row in rows]  # preflight before publishing
        cache = folder(folder(Path(__file__).resolve().parents[1], ".studio-build"), "v01g")
        for sub in ("objects", "textures", "recipes", "batches"):
            folder(cache, sub)
        batches = folder(cache / "batches", review)
        models, instances, fresh = {}, [], 0
        for row, p in inputs:
            key = encode(p.canonical_signature)
            if key not in models:
                model, built = resolve_model(p, stage, cache, generate, variants)
                models[key] = model
                fresh += int(built)
            instances.append(bind(row, models[key]))
        batch = {"schema": ADAPTER, "base": BASE, "source": provider, "district": data["district"],
                 "state": "HOLD", "units": "metres,+Y up,+Z south,yawDeg around +Y",
                 "models": {m["id"]: m for m in models.values()}, "instances": instances}
        if data["schema"] in (GRADE_INPUT,CASE_INPUT):
            batch.update(schema=CASE_OUTPUT if data["schema"] == CASE_INPUT else GRADE_OUTPUT, units=batch["units"]+",fallPct drop/run in % along local +Z before yaw")
        payload = encode(batch)
        dest = batches / (sha(payload) + ".json")
        publish(dest, payload)  # immutable snapshot is the sole commit point
        print(json.dumps({"receipt": dest.relative_to(cache.parent.parent).as_posix(),
                          "sha256": sha(payload), "instances": len(instances),
                          "generated": fresh, "reused": len(models) - fresh,
                          "models": len(models), "admitted": 0}, sort_keys=True))


if __name__ == "__main__":
    try:
        main(Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3])
    except Exception as e:
        print("rural-stage:", str(e).splitlines()[0][:240], file=sys.stderr)
        sys.exit(1)
