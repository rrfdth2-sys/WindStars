"""Exercise the real Forge entrypoint, including bad archive, input and cache cases."""
import copy
import hashlib
from importlib.metadata import version
import json
from pathlib import Path
import shutil
import struct
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
ZIP = Path(sys.argv[1]).resolve()
FIX = json.loads((ROOT/"studio/examples/rural-pair.json").read_bytes())
sha = lambda b: hashlib.sha256(b).hexdigest()


def require(x, msg):
    if not x:
        raise AssertionError(msg)


def tree(folder):
    return {f.relative_to(folder): (sha(f.read_bytes()), f.stat().st_mtime_ns)
            for f in folder.rglob("*") if f.is_file()}


def suite(game):
    # Use isolated fixtures for destructive negatives. Never touch an existing review.
    (game / "tools").mkdir()
    tracked = {}
    for name in ("tools/forge.mjs", "tools/forge-loader.mjs", "tools/forge-rural.py", "tools/forge-rural-contact.py", "package.json"):
        shutil.copyfile(ROOT/name, game/name)
        tracked[name] = sha((game/name).read_bytes())
    cache = game / ".studio-build/v01g"
    job = game / "in.json"
    good, bad = [], []

    def run(label, obj=FIX, expect="", review="pair", archive=ZIP):
        job.write_text(obj if isinstance(obj, str) else json.dumps(obj))
        before = tree(cache)
        result = subprocess.run(["npm","run","--silent","forge","--","rural-stage",
                                 str(archive), str(job), review],
                                cwd=game, capture_output=True, text=True)
        if expect:
            require(result.returncode != 0 and expect in result.stderr, (label, result.stderr[:500]))
            require(before == tree(cache), label + ": failed job changed the cache")
            bad.append(label)
            return
        require(result.returncode == 0, result.stderr)
        r = json.loads(result.stdout)
        payload = (game / r["receipt"]).read_bytes()
        require(sha(payload) == r["sha256"] and not r["admitted"], label)
        good.append(label)
        return r, json.loads(payload)

    first, batch = run("cold-pair")
    a, b = batch["instances"]
    m, = batch["models"].values()
    require(first["generated"] == 1 and a["modelId"] == b["modelId"] == m["id"], "model reuse")
    require(m["upstreamId"] == "ws_v01g_farm_plot_w320x240x22_mat_s101_e27b6acc", "source ID")
    require(batch["state"] == "HOLD" and not m["approved"], "no admissions")
    require(not (a["anchors"].keys() & b["anchors"].keys()), "namespace clash")
    require("hydrology_ref_pos" not in str(m) and "hydrology_pos" not in str(m), "nonlocal model")
    def inlet(x):
        return x["anchors"][x["instanceId"] + "/hydrology_inlet"]
    require(inlet(a)["at"] == [9,2.132,1.6] and inlet(b)["at"] == [-10.6,5.132,0], "world pose")
    require(inlet(a)["hydrologyRefWorld"] == [1,2,3] and inlet(b)["hydrologyRefWorld"] == [4,5,6],
            "reference overwrite")
    for info in m["lods"].values():
        raw = (cache/"objects"/(info["sha256"]+".glb")).read_bytes()
        n = struct.unpack_from("<I", raw, 12)[0]
        doc = json.loads(raw[20:20+n])
        require(sha(raw) == info["sha256"] and "extras" not in doc["scenes"][0]
                and b"hydrology" not in raw and b"interaction_anchors" not in raw, "embedded state")
        for image in doc.get("images", []):
            file = (cache/"objects"/image["uri"]).resolve()
            require(file.parent == cache/"textures" and sha(file.read_bytes()) == file.stem, "PNG closure")
    before = tree(cache)
    for label, data in (("warm-no-write", FIX), ("reverse-order", {**FIX,"placements": FIX["placements"][::-1]})):
        r, other = run(label, data)
        require(r["generated"] == 0 and r["reused"] == 1 and r["sha256"] == first["sha256"]
                and other == batch and before == tree(cache), "non-idempotent warm run")
    moved = copy.deepcopy(FIX)
    row = moved["placements"][0]
    row["position"][0] += 10
    row["params"]["hydrology_pos"] = [0,0,0]
    report, after = run("move-one-explicit-origin", moved)
    east, west = after["instances"]
    require(report["generated"] == 0 and after["models"] == batch["models"] and west == b and
            east["instanceId"] == a["instanceId"] and inlet(east)["at"][0] == 19 and
            inlet(east)["hydrologyRefWorld"] == [0,0,0], "sibling or stable id changed")
    del row["params"]["hydrology_pos"]
    _, unbound = run("absent-is-not-zero", {**moved, "placements":[row]})
    require("hydrologyRefWorld" not in inlet(unbound["instances"][0]), "implicit zero binding")
    _, removed = run("remove-one", {**FIX,"placements":[FIX["placements"][1]]})
    require(removed["instances"] == [b] and first["sha256"] == sha((game/first["receipt"]).read_bytes()),
            "stale ports or mutable snapshot")
    row["params"]["slope_deg"] = 3
    change, variant = run("changed-geometry", moved)
    require(change["generated"] == change["reused"] == 1 and len(variant["models"]) == 2,
            "variant not isolated")
    _, clear = run("empty-snapshot", {**FIX,"placements":[]})
    require(not clear["instances"] and not clear["models"], "stale binding")

    # Placement protocol 2 pitches the *instance*, not the shared mesh or v1 assets.
    graded = json.loads((ROOT/"studio/examples/rural-channel.json").read_bytes())
    flat = copy.deepcopy(graded)
    flat["schema"] = FIX["schema"]
    del flat["placements"][0]["fallPct"]
    _, level = run("level-channel", flat)
    info, slope = run("pitched-channel", graded)
    require(info["generated"] == 0 and info["reused"] == 1 and level["models"] == slope["models"],
            "fall rebuilt the mesh")
    i = slope["instances"][0]
    require(i["instanceId"] == level["instances"][0]["instanceId"] and
            inlet(i)["at"] == [311,19.377495,112.701916], "pitch binding")
    twin = copy.deepcopy(graded)
    sibling = copy.deepcopy(graded["placements"][0])
    sibling.update(instanceId="creekwind/rotated", yawDeg=90, fallPct=1, position=[-20,2,31])
    twin["placements"].append(sibling)
    report, together = run("independent-pitches", twin)
    p, q = together["instances"]
    require(report["generated"] == 0 and p == i and inlet(q)["axis"] == [-.99995,.01,0] and
            inlet(q)["at"][2] == 31 and p["modelId"] == q["modelId"], "world pitch clobbered")
    for label, fall in (("uphill",-1),("flat-v2",0),("steep",3),("boolean",True),("string","1")):
        bad_grade = copy.deepcopy(graded)
        bad_grade["placements"][0]["fallPct"] = fall
        run("grade-"+label,bad_grade,expect="expected channel")
    with_old = copy.deepcopy(graded)
    with_old["schema"] = FIX["schema"]
    run("grade-old-schema",with_old,expect="placement keys")
    with_old["schema"] = graded["schema"]
    with_old["placements"][0]["params"]["slope_deg"]=1
    run("grade-double",with_old,expect="ambiguous pitch")
    with_old["placements"][0]["params"]={"asset_type":"stone_well"}
    run("grade-wrong-asset",with_old,expect="unexpected fall")

    # Preserve the placement and harvest socket as growth-stage inputs change.
    growth = json.loads((ROOT/"studio/examples/rural-growth.json").read_bytes())
    cold, profiles = run("seven-affected-families",growth)
    before = tree(cache)
    warm, again = run("growth-warm",growth)
    require(cold["generated"]==7 and warm["reused"]==7 and profiles==again and
            tree(cache)==before,"growth warm path")
    seed = copy.deepcopy(growth["placements"][0])
    slot = seed["instanceId"]
    def stage(name):
        crop = copy.deepcopy(seed)
        crop["params"]["growth_stage"]=name
        r,batch = run("growth-slot-"+name,{**growth,"placements":[crop]})
        placement,=batch["instances"]
        m=batch["models"][placement["modelId"]]
        require(r["generated"]==0 and placement["instanceId"]==slot and
                [*placement["anchors"]]==[slot+"/harvest_crop"],"growth identity")
        col=m["lods"]["col"]
        if name=="seedling":
            require(col.get("mode")=="none" and "sha256" not in col and
                    not m["local"]["collision_boxes"],"invalid null contact")
        else:
            require(col["triangles"]>0 and m["local"]["collision_boxes"],"lost mature collision")
        return m["id"]
    first_seed=stage("seedling")
    require(len({first_seed,stage("growing"),stage("mature")})==3,"stage geometry frozen")
    # Even with an updated cache checksum a seedling cannot gain an invented collider.
    recipe=cache/"recipes"/(first_seed.split(":")[-1]+".json")
    original_recipe=recipe.read_bytes()
    changed=json.loads(original_recipe)
    changed["model"]["lods"]["col"]["triangles"]=12
    changed["sha256"]=sha(json.dumps(changed["model"],sort_keys=True,separators=(",",":"),
                                     ensure_ascii=False).encode())
    recipe.write_text(json.dumps(changed))
    run("seedling-forged-collider",growth,expect="damaged seedling contact")
    recipe.write_bytes(original_recipe)

    def reject(label, text, **fields):
        data = copy.deepcopy(FIX)
        data["placements"][0].update(fields)
        run(label, data, expect=text)
    reject("duplicate-instance", "duplicate instanceId", instanceId=b["instanceId"])
    for name, key in (("bare","plot"), ("empty",""), ("foreign","other/plot"),
                      ("nested","creekwind/a/b"), ("traversal","creekwind/..")):
        reject(name, "expected qualified", instanceId=key)
    reject("nonfinite", "Out of range", position=[0,float("nan"),0])
    reject("unknown-inlet", "no hydrology inlet", params={"asset_type":"fence_gate","hydrology_pos":[0,0,0]})
    reject("bad-vector", "no hydrology inlet", params={"asset_type":"farm_plot","hydrology_pos":[0,0]})
    reject("height-conflict", "conflicting world heights", params={"asset_type":"farm_plot","terrain_height":1})
    reject("forged-model-id", "placement keys", modelId="bad")
    reject("out-of-schema", "less than", params={"asset_type":"farm_plot","width":0})
    run("duplicate-json", '{"district":"x","district":"y"}', expect="duplicate JSON key")
    run("unsafe-review", review="../src", expect="invalid rural review")
    altered = game / "altered.zip"
    original = ZIP.read_bytes()
    altered.write_bytes(original[:-1]+bytes([original[-1]^1]))
    run("bad-source", archive=altered, expect="unreviewed ZIP")
    tex = cache / "textures" / (m["lods"]["lod0"]["textures"][0] + ".png")
    tex.write_bytes(b"damaged")
    run("damaged-texture", expect="damaged texture")
    glb = cache / "objects" / (m["lods"]["col"]["sha256"] + ".glb")
    glb.write_bytes(b"damaged")
    run("damaged-hull", expect="damaged GLB")
    return {"suite":"forge rural-stage", "sources":tracked, "archive":sha(original),
            "environment":{"python":sys.version.split()[0], "node":subprocess.check_output(
                ["node","-v"], text=True).strip(), **{k:version(k) for k in ("Pillow","numpy","jsonschema")}},
            "status":"PASS (offline only)", "positive":good,"negative":bad,
            "pair": {"models":1, "instances":2, "snapshot":first["sha256"],
                     "ports":[inlet(a),inlet(b)],"blobs":len({x["sha256"] for x in m["lods"].values()}),
                     "triangles":{k:v["triangles"] for k,v in m["lods"].items()}},
            "productionAdmissions":0,"host":"NOT RUN","android":"NOT RUN"}


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(dir=ROOT, prefix=".rural-tests-") as tmp:
        print(json.dumps(suite(Path(tmp)), ensure_ascii=False, indent=2))
