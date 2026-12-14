"""Read-only audit of pinned V01-B. Never add unreviewed assets to the shipping registry."""
from argparse import ArgumentParser
from collections import Counter
from hashlib import sha256
from io import BytesIO
from contextlib import contextmanager
import json
from math import pi
from pathlib import Path, PurePosixPath
import stat
import struct
import sys
from tempfile import TemporaryDirectory
import zipfile

import numpy as np
from PIL import Image

EXPECTED = "63432d37b06271fdc75ab0b853c33f352e9b4617a61e0e901729f32f82161a4e"
BASE = "9f32f9c7f71ad661cac8a64403fdf3426cf46636"
DEFS = ("lod0", "lod1", "lod2", "col")


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def digest(b):
    return sha256(b).hexdigest()


def unpack(archive, dest):
    # Only this reviewed input, no dependency downloads, no symlinks or existing files.
    require(digest(archive.read_bytes()) == EXPECTED, "unreviewed archive")
    with zipfile.ZipFile(archive) as z:
        files = z.infolist()
        require(len(files) == 151 and sum(f.file_size for f in files) == 12145949, "size")
        names = set()
        for f in files:
            p = PurePosixPath(f.filename)
            require(p.as_posix() == f.filename and p.parts[0] == "windstars_v01b"
                    and not set(p.parts) & {"..", "."} and ":" not in str(p)
                    and chr(92) not in str(p) and str(p).casefold() not in names
                    and not stat.S_ISLNK(f.external_attr >> 16) and not f.flag_bits & 1, p)
            names.add(str(p).casefold())
        require(z.testzip() is None, "CRC")
        for f in files:
            target = dest / f.filename
            target.parent.mkdir(exist_ok=True, parents=True)
            with target.open("xb") as h:
                h.write(z.read(f))
    return dest / "windstars_v01b"


class Model:
    """GLB 2.0 subset actually emitted by the pinned generator; reject unsupported layouts."""
    def __init__(self, file):
        b = file.read_bytes()
        magic, v, size, n, tag = struct.unpack_from("<4s4I", b)
        require((magic, v, size, tag) == (b"glTF", 2, len(b), 0x4e4f534a), file)
        g = json.loads(b[20:20+n])
        length, tag = struct.unpack_from("<II", b, 20+n)
        require(tag == 0x004e4942 and 28 + n + length == size, file)
        require(len(g["buffers"]) == 1 and g["buffers"][0]["byteLength"] <= length, file)
        require("CC0-1.0" in g["asset"].get("copyright", "") and
                not any("uri" in q for q in g["buffers"] + g.get("images", [])), file)
        binary = memoryview(b)[28+n:]
        self.size, self.sha, self.triangles = size, digest(b), 0
        self.extras = g["scenes"][g.get("scene", 0)]["extras"]
        self.textures = []
        self.png = {}
        images = []
        for image in g.get("images", []):
            view = g["bufferViews"][image["bufferView"]]
            start = view.get("byteOffset", 0)
            images.append(bytes(binary[start:start+view["byteLength"]]))
            with Image.open(BytesIO(images[-1])) as png:
                require(png.format == "PNG" and png.size == (128, 128), "image format")
                self.textures.append(digest(png.convert("RGBA").tobytes()))
        for material in g["materials"]:
            tex = material["pbrMetallicRoughness"].get("baseColorTexture")
            if tex:
                i = g["textures"][tex["index"]]["source"]
                self.png[material["name"].removeprefix("mat_")] = images[i]
        self.geometry = []
        self.offset = {}
        mesh_hash = sha256()

        def read(i):
            a = g["accessors"][i]
            view = g["bufferViews"][a["bufferView"]]
            dims = {"VEC3": 3, "VEC2": 2, "SCALAR": 1}[a["type"]]
            dt = np.dtype({5126: "<f4", 5125: "<u4", 5123: "<u2"}[a["componentType"]])
            start = view.get("byteOffset", 0)
            off = a.get("byteOffset", 0)
            require(view["buffer"] == 0 and "sparse" not in a
                    and view.get("byteStride", dims*dt.itemsize) == dims*dt.itemsize
                    and 0 <= start <= start + view["byteLength"] <= length
                    and 0 <= off <= off + dt.itemsize*dims*a["count"] <= view["byteLength"], file)
            data = np.frombuffer(binary, dt, a["count"]*dims, start+off).reshape(-1, dims)
            require(np.isfinite(data).all(), "non-finite")
            mesh_hash.update(data.tobytes())
            return data

        for node in g["nodes"]:
            require(not ({"matrix", "rotation", "scale", "children"} & node.keys()), "unsupported transform")
            self.offset[node["name"]] = np.array(node.get("translation", [0, 0, 0]))
            for p in g["meshes"][node["mesh"]]["primitives"]:
                vertices = read(p["attributes"]["POSITION"])
                ids = read(p["indices"]).ravel()
                require(p.get("mode", 4) == 4 and len(ids) % 3 == 0 and ids.max() < len(vertices)
                        and len(read(p["attributes"]["NORMAL"])) == len(vertices)
                        and len(read(p["attributes"]["TEXCOORD_0"])) == len(vertices), file)
                self.triangles += len(ids)//3
                self.geometry.append((node["name"], g["materials"][p["material"]]["name"],
                                      vertices.astype(float), ids))
        self.mesh_hash = mesh_hash.hexdigest()

    def vertices(self, node=None, mat=None):
        return np.concatenate([vs + self.offset[n] for n, m, vs, _ in self.geometry
                               if (node is None or node == n) and (mat is None or mat == m)])

    def boxes(self, mat):
        # Only intended for collision_proxy and bearing-block materials (box primitives).
        result = []
        for _, name, vs, ids in self.geometry:
            if name != mat:
                continue
            for part in ids.reshape(-1, 36):
                require(len(set(part)) == 24, "unexpected box topology")
                xyz = vs[part]
                result.append(np.concatenate((xyz.min(0), xyz.max(0))))
        return np.array(result)


def mechanism(manifest, parts):
    data = {d["part_name"]: d for d in manifest["mechanical_anchors"]}
    require(len(data) == len(parts) == 7, "mill parts")
    for part, model in parts.items():
        if part != "mill_shell":
            require(model.extras["windstars_v01b_mechanical"] == data[part], part)
    pivot = {k: np.array(d["pivot"]) for k, d in data.items()}
    wheel = parts["waterwheel"].vertices()
    vertices = np.unique(wheel.round(6), axis=0)
    radius = np.hypot(vertices[:, 1], vertices[:, 2]).max()
    declared_radius = data["waterwheel"]["dimensions_m"]["radius"]
    pier = next(b for b in manifest["collision_boxes"] if b["tag"] == "wheel_outer_pier")
    pier_min, pier_max = np.array(pier["min"]), np.array(pier["max"])
    # Prove pier exists in shell's actual visible positions, not just in the sidecar.
    stone = parts["mill_shell"].vertices(mat="mat_stone_masonry")
    for x in [pier_min[0], pier_max[0]]:
        for y in [pier_min[1], pier_max[1]]:
            for z in [pier_min[2], pier_max[2]]:
                require(np.linalg.norm(stone-[x, y, z], axis=1).min() < .00015, "pier corners")
    clashes = []
    for a in np.arange(0, 360, 5)*pi/180:
        s, c = np.sin(a), np.cos(a)
        coords = vertices @ np.array([[1,0,0],[0,c,s],[0,-s,c]]) + pivot["waterwheel"]
        clashes.append(int(((coords > pier_min+.001) & (coords < pier_max-.001)).all(1).sum()))
    bearings = parts["bearing_blocks"].boxes("mat_dark_iron")
    actual_x = (bearings[:, 0]+bearings[:, 3])/2+pivot["bearing_blocks"][0]
    declared_x = [v[0] for v in data["bearing_blocks"]["connection_anchors"].values()]
    shaft = parts["main_shaft"].vertices(mat="mat_wood_dark") + pivot["main_shaft"]
    pinion = parts["gears"].offset["pinion_gear"] + pivot["gears"]
    drive = parts["drive_shaft"].vertices()
    return {
        "wheelMainAxisMismatchM": round(float(np.linalg.norm((pivot["main_shaft"]-pivot["waterwheel"])[[1,2]])),6),
        "pinionDriveAxisMismatchM": round(float(np.linalg.norm((pinion-pivot["drive_shaft"])[[0,2]])),6),
        "measuredSweepRadiusM": round(float(radius), 6), "declaredRadiusM": declared_radius,
        "angleSamples": len(clashes), "pierClashAngles": sum(n > 0 for n in clashes),
        "minimumUniqueWheelVerticesInsidePier": min(clashes),
        "outerBearingCenterErrorM": round(float(abs(min(actual_x)-min(declared_x))), 6),
        "shaftShortOfDeclaredOuterBearingCenterM": round(float(shaft[:,0].min()-min(declared_x)), 6),
        "driveLengthM": round(float(np.ptp(drive[:,1])), 6),
        "declaredDriveLengthM": data["drive_shaft"]["dimensions_m"]["length"],
        "shellDuplicateDoorIds": len(parts["mill_shell"].extras["windstars_v01b"]["door_anchors"])
                                  - len(manifest["door_anchors"]),
        "admission": "HOLD", "W11": "NOT RUN",
    }


@contextmanager
def frozen_palette(models):
    """Replay original pixels rather than a salted process hash. Restrict to known materials."""
    from windstars_village import materials
    palette = {}
    for model in models.values():
        for key, png in model.png.items():
            require(palette.setdefault(key, png) == png, "conflicting palette: "+key)

    original = materials.generate_texture_png
    def texture(key, size=128):
        require(size == 128 and key in palette, "unreviewed texture")
        return palette[key]
    try:
        materials.generate_texture_png = texture
        yield {k:digest(v) for k,v in sorted(palette.items())}
    finally:
        materials.generate_texture_png = original


def regenerate(root, models, dest):
    from windstars_village import generate_building
    from windstars_village.village_cluster import generate_village_cluster
    for file in sorted((root / "presets").glob("*_default.json")):
        generate_building(json.loads(file.read_bytes()), dest / "buildings")
    for seed in (101,202):
        generate_village_cluster(seed, dest / "clusters" / f"seed_{seed}")
    dist = root / "dist"
    rebuilt = [(model, Model(dest / path.relative_to(dist))) for path, model in models.items()]
    return {"rebuiltGlb":len(rebuilt), "identicalBytes":sum(a.sha==b.sha for a,b in rebuilt),
            "identicalDecodedTextureSets":sum(a.textures==b.textures for a,b in rebuilt),
            "identicalMeshBuffers":sum(a.mesh_hash==b.mesh_hash for a,b in rebuilt),
            "identicalSidecars":sum((dest / f.relative_to(dist)).read_bytes()==f.read_bytes()
                                     for f in dist.rglob("*_anchors.json"))}


def review(root, regen):
    dist = root / "dist"
    models = {f:Model(f) for f in sorted(dist.rglob("*.glb"))}
    instances, mills = [], {}
    for file in sorted(dist.rglob("*_anchors.json")):
        a = json.loads(file.read_bytes())
        i = a["asset_id"]
        lods = [models[file.with_name(i+"_"+suffix+".glb")] for suffix in DEFS]
        vis, _, _, col = lods
        require(vis.extras["windstars_v01b"] == a, "LOD0-sidecar")
        ds = [d["id"] for d in a["door_anchors"]]
        require(ds and len(ds)==len(set(ds)), "unique authoritative door IDs")
        collision = col.boxes("mat_collision_proxy")
        missing = [r["tag"] for r in a["collision_boxes"]
                   if not (np.abs(collision-(r["min"]+r["max"])).max(1)<.00015).any()]
        doors_col = col.extras["windstars_v01b"]["door_anchors"]
        counts = [k.triangles for k in lods]
        require(counts[0] > counts[1] > counts[2] and counts[3] < counts[0], "LOD triangles")
        instances.append(dict(asset=i, template=a["template"], floorAreaM2=a["footprint_area_m2"],
                              doorCount=len(ds), duplicateColDoorIds=len(doors_col)-len(set(d["id"] for d in doors_col)),
                              noCorrespondingColBox=missing, triangles=counts, bytes=[k.size for k in lods],
                              lod0Sha=vis.sha))
        if a["template"] == "watermill":
            parts = {p.stem.split("_part_")[1]: models[p]
                     for p in (file.parent.parent / "watermill_parts" / i).glob("*.glb")}
            mills[i] = mechanism(a, parts)
    r = {"schema":"windstars.rustic.intake/1","base":BASE, "zipSha256": EXPECTED, "crc":"PASS",
         "provenance":"Embedded CC0 + project declaration; private intake only",
         "glbCount":len(models), "templates":dict(Counter(x["template"] for x in instances)),
         "collisionDivergences":sum(bool(x["noCorrespondingColBox"]) for x in instances),
         "duplicatedDoorMetadata":sum(bool(x["duplicateColDoorIds"]) for x in instances),
         "maxLod0Bytes":max(x["bytes"][0] for x in instances),
         "instances":instances,"mills":mills,"admission":"HOLD","android":"NOT RUN"}
    if regen:
        # Only trusted, hash-pinned original code; no user-supplied paths or presets.
        sys.path.insert(0,str(root))
        r["rawRegenerated"] = regenerate(root, models, regen/"unpatched")
        with frozen_palette(models) as hashes:
            r["pinnedTextureSha"] = hashes
            r["pinnedRegenerated"] = regenerate(root, models, regen/"frozen")
            require(r["pinnedRegenerated"]["identicalBytes"] == len(models), "replay drift")
            require(r["pinnedRegenerated"]["identicalSidecars"] == len(instances), "manifest drift")
    return r


if __name__ == "__main__":
    ap = ArgumentParser(description=__doc__)
    ap.add_argument("zip", type=Path)
    ap.add_argument("--regenerate", action="store_true")
    args = ap.parse_args()
    with TemporaryDirectory(prefix="windstars-v01b-") as t:
        folder = Path(t)
        report = review(unpack(args.zip, folder), folder/"rebuilt" if args.regenerate else None)
        print(json.dumps(report, ensure_ascii=False, indent=2, allow_nan=False))
