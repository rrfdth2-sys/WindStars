"""V01-G restrained handoff: inspect F's 14-instance private DEV closure, never package/admit it."""
import hashlib
import json
from pathlib import Path
import struct
import sys
import zipfile

SOURCE = "620f135b59fa9f922b4c76920ef5b67434751158947838cda4a83866a3bc5f8e"
LICENSE = "788c4e6e491b7198aa7cd67918d74d9de9ce3d5992bf106ba7cc5b5ddec07298"
BATCH = "05f3667fc89c521396fcf5c731682adc222ecb340199fa4df7a42a099123bf58"
HOST = "9404fe6f03932260d7473d6ca23941e98af56274b800771ad36ad6b6cf67017a"
NOTICE = "WindStars Original Procedural Asset (CC0-1.0 / Internal)"
P = "windstars_v01g/"


def sha(b):
    return hashlib.sha256(b).hexdigest()


def require(ok, code):
    if not ok:
        raise ValueError(code)


def inventory(files, batch, original):
    rows = []
    for name, raw in sorted(files.items()):
        path = Path(name)
        digest = sha(raw)
        require(digest == path.stem, "bad content digest")
        item = {"file": name, "bytes": len(raw)}
        if path.suffix == ".glb":
            magic, version, extent, size, kind = struct.unpack_from("<4sIII4s", raw)
            require((magic, version, extent, kind) == (b"glTF", 2, len(raw), b"JSON"), "glb header")
            g = json.loads(raw[20:20 + size])
            require(g["asset"]["copyright"] == NOTICE, "source notice")
            require(all("uri" not in b for b in g["buffers"]), "external binary")
            png = [i["uri"] for i in g.get("images", [])]
            require(all(p == "../textures/" + Path(p).name and Path(p).name in files
                        and p.endswith(".png") for p in png), "texture escape")
            item["textures"] = [Path(p).name for p in png]
            primitives = [p for m in g["meshes"] for p in m["primitives"]]
            require(all(p.get("mode", 4) == 4 and g["accessors"][p["indices"]]["count"] % 3 == 0
                        for p in primitives), "triangles")
            item["indexTriangles"] = sum(g["accessors"][p["indices"]]["count"] // 3 for p in primitives)
        elif path.suffix == ".png":
            require(raw[:8] == b"\x89PNG\r\n\x1a\n" and digest in original, "not original PNG")
            item["original"] = original[digest]
            item["pixels"] = struct.unpack_from(">II", raw, 16)
        else:
            require(name == BATCH + ".json", "extraneous inventory")
        rows.append(item)
    refs = {BATCH + ".json"}
    models = {}
    for key, m in batch["models"].items():
        require(m["approved"] is False and m["id"] == key and key.startswith("v01g:"), "admission drift")
        row = {"modelId": key, "upstreamId": m["upstreamId"], "type": m["params"]["asset_type"],
               "adaptation": m.get("adaptation"), "instances": sorted(i["instanceId"] for i in batch["instances"]
                                                                      if i["modelId"] == key)}
        require(row["instances"], "unused model")
        for role in ("lod0", "lod1", "col"):
            layer = m["lods"][role]
            # F04d requests two visual layers for the plants only. Structural
            # assets hold their measured LOD0; do not silently stage fence LOD1.
            if role == "lod1" and not m["local"]["asset_type"].startswith("crop_"):
                row[role] = "not requested: structure stays at lod0"
                continue
            if "sha256" not in layer:
                require(role == "col" and layer["mode"] == "none" and layer["reason"] == "v01g-seedling.1",
                        "missing collider")
                row[role] = None
                continue
            name = layer["sha256"] + ".glb"
            candidate = next((r for r in rows if r["file"] == name), None)
            require(candidate and candidate["bytes"] == layer["bytes"] and
                    candidate["indexTriangles"] == layer["triangles"], "unknown or wrong GLB layer")
            require(sorted(set(candidate["textures"])) == sorted(set(k+".png" for k in layer["textures"])),
                    "texture closure")
            refs.add(name)
            refs.update(candidate["textures"])
            row[role] = name
        models[key] = row
    require(refs == set(files), "surplus object")
    ids = {i for m in models.values() for i in m["instances"]}
    require(len(ids) == len(batch["instances"]) == 14 and len(models) == 12, "duplicate or lost instance")
    return rows, list(models.values())


def audit(source, stage):
    require(sha(source.read_bytes()) == SOURCE, "not received original")
    with zipfile.ZipFile(source) as z:
        lic = P + "LICENSE_AND_PROVENANCE.md"
        require(sha(z.read(lic)) == LICENSE, "declaration changed")
        textures = {sha(z.read(n)): n for n in z.namelist() if n.startswith(P + "dist/textures/") and n.endswith(".png")}
        require(len(textures) == 12, "source texture mismatch")
    require(stage.is_dir() and not stage.is_symlink(), "stage")
    files = {}
    for p in stage.iterdir():
        require(not p.is_symlink() and p.is_file() and p.stat().st_size < 1024 * 1024, "unsafe stage entry")
        files[p.name] = p.read_bytes()
    require(sha(files[BATCH+".json"]) == BATCH, "batch mismatch")
    b = json.loads(files[BATCH+".json"])
    require(b["source"]["sha256"] == SOURCE and b["source"]["licenseSha256"] == LICENSE and
            b["state"] == "HOLD", "candidate provenance")
    rows, models = inventory(files, b, textures)
    negatives=[]
    glb = next(k for k in files if k.endswith(".glb"))
    far = next(m["lods"]["lod1"]["sha256"]+".glb" for m in b["models"].values()
               if m["local"]["asset_type"].startswith("crop_") and
               m["lods"]["lod1"]["sha256"] != m["lods"]["lod0"]["sha256"])
    png = next(k for k in files if k.endswith(".png"))
    for name, payload in (
        ("missing model", {k:v for k,v in files.items() if k != glb}),
        ("missing plant lod1", {k:v for k,v in files.items() if k != far}),
        ("missing texture", {k:v for k,v in files.items() if k != png}),
        ("mutated blob", {**files, glb: files[glb] + b"x"}),
        ("unexpected archive", {**files, sha(b"x")+".zip": b"x"}),
    ):
        try:
            inventory(payload,b,textures)
        except ValueError as exc:
            negatives.append({"fixture":name,"reason":str(exc)})
        else:
            raise ValueError("accepted " + name)
    totals = {}
    for ext in ("glb","png","json"):
        group = [n for n in files if n.endswith("."+ext)]
        totals[ext] = {"count":len(group),"bytes":sum(len(files[n]) for n in group)}
    raw = (Path(__file__).resolve().parents[1] / "checks/v01g/atlas-host.json").read_bytes()
    require(sha(raw) == HOST, "unexpected receipt")
    receipt=json.loads(raw)
    require(receipt["snapshot"] == BATCH, "unrelated trial")
    g=receipt["garden"]
    total=sum(map(len,files.values()))
    require(g["uniqueBytes"]+totals["json"]["bytes"] == total and len(rows) == 34, "budget mismatch")
    near = sum(b["models"][i["modelId"]]["lods"]["lod0"]["triangles"] for i in b["instances"])
    require(near == g["samples"][0]["fieldTriangles"], "near scope")
    return {"schema":"ws.v01g.private-inventory.1","status":"HOLD","releaseAllowed":False,
            "scope":"Only F04d f04-private file payload. No compression, code, B models, GPU residency or APK overhead included.",
            "testedAt":"G6b ae2c105c7baf1bedb73cef78131cbd370902e274 + G9 9e0ed04620af508d512d1d34a3e49ecba8ade348",
            "source":b["source"],"noticePath":lic,"glbCopyright":NOTICE,"snapshot":BATCH,
            "fileStemIsSHA256":True,"totals":totals,"rawBytes":total,
            "filenamesSHA256":sha(("\n".join(sorted(files))+"\n").encode()),
            "instances":len(b["instances"]),"models":models,"files":rows,"negative":negatives,
            "measurement":{"evidence":"checks/v01g/atlas-host.json","sha256":HOST,
              "chromium":receipt["chromium"],"draws":[v["fieldDraws"] for v in g["samples"]],
              "triangles":[v["fieldTriangles"] for v in g["samples"]],
              "incrementalColliders":g["samples"][0]["colliders"]-g["baseline"][0]["colliders"],
              "decode":{k:g["textures"][k] for k in ["before","after"]},"trial":g["result"]["stats"],
              "postReleaseColliderDelta":g["result"]["delta"],"bitmapDisposals":g["result"]["retired"],
              "Android":"NOT RUN","APK":"NOT RUN","peakResidentBytes":"UNKNOWN"}}


if __name__ == "__main__":
    print(json.dumps(audit(Path(sys.argv[1]),Path(sys.argv[2])),indent=2,ensure_ascii=False))
